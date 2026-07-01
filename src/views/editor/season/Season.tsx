import { useMemo, useState } from "react";
import { NumberField } from "../../../components/NumberField";
import type { U8Array } from "../../../helpers/u8array/uint8array";
import { getAvailableSeasons, getSeasonProgress, setSeasonProgress } from "../../../helpers/saveParser";

interface Props {
  data: U8Array;
  onChange: () => void;
}

export function Season({ data, onChange }: Props) {
  const seasons = useMemo(() => getAvailableSeasons(data), [data]);
  const [seasonId, setSeasonId] = useState<number | null>(
    seasons.length > 0 ? seasons[seasons.length - 1].id : null,
  );

  if (seasons.length === 0) {
    return <p className="text-neutral-400">No season (Performance Pass) data found in this save.</p>;
  }

  const season = seasons.find((s) => s.id === seasonId) ?? seasons[seasons.length - 1];
  const { xp, scrip } = getSeasonProgress(data, season);

  const handleXp = (value: number): void => {
    setSeasonProgress(data, season, { xp: value });
    onChange();
  };

  const handleScrip = (value: number): void => {
    setSeasonProgress(data, season, { scrip: value });
    onChange();
  };

  return (
    <div className="w-full space-y-6">
      <label className="flex items-center justify-between gap-3 rounded border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100">
        <span>Season</span>
        <select
          className="rounded bg-neutral-900 px-2 py-1 outline-none focus:ring-1 focus:ring-amber-500"
          value={season.id}
          onChange={(e) => setSeasonId(Number(e.target.value))}
        >
          {seasons.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        <NumberField label="Season XP" value={xp} min={0} onChange={handleXp} />
        <NumberField label="Scrip (Tokens)" value={scrip} min={0} onChange={handleScrip} />
      </div>
    </div>
  );
}
