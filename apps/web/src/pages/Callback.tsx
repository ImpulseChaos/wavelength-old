import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { AuthUser } from "@/store/authStore";

interface CallbackResponse {
  user: AuthUser;
}

export default function Callback() {
  const navigate = useNavigate();
  const { setUser } = useAuthStore();
  const didRun = useRef(false);

  useEffect(() => {
    // Strict mode fires twice in dev — guard with ref
    if (didRun.current) return;
    didRun.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    const error = params.get("error");

    if (error || !code || !state) {
      navigate("/?auth=error");
      return;
    }

    apiFetch<CallbackResponse>("/api/auth/callback", {
      method: "POST",
      body: JSON.stringify({ code, state }),
    })
      .then((data) => {
        setUser(data.user);
        navigate("/");
      })
      .catch(() => {
        navigate("/?auth=error");
      });
  }, [navigate, setUser]);

  return (
    <div className="flex h-screen items-center justify-center bg-bg-primary">
      <div className="flex flex-col items-center gap-4">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent-primary border-t-transparent" />
        <p className="font-mono text-sm text-text-muted">Connecting to Spotify...</p>
      </div>
    </div>
  );
}
