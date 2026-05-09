import type { Request, Response, NextFunction } from "express";
import redis from "../lib/redis";
import { parseCookie } from "../routes/auth";

const SESSION_COOKIE = "wl_session";

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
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

  req.userId = userId;
  next();
}
