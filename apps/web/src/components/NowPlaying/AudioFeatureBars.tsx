import { motion } from "framer-motion";
import type { AudioFeatures } from "@/types/spotify";

interface Props {
  features: AudioFeatures;
}

const BARS: { key: keyof AudioFeatures; label: string; color: string }[] = [
  { key: "energy", label: "Energy", color: "#e8ff47" },
  { key: "danceability", label: "Dance", color: "#ff6b35" },
  { key: "valence", label: "Mood", color: "#7fff6e" },
  { key: "acousticness", label: "Acoustic", color: "#6eb4ff" },
];

export default function AudioFeatureBars({ features }: Props) {
  return (
    <div className="flex flex-col gap-2">
      {BARS.map(({ key, label, color }) => {
        const value = features[key] as number;
        return (
          <div key={key} className="flex items-center gap-2">
            <span className="w-14 shrink-0 font-mono text-xs text-text-muted">{label}</span>
            <div className="relative flex-1 h-1.5 rounded-full bg-bg-elevated overflow-hidden">
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{ backgroundColor: color }}
                initial={{ width: 0 }}
                animate={{ width: `${value * 100}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            </div>
            <span className="w-8 text-right font-mono text-xs text-text-muted">
              {Math.round(value * 100)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
