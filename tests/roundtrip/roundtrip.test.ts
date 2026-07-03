import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { U8Array } from "../../src/helpers/u8array/uint8array";
import { ITEMS, RESOURCES } from "../../src/constant/resources";
import { DWARFS, PROMO_RANKS, getDwarfUid } from "../../src/constant/dwarfs";
import {
  getAvailableSeasons,
  getDwarfPromotion,
  getOwnedSchematics,
  getSeasonProgress,
  getWeaponEntries,
  setDwarfPromotion,
  setSeasonProgress,
  setWeaponXp,
} from "../../src/helpers/saveParser";

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURE_PATH = join(HERE, "fixtures", "76561199034427099_Player.sav");
// Real save files contain personal progress data and are never committed
// (see .gitignore), so these tests only run where a fixture has been
// supplied locally - CI skips them rather than failing on a missing file.
const HAS_FIXTURE = existsSync(FIXTURE_PATH);
const describeWithFixture = describe.skipIf(!HAS_FIXTURE);

function loadFixture(): U8Array {
  return new U8Array(readFileSync(FIXTURE_PATH));
}

function assertOnlyRangeChanged(
  original: U8Array,
  working: U8Array,
  targetStart: number,
  targetEnd: number,
): void {
  for (let i = 0; i < original.length; i++) {
    if (i >= targetStart && i < targetEnd) continue;
    if (original[i] !== working[i]) {
      throw new Error(`Unexpected byte change outside target range at offset ${i}`);
    }
  }
}

describeWithFixture("byte-level round-trip safety", () => {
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

describeWithFixture("phase 2: season progress", () => {
  it("finds at least one season in the real save", () => {
    const seasons = getAvailableSeasons(loadFixture());
    expect(seasons.length).toBeGreaterThan(0);
  });

  it("round-trips xp/scrip and touches only their 4-byte fields", () => {
    const original = loadFixture();
    const working = new U8Array(original);
    const [season] = getAvailableSeasons(working);

    const before = getSeasonProgress(working, season);
    setSeasonProgress(working, season, { xp: before.xp + 500, scrip: before.scrip + 3 });
    expect(getSeasonProgress(working, season)).toEqual({
      xp: before.xp + 500,
      scrip: before.scrip + 3,
    });

    setSeasonProgress(working, season, before);
    expect(getSeasonProgress(working, season)).toEqual(before);
    expect(Buffer.compare(Buffer.from(working), Buffer.from(original))).toBe(0);
  });
});

describeWithFixture("phase 2: dwarf promotion (Legendary 3+ preservation)", () => {
  it("round-trips a normal promotion change", () => {
    const original = loadFixture();
    const working = new U8Array(original);

    const before = getDwarfPromotion(working, DWARFS.DRILLER);
    const next = before === 5 ? 6 : 5;
    setDwarfPromotion(working, DWARFS.DRILLER, next);
    expect(getDwarfPromotion(working, DWARFS.DRILLER)).toBe(next);

    setDwarfPromotion(working, DWARFS.DRILLER, before);
    expect(getDwarfPromotion(working, DWARFS.DRILLER)).toBe(before);
    expect(Buffer.compare(Buffer.from(working), Buffer.from(original))).toBe(0);
  });

  it("does not clobber real promotion count when set to the max option", () => {
    const working = new U8Array(loadFixture());
    const dwarfUid = getDwarfUid(DWARFS.DRILLER);

    // Simulate a save with more promotions than the dropdown can represent.
    working.setInt32(dwarfUid, 26 + 108, 25);
    expect(getDwarfPromotion(working, DWARFS.DRILLER)).toBe(PROMO_RANKS.length - 1);

    setDwarfPromotion(working, DWARFS.DRILLER, PROMO_RANKS.length - 1);
    // Raw value must remain 25, not be clobbered down to 19.
    expect(working.getInt32(dwarfUid, 26 + 108)).toBe(25);
  });
});

describeWithFixture("phase 2: weapon maintenance", () => {
  it("finds weapon entries and round-trips XP without touching other bytes", () => {
    const original = loadFixture();
    const working = new U8Array(original);
    const entries = getWeaponEntries(working);
    expect(entries.length).toBeGreaterThan(0);

    const entry = entries[0];
    const targetStart = entry.position + 0x6e;
    const targetEnd = targetStart + 4;

    setWeaponXp(working, entry, entry.xp + 1000);
    expect(getWeaponEntries(working)[0].xp).toBe(entry.xp + 1000);

    setWeaponXp(working, entry, entry.xp);
    expect(Buffer.compare(Buffer.from(working), Buffer.from(original))).toBe(0);
    assertOnlyRangeChanged(original, working, targetStart, targetEnd);
  });
});

describeWithFixture("phase 2: owned schematics (read-only)", () => {
  it("parses without throwing and never mutates the buffer", () => {
    const original = loadFixture();
    const working = new U8Array(original);
    const owned = getOwnedSchematics(working);
    expect(Array.isArray(owned)).toBe(true);
    expect(Buffer.compare(Buffer.from(working), Buffer.from(original))).toBe(0);
  });
});
