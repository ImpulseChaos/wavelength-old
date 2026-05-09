export interface SpotifyTrack {
  id: string;
  name: string;
  artists: SpotifyArtist[];
  album: SpotifyAlbum;
  duration_ms: number;
  preview_url: string | null;
  external_urls: { spotify: string };
}

export interface SpotifyArtist {
  id: string;
  name: string;
  genres: string[];
  images: SpotifyImage[];
  popularity: number;
  followers?: { total: number };
}

export interface SpotifyAlbum {
  id: string;
  name: string;
  images: SpotifyImage[];
  release_date: string;
}

export interface SpotifyImage {
  url: string;
  width: number | null;
  height: number | null;
}

export interface AudioFeatures {
  id: string;
  danceability: number;
  energy: number;
  valence: number;
  acousticness: number;
  instrumentalness: number;
  tempo: number;
  loudness: number;
  speechiness: number;
  key: number;
  mode: number;
  time_signature: number;
}

export interface SpotifyPlayerState {
  is_playing: boolean;
  progress_ms: number;
  item: SpotifyTrack | null;
  device: { id: string; name: string; type: string };
}

export interface GraphNode {
  id: string;
  name: string;
  image: string;
  popularity: number;
  depth: number;
  // D3 SimulationNodeDatum fields (mutated at runtime)
  index?: number;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface GraphEdge {
  source: string;
  target: string;
  collaborations: number;
}

export interface VibeSearchParams {
  prompt: string;
  audioFeatures: Partial<AudioFeatures>;
  seeds: { artists?: string[]; genres?: string[]; tracks?: string[] };
}
