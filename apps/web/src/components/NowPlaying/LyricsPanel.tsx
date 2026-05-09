import { useEffect, useRef } from "react";
import type { LyricsLine } from "@/hooks/useLyrics";

interface Props {
  lines: LyricsLine[];
  progressMs: number;
  durationMs: number;
  restricted: boolean;
}

export default function LyricsPanel({ lines, progressMs, durationMs, restricted }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLParagraphElement>(null);

  // Approximate active line from progress fraction
  const fraction = durationMs > 0 ? progressMs / durationMs : 0;
  const activeIdx = Math.min(Math.floor(fraction * lines.length), lines.length - 1);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activeIdx]);

  if (lines.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="font-mono text-xs text-text-muted">Lyrics unavailable</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex flex-col gap-1 overflow-y-auto h-full pr-1"
      style={{ maskImage: "linear-gradient(to bottom, transparent, black 15%, black 85%, transparent)" }}
    >
      {restricted && (
        <p className="mb-2 font-mono text-xs text-text-muted text-center">Preview only</p>
      )}
      {lines.map((line, i) => (
        <p
          key={i}
          ref={i === activeIdx ? activeRef : null}
          className={`font-mono text-xs leading-relaxed transition-colors duration-300 ${
            i === activeIdx
              ? "text-accent-primary font-medium"
              : i < activeIdx
              ? "text-text-muted"
              : "text-text-muted opacity-60"
          }`}
        >
          {line.text}
        </p>
      ))}
    </div>
  );
}
