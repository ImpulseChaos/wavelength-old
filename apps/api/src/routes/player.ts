import { Router, type Router as RouterType } from "express";
import redis from "../lib/redis";
import { spotifyFetch } from "../services/spotify";
import { getLyrics } from "../services/lyrics";
import { requireAuth } from "../middleware/auth";
import type { SpotifyTrack, AudioFeatures } from "../types/spotify";

const router: RouterType = Router();

interface SpotifyPlayerResponse {
  is_playing: boolean;
  progress_ms: number;
  item: SpotifyTrack | null;
  device: { id: string; name: string; type: string } | null;
}

// GET /api/player/state — proxied player state + audio features
router.get("/state", requireAuth, async (req, res) => {
  const userId = req.userId!;
  const cacheKey = `spotify:player:${userId}`;

  const cached = await redis.get(cacheKey);
  if (cached) {
    res.json(JSON.parse(cached));
    return;
  }

  try {
    const playerState = await spotifyFetch<SpotifyPlayerResponse | null>(
      "/me/player",
      userId
    );

    let audioFeatures: AudioFeatures | null = null;
    if (playerState?.item?.id) {
      try {
        audioFeatures = await spotifyFetch<AudioFeatures>(
          `/audio-features/${playerState.item.id}`,
          userId
        );
      } catch {
        // Audio features unavailable — continue without them
      }
    }

    const payload = { playerState: playerState ?? null, audioFeatures };
    await redis.set(cacheKey, JSON.stringify(payload), "EX", 3);
    res.json(payload);
  } catch (err) {
    // Nothing playing or token issue — return empty state
    res.json({ playerState: null, audioFeatures: null });
  }
});

// GET /api/player/lyrics?trackName=X&artistName=Y
router.get("/lyrics", requireAuth, async (req, res) => {
  const { trackName, artistName } = req.query as Record<string, string | undefined>;

  if (!trackName || !artistName) {
    res.status(400).json({ error: "trackName and artistName are required" });
    return;
  }

  const result = await getLyrics(trackName, artistName);
  res.json(result);
});

export default router;
