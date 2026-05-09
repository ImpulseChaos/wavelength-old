import { motion, AnimatePresence } from "framer-motion";
import { usePlayerStore } from "@/store/playerStore";
import { useArtistStore } from "@/store/artistStore";
import { useUiStore } from "@/store/uiStore";
import { usePlayerState } from "@/hooks/usePlayerState";
import { useLyrics } from "@/hooks/useLyrics";
import ProgressBar from "./ProgressBar";
import AudioFeatureBars from "./AudioFeatureBars";
import LyricsPanel from "./LyricsPanel";
import type { SpotifyArtist } from "@/types/spotify";

export default function NowPlayingPanel() {
  usePlayerState(); // starts the 3s poll

  const { currentTrack, audioFeatures, isPlaying, progressMs } = usePlayerStore();
  const { setGraphOrigin, setSelectedArtist } = useArtistStore();
  const { setActiveTab, setTimeMachineYear } = useUiStore();

  const primaryArtist = currentTrack?.artists[0] ?? null;
  const { data: lyricsData } = useLyrics(
    currentTrack?.name ?? null,
    primaryArtist?.name ?? null
  );

  const albumArt = currentTrack?.album.images[0]?.url;

  function handleExploreArtist() {
    if (!primaryArtist) return;
    // Store what we have from the track; Six Degrees will fetch the full object
    setSelectedArtist(primaryArtist as unknown as SpotifyArtist);
    setGraphOrigin(primaryArtist as unknown as SpotifyArtist);
    setActiveTab("sixdegrees");
  }

  function handleThisEra() {
    const year = currentTrack?.album.release_date?.slice(0, 4);
    if (year) {
      setTimeMachineYear(parseInt(year, 10));
      setActiveTab("timemachine");
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 p-4 overflow-y-auto">
      {/* Album art */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentTrack?.id ?? "empty"}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3 }}
          className="relative aspect-square w-full overflow-hidden rounded-lg"
        >
          {albumArt ? (
            <>
              <img
                src={albumArt}
                alt={currentTrack?.album.name}
                className="h-full w-full object-cover"
              />
              {/* bloom shadow */}
              <div
                className="pointer-events-none absolute inset-0 rounded-lg"
                style={{
                  boxShadow: isPlaying
                    ? "0 0 40px 8px rgba(232,255,71,0.15)"
                    : "none",
                  transition: "box-shadow 0.6s ease",
                }}
              />
              {/* playing pulse ring */}
              {isPlaying && (
                <motion.div
                  className="absolute inset-0 rounded-lg border border-accent-primary/30"
                  animate={{ opacity: [0.4, 0.8, 0.4] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                />
              )}
            </>
          ) : (
            <div className="flex h-full items-center justify-center bg-bg-elevated">
              <MusicIcon />
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Track info */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentTrack?.id ?? "empty-info"}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col gap-0.5"
        >
          {currentTrack ? (
            <>
              <p className="truncate font-sans font-semibold text-text-primary leading-tight">
                {currentTrack.name}
              </p>
              <p className="truncate font-sans text-sm text-text-muted">
                {currentTrack.artists.map((a) => a.name).join(", ")}
              </p>
              <p className="truncate font-mono text-xs text-text-muted opacity-60">
                {currentTrack.album.name}
              </p>
            </>
          ) : (
            <p className="font-mono text-xs text-text-muted">Nothing playing</p>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Progress bar */}
      {currentTrack && (
        <ProgressBar
          progressMs={progressMs}
          durationMs={currentTrack.duration_ms}
          isPlaying={isPlaying}
        />
      )}

      {/* Audio feature bars */}
      {audioFeatures && (
        <div className="flex flex-col gap-1.5">
          <p className="font-mono text-xs uppercase tracking-widest text-text-muted">
            Audio
          </p>
          <AudioFeatureBars features={audioFeatures} />
        </div>
      )}

      {/* Lyrics */}
      {currentTrack && (
        <div className="flex flex-1 flex-col gap-1.5 min-h-0">
          <p className="font-mono text-xs uppercase tracking-widest text-text-muted shrink-0">
            Lyrics
          </p>
          <div className="flex-1 min-h-0">
            <LyricsPanel
              lines={lyricsData?.lines ?? []}
              progressMs={progressMs}
              durationMs={currentTrack.duration_ms}
              restricted={lyricsData?.restricted ?? false}
            />
          </div>
        </div>
      )}

      {/* Action buttons */}
      {currentTrack && (
        <div className="flex shrink-0 gap-2 pt-1">
          <button
            onClick={handleExploreArtist}
            className="flex-1 rounded border border-border py-2 font-mono text-xs text-text-muted transition-colors hover:border-accent-primary hover:text-accent-primary"
          >
            Explore Artist
          </button>
          <button
            onClick={handleThisEra}
            className="flex-1 rounded border border-border py-2 font-mono text-xs text-text-muted transition-colors hover:border-accent-secondary hover:text-accent-secondary"
          >
            This Era
          </button>
        </div>
      )}
    </div>
  );
}

function MusicIcon() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className="text-text-muted opacity-40"
    >
      <path d="M9 18V5l12-2v13" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  );
}
