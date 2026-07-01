import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { U8Array } from "../../src/helpers/u8array/uint8array";
import { ITEMS, RESOURCES } from "../../src/constant/resources";

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURE_PATH = join(HERE, "fixtures", "76561199034427099_Player.sav");

function loadFixture(): U8Array {
  if (!existsSync(FIXTURE_PATH)) {
    throw new Error(
      `Missing test fixture at ${FIXTURE_PATH}. Copy a real DRG .sav file there ` +
        "to run these tests locally (never commit it - see .gitignore).",
    );
  }
  return new U8Array(readFileSync(FIXTURE_PATH));
}

describe("byte-level round-trip safety", () => {
  it("case 1: read -> write unchanged -> byte-identical", () => {
    const original = loadFixture();
    const copy = new U8Array(original);
    expect(copy).toEqual(original);
    expect(Buffer.compare(Buffer.from(copy), Buffer.from(original))).toBe(0);
  });

  it("case 3: read -> change credits -> change back -> byte-identical", () => {
    const original = loadFixture();
    const working = new U8Array(original);

    const before = working.getInt32(RESOURCES[ITEMS.CREDITS]);
    expect(before).not.toBe(-1);

    working.setInt32(RESOURCES[ITEMS.CREDITS], 0, before + 12_345);
    expect(working.getInt32(RESOURCES[ITEMS.CREDITS])).toBe(before + 12_345);
    expect(
      Buffer.compare(Buffer.from(working), Buffer.from(original)),
    ).not.toBe(0);

    working.setInt32(RESOURCES[ITEMS.CREDITS], 0, before);
    expect(working.getInt32(RESOURCES[ITEMS.CREDITS])).toBe(before);
    expect(Buffer.compare(Buffer.from(working), Buffer.from(original))).toBe(
      0,
    );
  });

  it("case 2: setInt32 only touches its target 4-byte range", () => {
    const original = loadFixture();
    const working = new U8Array(original);

    const before = working.getInt32(RESOURCES[ITEMS.CREDITS]);
    const markerIndex = working.indexOfMulti(RESOURCES[ITEMS.CREDITS]);
    const targetStart =
      markerIndex + RESOURCES[ITEMS.CREDITS].length;
    const targetEnd = targetStart + 4;

    working.setInt32(RESOURCES[ITEMS.CREDITS], 0, before + 1);

    for (let i = 0; i < original.length; i++) {
      if (i >= targetStart && i < targetEnd) continue;
      if (original[i] !== working[i]) {
        throw new Error(`Unexpected byte change outside target range at offset ${i}`);
      }
    }
  });
});
