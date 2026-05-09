import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

interface Props {
  progressMs: number;
  durationMs: number;
  isPlaying: boolean;
}

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function ProgressBar({ progressMs, durationMs, isPlaying }: Props) {
  const [local, setLocal] = useState(progressMs);
  const baseRef = useRef({ progressMs, ts: Date.now() });

  // Sync from server poll
  useEffect(() => {
    baseRef.current = { progressMs, ts: Date.now() };
    setLocal(progressMs);
  }, [progressMs]);

  // Tick every 500ms when playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => {
      const elapsed = Date.now() - baseRef.current.ts;
      setLocal(Math.min(baseRef.current.progressMs + elapsed, durationMs));
    }, 500);
    return () => clearInterval(id);
  }, [isPlaying, durationMs]);

  const pct = durationMs > 0 ? (local / durationMs) * 100 : 0;

  return (
    <div className="flex flex-col gap-1">
      <div className="relative h-1 rounded-full bg-bg-elevated overflow-hidden">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-accent-primary"
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5, ease: "linear" }}
        />
      </div>
      <div className="flex justify-between font-mono text-xs text-text-muted">
        <span>{fmt(local)}</span>
        <span>{fmt(durationMs)}</span>
      </div>
    </div>
  );
}
