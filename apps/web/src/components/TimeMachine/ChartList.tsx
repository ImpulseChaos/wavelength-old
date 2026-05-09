import { motion } from "framer-motion";
import { usePlayerStore } from "@/store/playerStore";
import type { SpotifyTrack } from "@/types/spotify";

interface Props {
  tracks: SpotifyTrack[];
  selectedId: string | null;
  onSelect: (track: SpotifyTrack) => void;
}

export default function ChartList({ tracks, selectedId, onSelect }: Props) {
  return (
    <div className="flex flex-col gap-0.5">
      {tracks.map((track, index) => (
        <ChartEntry
          key={track.id}
          track={track}
          rank={index + 1}
          isSelected={selectedId === track.id}
          onSelect={onSelect}
          delay={index * 0.03}
        />
      ))}
    </div>
  );
}

function ChartEntry({
  track,
  rank,
  isSelected,
  onSelect,
  delay,
}: {
  track: SpotifyTrack;
  rank: number;
  isSelected: boolean;
  onSelect: (track: SpotifyTrack) => void;
  delay: number;
}) {
  const albumArt = track.album.images[track.album.images.length - 1]?.url;
  const artists = track.artists.map((a) => a.name).join(", ");

  return (
    <motion.button
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, delay }}
      onClick={() => onSelect(track)}
      className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
        isSelected
          ? "bg-accent-secondary/10 ring-1 ring-accent-secondary/40"
          : "hover:bg-bg-elevated"
      }`}
    >
      {/* Rank number */}
      <span
        className={`w-6 shrink-0 text-right font-display text-lg leading-none ${
          rank <= 3 ? "text-accent-secondary" : "text-text-muted opacity-40"
        }`}
      >
        {rank}
      </span>

      {/* Album art */}
      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded">
        {albumArt ? (
          <img src={albumArt} alt={track.album.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-bg-elevated text-text-muted text-xs">
            ♪
          </div>
        )}
      </div>

      {/* Track info */}
      <div className="min-w-0 flex-1">
        <p className="truncate font-sans text-sm font-medium text-text-primary leading-tight">
          {track.name}
        </p>
        <p className="truncate font-sans text-xs text-text-muted">{artists}</p>
      </div>

      {/* Release year badge */}
      <span className="shrink-0 font-mono text-xs text-text-muted opacity-60">
        {track.album.release_date?.slice(0, 4)}
      </span>

      {/* External link */}
      <a
        href={track.external_urls.spotify}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 text-text-muted hover:text-accent-secondary"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
          <path d="M10 6v2H5v11h11v-5h2v7H3V6h7zm11-3v8h-2V6.413l-7.793 7.794-1.414-1.414L17.585 5H13V3h8z" />
        </svg>
      </a>
    </motion.button>
  );
}

// Re-export so the panel can use it without a separate import
export { usePlayerStore };
