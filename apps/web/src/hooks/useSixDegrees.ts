import { useQuery, useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { SpotifyArtist } from "@/types/spotify";

export interface GraphPayload {
  artist: SpotifyArtist;
  relatedArtists: SpotifyArtist[];
}

export function useArtistSearch(query: string) {
  return useQuery<SpotifyArtist[]>({
    queryKey: ["graph", "search", query],
    queryFn: async () => {
      const data = await apiFetch<{ artists: SpotifyArtist[] }>(
        `/api/graph/search?q=${encodeURIComponent(query)}`
      );
      return data.artists;
    },
    enabled: query.trim().length >= 2,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useGraphExpansion() {
  return useMutation<GraphPayload, Error, string>({
    mutationFn: (artistId: string) =>
      apiFetch<GraphPayload>(`/api/graph/${artistId}`),
  });
}
