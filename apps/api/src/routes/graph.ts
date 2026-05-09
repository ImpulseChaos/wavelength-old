import { Router, type Router as RouterType } from "express";
import redis from "../lib/redis";
import { requireAuth } from "../middleware/auth";
import { searchArtists } from "../services/spotify";
import { getOrFetchRelatedArtists } from "../services/graph";

const router: RouterType = Router();

const GRAPH_CACHE_TTL = 60 * 60 * 24 * 7; // 7 days

// GET /api/graph/search?q=... — artist search (must be before /:artistId)
router.get("/search", requireAuth, async (req, res) => {
  const raw = req.query["q"];
  const q = typeof raw === "string" ? raw : undefined;

  if (!q || q.trim().length < 2) {
    res.json({ artists: [] });
    return;
  }

  try {
    const artists = await searchArtists(req.userId!, q.trim(), 6);
    res.json({ artists });
  } catch {
    res.json({ artists: [] });
  }
});

// GET /api/graph/:artistId — related artists with PostgreSQL + Redis caching
router.get("/:artistId", requireAuth, async (req, res) => {
  const artistId = typeof req.params["artistId"] === "string" ? req.params["artistId"] : "";

  if (!artistId || !/^[A-Za-z0-9]+$/.test(artistId)) {
    res.status(400).json({ error: "Invalid artistId" });
    return;
  }

  const cacheKey = `graph:artist:${artistId}`;
  const cached = await redis.get(cacheKey);
  if (cached) {
    res.json(JSON.parse(cached));
    return;
  }

  try {
    const payload = await getOrFetchRelatedArtists(req.userId!, artistId);
    await redis.set(cacheKey, JSON.stringify(payload), "EX", GRAPH_CACHE_TTL);
    res.json(payload);
  } catch (err) {
    console.error("Graph fetch error:", err);
    res.status(502).json({ error: "Failed to fetch artist graph" });
  }
});

export default router;
