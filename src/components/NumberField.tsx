interface Props {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

export function NumberField({ label, value, onChange, min = 0, max }: Props) {
  return (
    <label className="flex items-center justify-between gap-3 rounded border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100">
      <span className="capitalize">{label}</span>
      <input
        type="number"
        className="w-32 rounded bg-neutral-900 px-2 py-1 text-right outline-none focus:ring-1 focus:ring-amber-500"
        value={value}
        min={min}
        max={max}
        onChange={(e) => {
          const next = Number(e.target.value);
          if (Number.isNaN(next)) return;
          const clamped = Math.max(min, max === undefined ? next : Math.min(max, next));
          onChange(clamped);
        }}
      />
    </label>
  );
}
