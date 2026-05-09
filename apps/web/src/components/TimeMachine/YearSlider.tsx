const MIN_YEAR = 1958;
const MAX_YEAR = new Date().getFullYear();

const DECADES = Array.from(
  { length: Math.floor((MAX_YEAR - MIN_YEAR) / 10) + 1 },
  (_, i) => MIN_YEAR + i * 10
).filter((y) => y <= MAX_YEAR);

interface Props {
  value: number;
  onChange: (year: number) => void;
}

export default function YearSlider({ value, onChange }: Props) {
  const pct = ((value - MIN_YEAR) / (MAX_YEAR - MIN_YEAR)) * 100;

  return (
    <div className="flex flex-col gap-3">
      {/* Year display */}
      <div className="flex items-baseline gap-2">
        <span className="font-display text-5xl text-accent-secondary">{value}</span>
        <span className="font-mono text-xs text-text-muted">
          {value === MAX_YEAR ? "today" : `${MAX_YEAR - value} years ago`}
        </span>
      </div>

      {/* Slider track */}
      <div className="relative py-2">
        <input
          type="range"
          min={MIN_YEAR}
          max={MAX_YEAR}
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value, 10))}
          className="w-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, #ff6b35 ${pct}%, #2a2a38 ${pct}%)`,
            height: "3px",
            borderRadius: "2px",
            outline: "none",
          }}
        />
      </div>

      {/* Decade markers */}
      <div className="relative h-4">
        {DECADES.map((decade) => {
          const left = ((decade - MIN_YEAR) / (MAX_YEAR - MIN_YEAR)) * 100;
          return (
            <button
              key={decade}
              onClick={() => onChange(decade)}
              className="absolute -translate-x-1/2 font-mono text-xs text-text-muted transition-colors hover:text-accent-secondary"
              style={{ left: `${left}%` }}
            >
              {String(decade).slice(2)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
