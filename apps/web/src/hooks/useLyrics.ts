import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";

export interface LyricsLine {
  text: string;
}

export interface LyricsResult {
  lines: LyricsLine[];
  restricted: boolean;
  copyright: string;
}

export function useLyrics(trackName: string | null, artistName: string | null) {
  return useQuery<LyricsResult>({
    queryKey: ["lyrics", trackName, artistName],
    queryFn: () =>
      apiFetch<LyricsResult>(
        `/api/player/lyrics?trackName=${encodeURIComponent(trackName!)}&artistName=${encodeURIComponent(artistName!)}`
      ),
    enabled: !!trackName && !!artistName,
    staleTime: 60 * 60 * 1000, // lyrics don't change
    retry: false,
  });
}
