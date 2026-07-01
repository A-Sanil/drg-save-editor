import { useMemo } from "react";
import type { U8Array } from "../../../helpers/u8array/uint8array";
import { getOwnedSchematics, type OwnedSchematic } from "../../../helpers/saveParser";
import { SCHEMATIC_CATEGORY } from "../../../constant/overclocks";

interface Props {
  data: U8Array;
}

const CATEGORY_LABELS: Record<SCHEMATIC_CATEGORY, string> = {
  [SCHEMATIC_CATEGORY.WEAPON]: "Weapon Overclocks",
  [SCHEMATIC_CATEGORY.WEAPON_SKIN]: "Weapon Skins",
  [SCHEMATIC_CATEGORY.VICTORY_MOVE]: "Victory Moves",
  [SCHEMATIC_CATEGORY.COSMETIC_BEARD]: "Cosmetic - Beards",
  [SCHEMATIC_CATEGORY.COSMETIC_HEADWEAR]: "Cosmetic - Headwear",
  [SCHEMATIC_CATEGORY.COSMETIC_MUSTACHE]: "Cosmetic - Moustaches",
  [SCHEMATIC_CATEGORY.COSMETIC_SIDEBURNS]: "Cosmetic - Sideburns",
};

function groupByCategory(items: OwnedSchematic[]): Map<SCHEMATIC_CATEGORY, OwnedSchematic[]> {
  const groups = new Map<SCHEMATIC_CATEGORY, OwnedSchematic[]>();
  for (const item of items) {
    const list = groups.get(item.category) ?? [];
    list.push(item);
    groups.set(item.category, list);
  }
  return groups;
}

export function Schematics({ data }: Props) {
  const owned = useMemo(() => getOwnedSchematics(data), [data]);
  const groups = useMemo(() => groupByCategory(owned), [owned]);

  return (
    <div className="w-full space-y-8">
      <p className="text-xs text-neutral-500">
        Read-only for now: overclocks/cosmetics are stored as a resizable
        list in the save, and safely toggling ownership needs more careful
        write logic than a fixed-offset field does. This shows exactly what
        the save currently has forged or unforged.
      </p>

      {owned.length === 0 && (
        <p className="text-neutral-400">No forged or unforged schematics found in this save.</p>
      )}

      {[...groups.entries()].map(([category, items]) => (
        <div key={category}>
          <h3 className="mb-3 border-b border-amber-600 pb-1 text-sm font-semibold uppercase tracking-wide text-amber-500">
            {CATEGORY_LABELS[category]} ({items.length})
          </h3>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <div
                key={item.guid}
                className="flex items-center justify-between rounded border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm"
              >
                <div>
                  <div className="text-neutral-100">{item.name}</div>
                  {(item.dwarf || item.weapon) && (
                    <div className="text-xs text-neutral-500">
                      {[item.dwarf, item.weapon].filter(Boolean).join(" - ")}
                    </div>
                  )}
                </div>
                <span
                  className={`rounded px-2 py-0.5 text-xs font-medium ${
                    item.status === "FORGED"
                      ? "bg-amber-600 text-neutral-950"
                      : "bg-neutral-700 text-neutral-300"
                  }`}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
