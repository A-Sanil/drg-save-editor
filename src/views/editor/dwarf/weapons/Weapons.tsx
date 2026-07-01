import { useMemo } from "react";
import { NumberField } from "../../../../components/NumberField";
import type { U8Array } from "../../../../helpers/u8array/uint8array";
import { getWeaponEntries, setWeaponXp } from "../../../../helpers/saveParser";
import { MAX_WEAPON_LEVEL } from "../../../../constant/weapons";

interface Props {
  data: U8Array;
  onChange: () => void;
}

export function Weapons({ data, onChange }: Props) {
  const entries = useMemo(() => getWeaponEntries(data), [data]);

  if (entries.length === 0) {
    return <p className="text-neutral-400">No weapon maintenance data found in this save.</p>;
  }

  return (
    <div className="w-full space-y-4">
      <p className="text-xs text-neutral-500">
        Weapons are listed in save order, not by name (the save file doesn't
        record which weapon each entry belongs to). Maintenance level is
        derived from XP and updates automatically.
      </p>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {entries.map((entry) => (
          <div
            key={entry.position}
            className="rounded border border-neutral-700 bg-neutral-800 px-3 py-2"
          >
            <div className="mb-2 flex items-center justify-between text-sm">
              <span>Weapon {entry.index + 1}</span>
              <span className="text-neutral-400">
                Level {entry.level} / {MAX_WEAPON_LEVEL}
              </span>
            </div>
            <NumberField
              label="Maintenance XP"
              value={entry.xp}
              min={0}
              onChange={(value) => {
                setWeaponXp(data, entry, value);
                onChange();
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
