import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { VibeSearchResponse } from "@/types/api";

export function useVibeSearch() {
  return useMutation<VibeSearchResponse, Error, string>({
    mutationFn: (prompt: string) =>
      apiFetch<VibeSearchResponse>("/api/vibe", {
        method: "POST",
        body: JSON.stringify({ prompt }),
      }),
  });
}
