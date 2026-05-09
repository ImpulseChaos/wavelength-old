import { useMutation, useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { SpotifyTrack } from "@/types/spotify";

export interface TimeMachineResult {
  tracks: SpotifyTrack[];
  year: number;
  funFact: string | null;
}

export interface SavePlaylistResult {
  playlistId: string;
  playlistUrl: string;
  name: string;
}

export function useTimeMachine() {
  return useMutation<TimeMachineResult, Error, { year: number; genre?: string }>({
    mutationFn: ({ year, genre }) =>
      apiFetch<TimeMachineResult>("/api/timemachine", {
        method: "POST",
        body: JSON.stringify({ year, genre: genre || undefined }),
      }),
  });
}

export function useSavePlaylist() {
  return useMutation<
    SavePlaylistResult,
    Error,
    { year: number; genre?: string; trackIds: string[] }
  >({
    mutationFn: (payload) =>
      apiFetch<SavePlaylistResult>("/api/timemachine/save", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

export function useGenreSeeds() {
  return useQuery<string[]>({
    queryKey: ["genre-seeds"],
    queryFn: async () => {
      const data = await apiFetch<{ genres: string[] }>("/api/timemachine/genres");
      return data.genres;
    },
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
}
