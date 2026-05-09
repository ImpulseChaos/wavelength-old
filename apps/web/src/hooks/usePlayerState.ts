import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { usePlayerStore } from "@/store/playerStore";
import type { PlayerStateResponse } from "@/types/api";

export function usePlayerState() {
  const { setTrack, setFeatures, setIsPlaying, setProgressMs } = usePlayerStore();

  return useQuery<PlayerStateResponse>({
    queryKey: ["player", "state"],
    queryFn: async () => {
      const data = await apiFetch<PlayerStateResponse>("/api/player/state");
      if (data.playerState?.item) {
        setTrack(data.playerState.item);
        setIsPlaying(data.playerState.is_playing);
        setProgressMs(data.playerState.progress_ms);
      } else {
        setIsPlaying(false);
      }
      if (data.audioFeatures) {
        setFeatures(data.audioFeatures);
      }
      return data;
    },
    refetchInterval: 3000,
    staleTime: 0,
    retry: false,
  });
}
