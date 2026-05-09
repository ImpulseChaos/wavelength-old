import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env["ANTHROPIC_API_KEY"] });

const VIBE_SYSTEM_PROMPT = `You are a music recommendation assistant. Convert the user's vibe description into Spotify audio feature target values. Return ONLY valid JSON with these optional fields: target_valence, target_energy, target_danceability, target_acousticness, target_tempo, seed_genres (array of valid Spotify genres, max 2). All numeric values must be between 0.0 and 1.0 except tempo (40-200 BPM). No explanation, no markdown, just the JSON object.`;

export interface VibeAudioFeatures {
  target_valence?: number;
  target_energy?: number;
  target_danceability?: number;
  target_acousticness?: number;
  target_tempo?: number;
  seed_genres?: string[];
}

export async function vibeToAudioFeatures(prompt: string): Promise<VibeAudioFeatures> {
  const attempt = async (systemPrompt: string): Promise<VibeAudioFeatures> => {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 256,
      system: systemPrompt,
      messages: [{ role: "user", content: prompt }],
    });

    const text = message.content[0]?.type === "text" ? message.content[0].text : "";
    return JSON.parse(text) as VibeAudioFeatures;
  };

  try {
    return await attempt(VIBE_SYSTEM_PROMPT);
  } catch {
    const stricterPrompt = `${VIBE_SYSTEM_PROMPT} CRITICAL: Return ONLY a raw JSON object. No text before or after. Example: {"target_energy":0.8,"seed_genres":["pop"]}`;
    try {
      return await attempt(stricterPrompt);
    } catch {
      return {};
    }
  }
}
