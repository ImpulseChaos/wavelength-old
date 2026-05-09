import { useState, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useVibeSearch } from "@/hooks/useVibeSearch";
import { usePlayerStore } from "@/store/playerStore";
import type { SpotifyTrack, AudioFeatures } from "@/types/spotify";
import type { VibeFeatures } from "@/types/api";
import WaveformLoader from "./WaveformLoader";
import TrackCard from "./TrackCard";

export default function VibeSearchPanel() {
  const [prompt, setPrompt] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { mutate, data, isPending, error } = useVibeSearch();
  const { setTrack, setFeatures } = usePlayerStore();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || isPending) return;
    mutate(prompt.trim());
    setSelectedId(null);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  }

  function handleSelect(track: SpotifyTrack, features: AudioFeatures | null) {
    setSelectedId(track.id);
    setTrack(track);
    if (features) setFeatures(features);
  }

  return (
    <div className="flex h-full flex-col gap-6 p-6 overflow-hidden">
      {/* Header */}
      <div>
        <h2 className="font-display text-3xl tracking-widest text-text-primary">
          VIBE SEARCH
        </h2>
        <p className="mt-1 font-sans text-sm text-text-muted">
          Describe a mood, moment, or feeling — get a matching playlist.
        </p>
      </div>

      {/* Search form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="relative rounded-xl border border-border bg-bg-surface transition-colors focus-within:border-accent-primary/50">
          <textarea
            ref={textareaRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe a vibe, mood, or moment..."
            rows={3}
            className="w-full resize-none rounded-xl bg-transparent px-4 py-3 font-sans text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
          />
          <div className="flex items-center justify-between border-t border-border px-4 py-2">
            <span className="font-mono text-xs text-text-muted">
              ↵ Enter to search · Shift+↵ for new line
            </span>
            <button
              type="submit"
              disabled={!prompt.trim() || isPending}
              className="rounded-lg bg-accent-primary px-4 py-1.5 font-mono text-xs font-semibold text-bg-primary transition-opacity disabled:opacity-40 hover:opacity-90"
            >
              Search
            </button>
          </div>
        </div>

        {/* Vibe chips — show what Claude interpreted */}
        <AnimatePresence>
          {data?.vibeFeatures && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap gap-1.5"
            >
              <VibeChips features={data.vibeFeatures} />
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {/* Results area */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {isPending && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex h-full items-center justify-center"
            >
              <WaveformLoader />
            </motion.div>
          )}

          {error && !isPending && (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex h-full items-center justify-center"
            >
              <p className="font-mono text-xs text-red-400">
                {error.message || "Something went wrong. Try again."}
              </p>
            </motion.div>
          )}

          {data && !isPending && (
            <motion.div
              key={data.prompt}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="flex h-full flex-col gap-1 overflow-y-auto"
            >
              <p className="shrink-0 mb-2 font-mono text-xs text-text-muted">
                {data.results.length} tracks for &ldquo;{data.prompt}&rdquo;
              </p>
              {data.results.map((item) => (
                <TrackCard
                  key={item.track.id}
                  item={item}
                  isSelected={selectedId === item.track.id}
                  onSelect={handleSelect}
                />
              ))}
            </motion.div>
          )}

          {!data && !isPending && !error && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex h-full flex-col items-center justify-center gap-3 text-center"
            >
              <div className="flex items-end gap-1 h-8 opacity-20">
                {[14, 22, 10, 28, 16, 20, 12].map((h, i) => (
                  <div
                    key={i}
                    className="w-1.5 rounded-full bg-accent-primary"
                    style={{ height: `${h}px` }}
                  />
                ))}
              </div>
              <p className="font-sans text-sm text-text-muted max-w-xs">
                Try &ldquo;late night drive through a neon city&rdquo; or &ldquo;Sunday morning coffee and rain&rdquo;
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function VibeChips({ features }: { features: VibeFeatures }) {
  const chips: { label: string; value: string }[] = [];

  if (features.seed_genres?.length) {
    features.seed_genres.forEach((g) => chips.push({ label: "genre", value: g }));
  }

  const numericLabels: Partial<Record<keyof VibeFeatures, string>> = {
    target_energy: "energy",
    target_valence: "mood",
    target_danceability: "dance",
    target_acousticness: "acoustic",
    target_tempo: "bpm",
  };

  for (const [key, label] of Object.entries(numericLabels)) {
    const val = features[key as keyof VibeFeatures];
    if (val !== undefined && typeof val === "number") {
      const display = key === "target_tempo" ? `${Math.round(val)} bpm` : `${Math.round(val * 100)}%`;
      chips.push({ label, value: display });
    }
  }

  return (
    <>
      {chips.map((c, i) => (
        <span
          key={i}
          className="rounded-full border border-border bg-bg-elevated px-2.5 py-0.5 font-mono text-xs text-text-muted"
        >
          <span className="text-accent-primary">{c.label}</span>
          <span className="mx-1 opacity-40">·</span>
          {c.value}
        </span>
      ))}
    </>
  );
}
