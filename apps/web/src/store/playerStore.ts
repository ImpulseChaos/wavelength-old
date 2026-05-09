import { create } from "zustand";
import type { SpotifyTrack, AudioFeatures } from "@/types/spotify";

interface PlayerStore {
  currentTrack: SpotifyTrack | null;
  audioFeatures: AudioFeatures | null;
  isPlaying: boolean;
  progressMs: number;
  setTrack: (track: SpotifyTrack) => void;
  setFeatures: (features: AudioFeatures) => void;
  setIsPlaying: (playing: boolean) => void;
  setProgressMs: (ms: number) => void;
}

export const usePlayerStore = create<PlayerStore>((set) => ({
  currentTrack: null,
  audioFeatures: null,
  isPlaying: false,
  progressMs: 0,
  setTrack: (track) => set({ currentTrack: track }),
  setFeatures: (features) => set({ audioFeatures: features }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setProgressMs: (progressMs) => set({ progressMs }),
}));
