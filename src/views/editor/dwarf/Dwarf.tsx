import { useState } from "react";
import { NumberField } from "../../../components/NumberField";
import type { U8Array } from "../../../helpers/u8array/uint8array";
import {
  getDwarfLevel,
  getDwarfPromotion,
  getPerkPoints,
  setDwarfLevel,
  setDwarfPromotion,
  setPerkPoints,
} from "../../../helpers/saveParser";
import { DWARFS, MAX_DWARF_LEVEL, PROMO_RANKS } from "../../../constant/dwarfs";
import { XP_TABLE } from "../../../constant/dwarfs";

const DWARF_LIST: DWARFS[] = [
  DWARFS.DRILLER,
  DWARFS.GUNNER,
  DWARFS.SCOUT,
  DWARFS.ENGINEER,
];

const DWARF_LABELS: Record<DWARFS, string> = {
  [DWARFS.DRILLER]: "Driller",
  [DWARFS.GUNNER]: "Gunner",
  [DWARFS.SCOUT]: "Scout",
  [DWARFS.ENGINEER]: "Engineer",
};

interface Props {
  data: U8Array;
  onChange: () => void;
}

export function Dwarf({ data, onChange }: Props) {
  const [dwarf, setDwarf] = useState<DWARFS>(DWARFS.DRILLER);

  const { level, xp } = getDwarfLevel(data, dwarf);
  const promotion = getDwarfPromotion(data, dwarf);
  const perks = getPerkPoints(data);
  const isMaxPromotion = promotion >= PROMO_RANKS.length - 1;

  const handleLevel = (value: number): void => {
    setDwarfLevel(data, dwarf, value, xp);
    onChange();
  };

  const handleXp = (value: number): void => {
    setDwarfLevel(data, dwarf, level, value);
    onChange();
  };

  const handlePromotion = (value: number): void => {
    setDwarfPromotion(data, dwarf, value);
    onChange();
  };

  const handlePerks = (value: number): void => {
    setPerkPoints(data, value);
    onChange();
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex gap-2">
        {DWARF_LIST.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDwarf(d)}
            className={`rounded px-3 py-1.5 text-sm font-medium ${
              dwarf === d
                ? "bg-amber-600 text-neutral-950"
                : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
            }`}
          >
            {DWARF_LABELS[d]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        <NumberField
          label="Level"
          value={level}
          min={1}
          max={MAX_DWARF_LEVEL}
          onChange={handleLevel}
        />
        <NumberField
          label="XP (into current level)"
          value={xp}
          min={0}
          max={XP_TABLE[level] ?? 0}
          onChange={handleXp}
        />
        <label className="flex items-center justify-between gap-3 rounded border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100">
          <span>Promotion</span>
          <select
            className="rounded bg-neutral-900 px-2 py-1 outline-none focus:ring-1 focus:ring-amber-500"
            value={promotion}
            onChange={(e) => handlePromotion(Number(e.target.value))}
          >
            {PROMO_RANKS.map((rank, index) => (
              <option key={rank} value={index}>
                {rank}
              </option>
            ))}
          </select>
        </label>
      </div>
      {isMaxPromotion && (
        <p className="text-xs text-neutral-500">
          "Legendary 3+" is a catch-all for any promotion count beyond what the
          game displays individually - your real count is preserved as long as
          this stays selected.
        </p>
      )}

      <div>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-amber-500">
          Perk Points (shared across all dwarves)
        </h3>
        <NumberField label="Perk Points" value={perks} min={0} onChange={handlePerks} />
      </div>
    </div>
  );
}
