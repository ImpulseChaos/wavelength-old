import { Router, type Router as RouterType, type Request, type Response } from "express";
import crypto from "crypto";
import redis from "../lib/redis";
import prisma from "../lib/prisma";
import { exchangeCode, storeTokens, getSpotifyMe } from "../services/spotify";

const router: RouterType = Router();

const SPOTIFY_AUTH_URL = "https://accounts.spotify.com/authorize";
const SESSION_COOKIE = "wl_session";
const SESSION_TTL = 60 * 60 * 24 * 30; // 30 days in seconds

const SCOPES = [
  "user-read-playback-state",
  "user-modify-playback-state",
  "user-read-currently-playing",
  "user-library-read",
  "playlist-modify-public",
  "playlist-modify-private",
  "user-top-read",
].join(" ");

function setSessionCookie(res: Response, sessionId: string) {
  const isProd = process.env["NODE_ENV"] === "production";
  res.cookie(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    maxAge: SESSION_TTL * 1000,
    path: "/",
  });
}

// GET /api/auth/login — redirect browser to Spotify OAuth
router.get("/login", async (_req: Request, res: Response) => {
  const state = crypto.randomBytes(16).toString("hex");
  await redis.set(`oauth:state:${state}`, "1", "EX", 600); // 10 min

  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env["SPOTIFY_CLIENT_ID"]!,
    scope: SCOPES,
    redirect_uri: process.env["SPOTIFY_REDIRECT_URI"]!,
    state,
  });

  res.redirect(`${SPOTIFY_AUTH_URL}?${params}`);
});

// POST /api/auth/callback — exchange code for tokens, create session
router.post("/callback", async (req: Request, res: Response) => {
  const { code, state } = req.body as { code?: string; state?: string };

  if (!code || !state) {
    res.status(400).json({ error: "Missing code or state" });
    return;
  }

  const stateKey = `oauth:state:${state}`;
  const valid = await redis.get(stateKey);
  if (!valid) {
    res.status(400).json({ error: "Invalid or expired OAuth state" });
    return;
  }
  await redis.del(stateKey);

  let tokenData;
  try {
    tokenData = await exchangeCode(code);
  } catch (err) {
    console.error("Token exchange error:", err);
    res.status(502).json({ error: "Failed to exchange token with Spotify" });
    return;
  }

  let spotifyUser;
  try {
    spotifyUser = await getSpotifyMe(tokenData.access_token);
  } catch (err) {
    console.error("Spotify /me error:", err);
    res.status(502).json({ error: "Failed to fetch Spotify user" });
    return;
  }

  // Upsert user in PostgreSQL
  const user = await prisma.user.upsert({
    where: { spotifyId: spotifyUser.id },
    create: {
      id: spotifyUser.id,
      spotifyId: spotifyUser.id,
      displayName: spotifyUser.display_name,
      email: spotifyUser.email ?? null,
    },
    update: {
      displayName: spotifyUser.display_name,
      email: spotifyUser.email ?? null,
    },
  });

  // Store tokens in Redis
  await storeTokens(user.id, tokenData);

  // Create session
  const sessionId = crypto.randomUUID();
  await redis.set(`session:${sessionId}`, user.id, "EX", SESSION_TTL);

  setSessionCookie(res, sessionId);

  res.json({
    user: {
      id: user.id,
      displayName: user.displayName,
      email: user.email,
      images: spotifyUser.images,
    },
  });
});

// GET /api/auth/me — return current user from session
router.get("/me", async (req: Request, res: Response) => {
  const sessionId = parseCookie(req.headers.cookie, SESSION_COOKIE);
  if (!sessionId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const userId = await redis.get(`session:${sessionId}`);
  if (!userId) {
    res.status(401).json({ error: "Session expired" });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  res.json({
    user: {
      id: user.id,
      displayName: user.displayName,
      email: user.email,
    },
  });
});

// POST /api/auth/logout — clear session
router.post("/logout", async (req: Request, res: Response) => {
  const sessionId = parseCookie(req.headers.cookie, SESSION_COOKIE);
  if (sessionId) {
    await redis.del(`session:${sessionId}`);
  }
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.json({ ok: true });
});

function parseCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  const match = header.split(";").find((c) => c.trim().startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=").trim()) : undefined;
}

export { parseCookie };
export default router;
