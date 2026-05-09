import redis from "../lib/redis";

const MM_BASE = "https://api.musixmatch.com/ws/1.1";
const CACHE_TTL = 60 * 60 * 24; // 24 hours

export interface LyricsLine {
  text: string;
}

export interface LyricsResult {
  lines: LyricsLine[];
  restricted: boolean;
  copyright: string;
}

interface MusixmatchLyricsBody {
  lyrics?: {
    lyrics_body: string;
    lyrics_copyright: string;
    restricted: number;
  };
}

interface MusixmatchResponse {
  message: {
    header: { status_code: number };
    body: MusixmatchLyricsBody;
  };
}

function parseLyricsBody(body: string): LyricsLine[] {
  return body
    .split("\n")
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && !t.startsWith("*"))
    .map((text) => ({ text }));
}

export async function getLyrics(
  trackName: string,
  artistName: string
): Promise<LyricsResult> {
  const apiKey = process.env["MUSIXMATCH_API_KEY"];
  if (!apiKey) return { lines: [], restricted: false, copyright: "" };

  const cacheKey = `lyrics:${trackName}:${artistName}`.toLowerCase().replace(/\s+/g, "_");

  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached) as LyricsResult;

  const params = new URLSearchParams({
    q_track: trackName,
    q_artist: artistName,
    apikey: apiKey,
  });

  let result: LyricsResult;

  try {
    const res = await fetch(`${MM_BASE}/matcher.lyrics.get?${params}`);
    const data = (await res.json()) as MusixmatchResponse;
    const { status_code } = data.message.header;

    if (status_code !== 200 || !data.message.body.lyrics) {
      result = { lines: [], restricted: false, copyright: "" };
    } else {
      const { lyrics_body, lyrics_copyright, restricted } = data.message.body.lyrics;
      result = {
        lines: parseLyricsBody(lyrics_body),
        restricted: restricted === 1,
        copyright: lyrics_copyright,
      };
    }
  } catch {
    result = { lines: [], restricted: false, copyright: "" };
  }

  await redis.set(cacheKey, JSON.stringify(result), "EX", CACHE_TTL);
  return result;
}
