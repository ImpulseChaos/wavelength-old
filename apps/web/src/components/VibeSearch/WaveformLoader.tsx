import { motion } from "framer-motion";

export default function WaveformLoader() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-end gap-1 h-10">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <motion.div
            key={i}
            className="w-1.5 rounded-full bg-accent-primary"
            animate={{ height: ["6px", "32px", "6px"] }}
            transition={{
              duration: 0.9,
              repeat: Infinity,
              delay: i * 0.1,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
      <p className="font-mono text-xs text-text-muted">Translating your vibe...</p>
    </div>
  );
}
