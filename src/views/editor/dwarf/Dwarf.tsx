import { useState } from "react";
import { NumberField } from "../../../components/NumberField";
import type { U8Array } from "../../../helpers/u8array/uint8array";
import { xpToLevel } from "../../../helpers/xpToLevel/xpToLevel";
import { DWARFS, PERK_UID, PROMO_RANKS, UUIDS, XP_TABLE } from "../../../constant/dwarfs";

const CLASS_UID = "030000005850";
const XP_OFFSET = 26;
const PROMOTION_OFFSET = 108;
const PERK_OFFSET = 26;
const MAX_LEVEL = 25;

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
  const dwarfUid = `${UUIDS[dwarf] as string}${CLASS_UID}`;

  const rawXp = data.getInt32(dwarfUid, XP_OFFSET);
  const { level, xp } = xpToLevel(rawXp);
  const promotion = data.getInt32(dwarfUid, XP_OFFSET + PROMOTION_OFFSET);
  const perks = Math.max(0, data.getInt32(PERK_UID, PERK_OFFSET));

  const setLevel = (value: number): void => {
    const clamped = Math.max(1, Math.min(MAX_LEVEL, value));
    const nextXp = clamped >= MAX_LEVEL ? 0 : xp;
    data.setInt32(dwarfUid, XP_OFFSET, XP_TABLE[clamped - 1] + nextXp);
    onChange();
  };

  const setXp = (value: number): void => {
    const clamped = Math.max(0, Math.min(XP_TABLE[level] ?? 0, value));
    data.setInt32(dwarfUid, XP_OFFSET, XP_TABLE[level - 1] + clamped);
    onChange();
  };

  const setPromotion = (value: number): void => {
    data.setInt32(dwarfUid, XP_OFFSET + PROMOTION_OFFSET, value);
    onChange();
  };

  const setPerks = (value: number): void => {
    data.setInt32(PERK_UID, PERK_OFFSET, value);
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
        <NumberField label="Level" value={level} min={1} max={MAX_LEVEL} onChange={setLevel} />
        <NumberField
          label="XP (into current level)"
          value={xp}
          min={0}
          max={XP_TABLE[level] ?? 0}
          onChange={setXp}
        />
        <label className="flex items-center justify-between gap-3 rounded border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100">
          <span>Promotion</span>
          <select
            className="rounded bg-neutral-900 px-2 py-1 outline-none focus:ring-1 focus:ring-amber-500"
            value={promotion}
            onChange={(e) => setPromotion(Number(e.target.value))}
          >
            {PROMO_RANKS.map((rank, index) => (
              <option key={rank} value={index}>
                {rank}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-amber-500">
          Perk Points (shared across all dwarves)
        </h3>
        <NumberField label="Perk Points" value={perks} min={0} onChange={setPerks} />
      </div>
    </div>
  );
}
