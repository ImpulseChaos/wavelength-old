import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuthStore, type AuthUser } from "@/store/authStore";

interface MeResponse {
  user: AuthUser;
}

export function useAuth() {
  const { user, setUser } = useAuthStore();

  const query = useQuery<AuthUser, ApiError>({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const data = await apiFetch<MeResponse>("/api/auth/me");
      return data.user;
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (query.data) setUser(query.data);
    if (query.error?.status === 401) setUser(null);
  }, [query.data, query.error, setUser]);

  return {
    user: query.data ?? user,
    isLoading: query.isLoading,
    isAuthenticated: !!query.data && !query.error,
  };
}
