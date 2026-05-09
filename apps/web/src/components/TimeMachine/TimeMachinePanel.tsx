import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useUiStore } from "@/store/uiStore";
import { usePlayerStore } from "@/store/playerStore";
import { useTimeMachine, useSavePlaylist, useGenreSeeds } from "@/hooks/useTimeMachine";
import YearSlider from "./YearSlider";
import ChartList from "./ChartList";
import type { SpotifyTrack } from "@/types/spotify";

export default function TimeMachinePanel() {
  const { timeMachineYear } = useUiStore();
  const { setTrack } = usePlayerStore();

  const [year, setYear] = useState(timeMachineYear ?? 1985);
  const [genre, setGenre] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);

  // Pre-fill year when navigating from "This Era" button in NowPlaying
  useEffect(() => {
    if (timeMachineYear) setYear(timeMachineYear);
  }, [timeMachineYear]);

  const { data: genreData } = useGenreSeeds();
  const { mutate: generate, data, isPending, error } = useTimeMachine();
  const { mutate: save, isPending: isSaving } = useSavePlaylist();

  function handleGenerate() {
    setSavedUrl(null);
    setSelectedId(null);
    const params: Parameters<typeof generate>[0] = { year };
    if (genre) params.genre = genre;
    generate(params);
  }

  function handleSelect(track: SpotifyTrack) {
    setSelectedId(track.id);
    setTrack(track);
  }

  function handleSave() {
    if (!data?.tracks.length) return;
    const saveParams: Parameters<typeof save>[0] = {
      year,
      trackIds: data.tracks.map((t) => t.id),
    };
    if (genre) saveParams.genre = genre;
    save(saveParams, { onSuccess: (res) => setSavedUrl(res.playlistUrl) });
  }

  return (
    <div className="flex h-full flex-col gap-5 p-6 overflow-hidden">
      {/* Header */}
      <div>
        <h2 className="font-display text-3xl tracking-widest text-text-primary">TIME MACHINE</h2>
        <p className="mt-1 font-sans text-sm text-text-muted">
          Travel to any year in music history.
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-4 shrink-0">
        <YearSlider value={year} onChange={setYear} />

        <div className="flex items-center gap-3">
          {/* Genre filter */}
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="flex-1 rounded-lg border border-border bg-bg-surface px-3 py-2 font-mono text-xs text-text-primary focus:border-accent-secondary focus:outline-none"
          >
            <option value="">All genres</option>
            {genreData?.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <button
            onClick={handleGenerate}
            disabled={isPending}
            className="rounded-lg bg-accent-secondary px-5 py-2 font-mono text-xs font-semibold text-white transition-opacity disabled:opacity-50 hover:opacity-90"
          >
            {isPending ? "Loading..." : "Generate"}
          </button>
        </div>
      </div>

      {/* Fun fact */}
      <AnimatePresence>
        {data?.funFact && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="shrink-0 rounded-lg border border-accent-secondary/20 bg-accent-secondary/5 px-4 py-2.5"
          >
            <p className="font-mono text-xs text-accent-secondary">💿 {data.funFact}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error */}
      {error && (
        <p className="font-mono text-xs text-red-400 shrink-0">{error.message}</p>
      )}

      {/* Track list */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        <AnimatePresence mode="wait">
          {isPending && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex h-40 items-center justify-center"
            >
              <div className="flex items-end gap-1">
                {[12, 20, 8, 24, 14].map((h, i) => (
                  <motion.div
                    key={i}
                    className="w-1.5 rounded-full bg-accent-secondary"
                    animate={{ height: [`${h}px`, `${h * 1.8}px`, `${h}px`] }}
                    transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.1, ease: "easeInOut" }}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {data && !isPending && (
            <motion.div
              key={`${year}-${genre}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col gap-2"
            >
              <ChartList
                tracks={data.tracks}
                selectedId={selectedId}
                onSelect={handleSelect}
              />
            </motion.div>
          )}

          {!data && !isPending && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex h-40 items-center justify-center"
            >
              <p className="font-mono text-xs text-text-muted">
                Pick a year and hit Generate
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Save to Spotify */}
      {data?.tracks.length && !isPending && (
        <div className="shrink-0 flex flex-col gap-2 pt-1 border-t border-border">
          {savedUrl ? (
            <a
              href={savedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-lg border border-accent-secondary/40 bg-accent-secondary/10 px-4 py-2.5 font-mono text-xs text-accent-secondary transition-opacity hover:opacity-80"
            >
              <span>✓</span> Open playlist in Spotify
            </a>
          ) : (
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center justify-center gap-2 rounded-lg border border-border py-2.5 font-mono text-xs text-text-muted transition-colors disabled:opacity-50 hover:border-accent-secondary hover:text-accent-secondary"
            >
              {isSaving ? "Saving..." : "Save to Spotify"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
