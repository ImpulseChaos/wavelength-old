import { Router, type Router as RouterType } from "express";
import { requireAuth } from "../middleware/auth";
import { vibeToAudioFeatures } from "../services/claude";
import { getRecommendations, getBatchAudioFeatures } from "../services/spotify";

const router: RouterType = Router();

// POST /api/vibe — natural language → Claude features → Spotify recommendations
router.post("/", requireAuth, async (req, res) => {
  const { prompt } = req.body as { prompt?: string };

  if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
    res.status(400).json({ error: "prompt is required" });
    return;
  }

  const userId = req.userId!;

  // 1. Ask Claude to translate the vibe into audio feature targets
  const vibeFeatures = await vibeToAudioFeatures(prompt.trim());

  // Ensure at least one seed — fall back to pop if Claude didn't produce genres
  const seedGenres =
    vibeFeatures.seed_genres && vibeFeatures.seed_genres.length > 0
      ? vibeFeatures.seed_genres
      : ["pop"];

  // 2. Fetch Spotify recommendations — only include defined numeric targets
  const recParams: Parameters<typeof getRecommendations>[1] = {
    seed_genres: seedGenres,
    limit: 20,
  };
  if (vibeFeatures.target_valence !== undefined) recParams.target_valence = vibeFeatures.target_valence;
  if (vibeFeatures.target_energy !== undefined) recParams.target_energy = vibeFeatures.target_energy;
  if (vibeFeatures.target_danceability !== undefined) recParams.target_danceability = vibeFeatures.target_danceability;
  if (vibeFeatures.target_acousticness !== undefined) recParams.target_acousticness = vibeFeatures.target_acousticness;
  if (vibeFeatures.target_tempo !== undefined) recParams.target_tempo = vibeFeatures.target_tempo;

  let tracks;
  try {
    tracks = await getRecommendations(userId, recParams);
  } catch (err) {
    console.error("Spotify recommendations error:", err);
    res.status(502).json({ error: "Failed to fetch recommendations from Spotify" });
    return;
  }

  // 3. Batch-fetch audio features for all returned tracks
  let audioFeaturesList: (import("../types/spotify").AudioFeatures | null)[] = new Array(
    tracks.length
  ).fill(null);

  if (tracks.length > 0) {
    try {
      audioFeaturesList = await getBatchAudioFeatures(
        userId,
        tracks.map((t) => t.id)
      );
    } catch {
      // Non-fatal — features just won't show on cards
    }
  }

  // 4. Zip tracks with their features
  const results = tracks.map((track, i) => ({
    track,
    features: audioFeaturesList[i] ?? null,
  }));

  res.json({ results, prompt: prompt.trim(), vibeFeatures });
});

export default router;
