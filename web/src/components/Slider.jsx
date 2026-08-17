export default function Slider({ label, value, min, max, step, onChange, format }) {
  return (
    <label className="block">
      <span className="mb-2 flex items-start justify-between gap-2 text-xs uppercase leading-tight tracking-widest text-slate-500">
        <span className="min-w-0">{label}</span>
        <span className="shrink-0 font-mono text-sm normal-case tracking-normal text-accent-400">
          {format ? format(value) : value}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
