import type { SpotifyTrack, AudioFeatures } from "./spotify";

export interface TrackWithFeatures {
  track: SpotifyTrack;
  features: AudioFeatures | null;
}

export interface VibeFeatures {
  target_valence?: number;
  target_energy?: number;
  target_danceability?: number;
  target_acousticness?: number;
  target_tempo?: number;
  seed_genres?: string[];
}

export interface VibeSearchRequest {
  prompt: string;
}

export interface VibeSearchResponse {
  results: TrackWithFeatures[];
  prompt: string;
  vibeFeatures: VibeFeatures;
}

export interface PlayerStateResponse {
  playerState: {
    is_playing: boolean;
    progress_ms: number;
    item: SpotifyTrack | null;
    device: { id: string; name: string; type: string };
  } | null;
  audioFeatures: AudioFeatures | null;
}

export interface GraphResponse {
  nodes: import("./spotify").GraphNode[];
  edges: import("./spotify").GraphEdge[];
}

export interface TimeMachineRequest {
  year: number;
  genre?: string;
}

export interface TimeMachineResponse {
  tracks: SpotifyTrack[];
  year: number;
}

export interface ApiError {
  error: string;
  code?: string;
}
