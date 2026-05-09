import { useState, useEffect } from "react";
import { useArtistSearch } from "@/hooks/useSixDegrees";
import type { SpotifyArtist } from "@/types/spotify";

interface Props {
  onSelect: (artist: SpotifyArtist) => void;
  placeholder?: string;
  compact?: boolean;
}

export default function ArtistSearch({ onSelect, placeholder = "Search for an artist...", compact = false }: Props) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data: artists, isFetching } = useArtistSearch(debouncedQuery);

  function handleSelect(artist: SpotifyArtist) {
    onSelect(artist);
    setQuery("");
    setDebouncedQuery("");
    setOpen(false);
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={placeholder}
        className={`w-full rounded-lg border border-border bg-bg-surface font-mono text-xs text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none ${
          compact ? "px-3 py-1.5" : "px-4 py-2.5"
        }`}
      />

      {/* Dropdown */}
      {open && debouncedQuery.length >= 2 && (
        <div className="absolute z-10 mt-1 w-full rounded-lg border border-border bg-bg-elevated shadow-lg overflow-hidden">
          {isFetching && (
            <p className="px-4 py-2.5 font-mono text-xs text-text-muted">Searching...</p>
          )}
          {!isFetching && (!artists || artists.length === 0) && (
            <p className="px-4 py-2.5 font-mono text-xs text-text-muted">No results</p>
          )}
          {artists?.map((artist) => {
            const img = artist.images[artist.images.length - 1]?.url;
            return (
              <button
                key={artist.id}
                onMouseDown={() => handleSelect(artist)}
                className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-bg-surface"
              >
                <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-bg-surface">
                  {img && <img src={img} alt={artist.name} className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-sans text-sm text-text-primary">{artist.name}</p>
                  {artist.genres.length > 0 && (
                    <p className="truncate font-mono text-xs text-text-muted">
                      {artist.genres.slice(0, 2).join(", ")}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-mono text-xs text-text-muted">
                  {artist.popularity}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
