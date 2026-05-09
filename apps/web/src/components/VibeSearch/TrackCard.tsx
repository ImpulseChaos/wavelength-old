import type { TrackWithFeatures } from "@/types/api";
import type { SpotifyTrack, AudioFeatures } from "@/types/spotify";

interface Props {
  item: TrackWithFeatures;
  isSelected: boolean;
  onSelect: (track: SpotifyTrack, features: AudioFeatures | null) => void;
}

const SPARKLINE_KEYS: (keyof AudioFeatures)[] = [
  "energy",
  "danceability",
  "valence",
  "acousticness",
];
const SPARKLINE_COLORS = ["#e8ff47", "#ff6b35", "#7fff6e", "#6eb4ff"];

export default function TrackCard({ item, isSelected, onSelect }: Props) {
  const { track, features } = item;
  const albumArt = track.album.images[track.album.images.length - 1]?.url; // smallest image
  const artists = track.artists.map((a) => a.name).join(", ");

  return (
    <button
      onClick={() => onSelect(track, features)}
      className={`group flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors ${
        isSelected
          ? "bg-accent-primary/10 ring-1 ring-accent-primary/50"
          : "hover:bg-bg-elevated"
      }`}
    >
      {/* Album art */}
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded">
        {albumArt ? (
          <img src={albumArt} alt={track.album.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-bg-elevated">
            <span className="text-text-muted text-xs">♪</span>
          </div>
        )}
        {isSelected && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <span className="text-accent-primary text-xs">▶</span>
          </div>
        )}
      </div>

      {/* Track info */}
      <div className="min-w-0 flex-1">
        <p className="truncate font-sans text-sm font-medium text-text-primary leading-tight">
          {track.name}
        </p>
        <p className="truncate font-sans text-xs text-text-muted">{artists}</p>

        {/* Sparkline */}
        {features && (
          <div className="mt-1.5 flex items-end gap-0.5 h-3">
            {SPARKLINE_KEYS.map((key, i) => {
              const val = features[key] as number;
              return (
                <div
                  key={key}
                  className="w-3 rounded-sm transition-all duration-300"
                  style={{
                    height: `${Math.max(2, val * 12)}px`,
                    backgroundColor: SPARKLINE_COLORS[i],
                    opacity: 0.7,
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Open in Spotify */}
      <a
        href={track.external_urls.spotify}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 text-text-muted hover:text-accent-primary"
        title="Open in Spotify"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <path d="M10 6v2H5v11h11v-5h2v7H3V6h7zm11-3v8h-2V6.413l-7.793 7.794-1.414-1.414L17.585 5H13V3h8z" />
        </svg>
      </a>
    </button>
  );
}
