import { useMemo } from "react";
import { NumberField } from "../../../components/NumberField";
import { b } from "../../../helpers/hexToByte/hexToByte";
import type { U8Array } from "../../../helpers/u8array/uint8array";
import {
  CATEGORIES,
  EXPANDED_RESOURCE_NAMES,
  ITEMS,
  RESOURCES,
} from "../../../constant/resources";

const MAX_RESOURCE = 0x0f_ff_ff_ff;

interface Props {
  data: U8Array;
  onChange: () => void;
}

export function Resources({ data, onChange }: Props) {
  // Mineral/brewing item GUIDs only appear once, after the "Resources" section
  // marker - searching from there avoids matching an unrelated earlier byte run.
  const resourcesOffset = useMemo(() => data.indexOfMulti(b`Resources`), [data]);

  const readAmount = (item: ITEMS): number => {
    const uuid = RESOURCES[item];
    const raw =
      item === ITEMS.CREDITS || item === ITEMS.SCRIP
        ? data.getInt32(uuid, 0)
        : data.getFloat32(uuid, 0, resourcesOffset);
    return raw < 0 ? 0 : raw;
  };

  const writeAmount = (item: ITEMS, value: number): void => {
    const uuid = RESOURCES[item];
    if (item === ITEMS.CREDITS || item === ITEMS.SCRIP) {
      data.setInt32(uuid, 0, value);
    } else {
      data.setFloat32(uuid, 0, value, resourcesOffset);
    }
    onChange();
  };

  return (
    <div className="w-full space-y-8">
      {Object.entries(CATEGORIES).map(([category, items]) => (
        <div key={category}>
          <h3 className="mb-3 border-b border-amber-600 pb-1 text-sm font-semibold uppercase tracking-wide text-amber-500">
            {category}
          </h3>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <NumberField
                key={item}
                label={EXPANDED_RESOURCE_NAMES[item] ?? item}
                value={Math.round(readAmount(item))}
                max={MAX_RESOURCE}
                onChange={(value) => writeAmount(item, value)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
