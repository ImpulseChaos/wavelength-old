import redis from "../lib/redis";
import type { SpotifyTrack, SpotifyArtist, AudioFeatures } from "../types/spotify";

const SPOTIFY_API = "https://api.spotify.com/v1";
const SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token";

// ─── Token shapes ────────────────────────────────────────────────────────────

interface TokenResponse {
  access_token: string;
  token_type: string;
  scope: string;
  expires_in: number; // seconds
  refresh_token: string;
}

interface StoredToken {
  access_token: string;
  refresh_token: string;
  expires_at: number; // unix ms
}

export interface SpotifyMe {
  id: string;
  display_name: string;
  email?: string;
  images: { url: string; width: number | null; height: number | null }[];
}

// ─── Token management ────────────────────────────────────────────────────────

export async function exchangeCode(code: string): Promise<TokenResponse> {
  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: process.env["SPOTIFY_REDIRECT_URI"]!,
      client_id: process.env["SPOTIFY_CLIENT_ID"]!,
      client_secret: process.env["SPOTIFY_CLIENT_SECRET"]!,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Token exchange failed ${res.status}: ${body}`);
  }

  return res.json() as Promise<TokenResponse>;
}

export async function storeTokens(userId: string, token: TokenResponse): Promise<void> {
  const stored: StoredToken = {
    access_token: token.access_token,
    refresh_token: token.refresh_token,
    expires_at: Date.now() + token.expires_in * 1000,
  };
  // TTL slightly longer than token lifetime so Redis doesn't evict refresh_token
  await redis.set(`spotify:token:${userId}`, JSON.stringify(stored), "EX", 60 * 60 * 24 * 30);
}

async function doRefresh(stored: StoredToken): Promise<StoredToken> {
  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: stored.refresh_token,
      client_id: process.env["SPOTIFY_CLIENT_ID"]!,
      client_secret: process.env["SPOTIFY_CLIENT_SECRET"]!,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Token refresh failed ${res.status}: ${body}`);
  }

  const data = (await res.json()) as Partial<TokenResponse>;
  return {
    access_token: data.access_token!,
    // Spotify may or may not return a new refresh_token
    refresh_token: data.refresh_token ?? stored.refresh_token,
    expires_at: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
}

export async function getValidToken(userId: string): Promise<string> {
  const raw = await redis.get(`spotify:token:${userId}`);
  if (!raw) throw new Error("No Spotify token — user must re-authenticate");

  let stored = JSON.parse(raw) as StoredToken;

  // Refresh if token expires within 5 minutes
  if (stored.expires_at - Date.now() < 5 * 60 * 1000) {
    stored = await doRefresh(stored);
    await redis.set(
      `spotify:token:${userId}`,
      JSON.stringify(stored),
      "EX",
      60 * 60 * 24 * 30
    );
  }

  return stored.access_token;
}

// ─── Spotify API requests ─────────────────────────────────────────────────────

async function spotifyRequest<T>(
  path: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${SPOTIFY_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  if (res.status === 429) {
    const retryAfter = Number(res.headers.get("Retry-After") ?? 1);
    await new Promise((r) => setTimeout(r, retryAfter * 1000));
    return spotifyRequest<T>(path, accessToken, options);
  }

  if (res.status === 204) return undefined as unknown as T;

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Spotify ${res.status} on ${path}: ${body}`);
  }

  return res.json() as Promise<T>;
}

/** Make an authenticated Spotify API call for a given userId (auto-refreshes token). */
export async function spotifyFetch<T>(
  path: string,
  userId: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getValidToken(userId);
  return spotifyRequest<T>(path, token, options);
}

/** Call Spotify with a raw access token (used during initial auth before userId is known). */
export async function spotifyFetchRaw<T>(
  path: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  return spotifyRequest<T>(path, accessToken, options);
}

// ─── User info ────────────────────────────────────────────────────────────────

export async function getSpotifyMe(accessToken: string): Promise<SpotifyMe> {
  return spotifyFetchRaw<SpotifyMe>("/me", accessToken);
}

// ─── Recommendations ─────────────────────────────────────────────────────────

export interface RecommendationParams {
  seed_genres?: string[];
  seed_artists?: string[];
  seed_tracks?: string[];
  target_valence?: number;
  target_energy?: number;
  target_danceability?: number;
  target_acousticness?: number;
  target_tempo?: number;
  limit?: number;
  market?: string;
}

export async function getRecommendations(
  userId: string,
  params: RecommendationParams
): Promise<SpotifyTrack[]> {
  const q = new URLSearchParams();
  q.set("limit", String(params.limit ?? 20));

  if (params.seed_genres?.length) q.set("seed_genres", params.seed_genres.slice(0, 5).join(","));
  if (params.seed_artists?.length) q.set("seed_artists", params.seed_artists.slice(0, 5).join(","));
  if (params.seed_tracks?.length) q.set("seed_tracks", params.seed_tracks.slice(0, 5).join(","));

  const numericKeys = [
    "target_valence",
    "target_energy",
    "target_danceability",
    "target_acousticness",
    "target_tempo",
  ] as const;
  for (const key of numericKeys) {
    const val = params[key];
    if (val !== undefined) q.set(key, String(val));
  }

  if (params.market) q.set("market", params.market);

  const res = await spotifyFetch<{ tracks: SpotifyTrack[] }>(
    `/recommendations?${q}`,
    userId
  );
  return res.tracks;
}

export async function getBatchAudioFeatures(
  userId: string,
  trackIds: string[]
): Promise<(AudioFeatures | null)[]> {
  const res = await spotifyFetch<{ audio_features: (AudioFeatures | null)[] }>(
    `/audio-features?ids=${trackIds.join(",")}`,
    userId
  );
  return res.audio_features;
}

// ─── Artists ─────────────────────────────────────────────────────────────────

export async function getArtist(userId: string, artistId: string): Promise<SpotifyArtist> {
  return spotifyFetch<SpotifyArtist>(`/artists/${artistId}`, userId);
}

export async function getBatchArtists(userId: string, artistIds: string[]): Promise<SpotifyArtist[]> {
  const res = await spotifyFetch<{ artists: SpotifyArtist[] }>(
    `/artists?ids=${artistIds.slice(0, 50).join(",")}`,
    userId
  );
  return res.artists.filter(Boolean);
}

export async function getRelatedArtists(userId: string, artistId: string): Promise<SpotifyArtist[]> {
  const res = await spotifyFetch<{ artists: SpotifyArtist[] }>(
    `/artists/${artistId}/related-artists`,
    userId
  );
  return res.artists;
}

export async function searchArtists(userId: string, query: string, limit = 5): Promise<SpotifyArtist[]> {
  const res = await spotifyFetch<{ artists: { items: SpotifyArtist[] } }>(
    `/search?q=${encodeURIComponent(query)}&type=artist&limit=${limit}`,
    userId
  );
  return res.artists.items;
}

// ─── Search ───────────────────────────────────────────────────────────────────

interface SpotifySearchResult {
  tracks: { items: SpotifyTrack[] };
}

export async function searchTrack(
  userId: string,
  title: string,
  artist: string
): Promise<SpotifyTrack | null> {
  const q = encodeURIComponent(`track:"${title}" artist:"${artist}"`);
  try {
    const res = await spotifyFetch<SpotifySearchResult>(
      `/search?q=${q}&type=track&limit=1`,
      userId
    );
    return res.tracks.items[0] ?? null;
  } catch {
    return null;
  }
}

// ─── Genre seeds ─────────────────────────────────────────────────────────────

export async function getAvailableGenreSeeds(userId: string): Promise<string[]> {
  const res = await spotifyFetch<{ genres: string[] }>(
    "/recommendations/available-genre-seeds",
    userId
  );
  return res.genres;
}

// ─── Playlist management ─────────────────────────────────────────────────────

export async function createPlaylist(
  userId: string,
  spotifyUserId: string,
  name: string,
  description: string
): Promise<string> {
  const res = await spotifyFetch<{ id: string; external_urls: { spotify: string } }>(
    `/users/${spotifyUserId}/playlists`,
    userId,
    {
      method: "POST",
      body: JSON.stringify({ name, description, public: true }),
    }
  );
  return res.id;
}

export async function addTracksToPlaylist(
  userId: string,
  playlistId: string,
  trackIds: string[]
): Promise<void> {
  const uris = trackIds.map((id) => `spotify:track:${id}`);
  await spotifyFetch(
    `/playlists/${playlistId}/tracks`,
    userId,
    {
      method: "POST",
      body: JSON.stringify({ uris }),
    }
  );
}
