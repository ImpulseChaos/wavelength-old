import type { ActiveTab } from "@/store/uiStore";

const TABS: { id: ActiveTab; label: string }[] = [
  { id: "vibe", label: "Vibe Search" },
  { id: "sixdegrees", label: "Six Degrees" },
  { id: "timemachine", label: "Time Machine" },
];

interface Props {
  active: ActiveTab;
  onChange: (tab: ActiveTab) => void;
}

export default function TabBar({ active, onChange }: Props) {
  return (
    <nav className="flex gap-1">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`rounded px-4 py-1.5 font-mono text-xs transition-colors ${
            active === tab.id
              ? "bg-accent-primary text-bg-primary font-semibold"
              : "text-text-muted hover:text-text-primary"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
