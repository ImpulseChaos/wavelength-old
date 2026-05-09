import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useUiStore } from "@/store/uiStore";
import { NowPlayingPanel } from "@/components/NowPlaying";
import { VibeSearchPanel } from "@/components/VibeSearch";
import { TimeMachinePanel } from "@/components/TimeMachine";
import { SixDegreesPanel } from "@/components/SixDegrees";
import TabBar from "@/components/shared/TabBar";
import { apiFetch } from "@/lib/api";
import type { AuthUser } from "@/store/authStore";

export default function Home() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [searchParams] = useSearchParams();
  const authError = searchParams.get("auth") === "error";

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg-primary">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen error={authError} />;
  }

  return <AppShell user={user!} />;
}

// ─── AppShell ────────────────────────────────────────────────────────────────

function AppShell({ user }: { user: AuthUser }) {
  const { activeTab, setActiveTab } = useUiStore();

  return (
    <div className="flex h-screen overflow-hidden bg-bg-primary text-text-primary">
      {/* Left sidebar — NowPlaying (always visible) */}
      <aside className="flex w-72 shrink-0 flex-col border-r border-border bg-bg-surface">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <span className="font-display text-lg tracking-widest text-accent-primary">WL</span>
          <span className="font-mono text-xs text-text-muted">now playing</span>
        </div>
        <div className="flex-1 overflow-hidden">
          <NowPlayingPanel />
        </div>
      </aside>

      {/* Main panel */}
      <main className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between border-b border-border bg-bg-surface px-6 py-3">
          <h1 className="font-display text-2xl tracking-widest text-accent-primary">
            WAVELENGTH
          </h1>
          <TabBar active={activeTab} onChange={setActiveTab} />
          <UserMenu user={user} />
        </header>

        {/* Tab content */}
        <div className="flex-1 overflow-hidden">
          {activeTab === "vibe" && <VibeSearchPanel />}
          {activeTab === "sixdegrees" && <SixDegreesPanel />}
          {activeTab === "timemachine" && <TimeMachinePanel />}
        </div>
      </main>
    </div>
  );
}

// ─── Tab placeholder ──────────────────────────────────────────────────────────

function TabPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex h-full items-center justify-center">
      <p className="font-mono text-sm text-text-muted">{label}</p>
    </div>
  );
}

// ─── UserMenu ─────────────────────────────────────────────────────────────────

function UserMenu({ user }: { user: AuthUser }) {
  async function handleLogout() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    window.location.reload();
  }

  return (
    <div className="flex items-center gap-3">
      <span className="font-sans text-sm text-text-muted">{user.displayName}</span>
      <button
        onClick={handleLogout}
        className="font-mono text-xs text-text-muted transition-colors hover:text-text-primary"
      >
        Logout
      </button>
    </div>
  );
}

// ─── Login screen ─────────────────────────────────────────────────────────────

function LoginScreen({ error }: { error: boolean }) {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-8 bg-bg-primary px-4">
      <div className="flex flex-col items-center gap-2">
        <h1 className="font-display text-7xl tracking-widest text-accent-primary">
          WAVELENGTH
        </h1>
        <p className="font-sans text-sm text-text-muted">
          Music intelligence. Vibe search · Now playing · Artist graph · Time machine.
        </p>
      </div>

      {error && (
        <p className="rounded border border-red-500/30 bg-red-500/10 px-4 py-2 font-mono text-xs text-red-400">
          Authentication failed — please try again.
        </p>
      )}

      <a
        href="/api/auth/login"
        className="flex items-center gap-3 rounded-full bg-accent-primary px-8 py-3 font-sans font-semibold text-bg-primary transition-opacity hover:opacity-90"
      >
        <SpotifyIcon />
        Connect Spotify
      </a>

      <p className="font-mono text-xs text-text-muted">
        Requires a Spotify account. Free or Premium.
      </p>
    </div>
  );
}

function SpotifyIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
    </svg>
  );
}
