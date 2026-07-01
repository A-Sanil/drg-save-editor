import { b, stringToBytes } from "./hexToByte/hexToByte";
import { U8Array } from "./u8array/uint8array";
import {
  DWARF_PROMOTION_OFFSET,
  DWARF_TOTAL_LEVELS_OFFSET,
  DWARF_XP_OFFSET,
  DWARFS,
  LEVELS_PER_PROMOTION,
  MAX_DWARF_LEVEL,
  PERK_OFFSET,
  PERK_UID,
  PROMO_RANKS,
  XP_TABLE,
  getDwarfUid,
} from "../constant/dwarfs";
import {
  SEASON_SCRIP_OFFSET,
  SEASON_XP_OFFSET,
  SEASONS,
  type SeasonDefinition,
} from "../constant/seasons";
import {
  MAX_WEAPON_LEVEL,
  WEAPON_ENTRY_HEADER_SIZE,
  WEAPON_ENTRY_MARKER,
  WEAPON_ENTRY_STRIDE,
  WEAPON_ID_MARKER,
  WEAPON_LEVEL_OFFSET,
  WEAPON_XP_OFFSET,
  XP_PER_WEAPON_LEVEL,
} from "../constant/weapons";
import { SCHEMATICS, type SchematicDefinition } from "../constant/overclocks";

// --- Low-level absolute-position helpers -----------------------------------
// U8Array's public API is marker-search + relative-offset. The weapon
// maintenance list and schematic (overclock) list are read by striding
// through repeating structs at absolute byte positions instead, so these
// bypass the marker search and read/write directly against the buffer.

function readInt32At(data: U8Array, pos: number): number {
  return new DataView(data.buffer, data.byteOffset + pos, 4).getInt32(0, true);
}

function writeInt32At(data: U8Array, pos: number, value: number): void {
  new DataView(data.buffer, data.byteOffset + pos, 4).setInt32(0, value, true);
}

function readGuidAt(data: U8Array, pos: number): string {
  return [...data.slice(pos, pos + 16)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

function bytesMatchAt(data: U8Array, pos: number, needle: number[]): boolean {
  if (pos + needle.length > data.length) return false;
  for (let i = 0; i < needle.length; i++) {
    if (data[pos + i] !== needle[i]) return false;
  }
  return true;
}

// --- Dwarf level / XP / promotion / perks -----------------------------------

export function getDwarfLevel(data: U8Array, dwarf: DWARFS): { level: number; xp: number } {
  const rawXp = data.getInt32(getDwarfUid(dwarf), DWARF_XP_OFFSET);
  for (let index = 0; index < XP_TABLE.length; index++) {
    if (rawXp < XP_TABLE[index]) {
      return { level: index, xp: rawXp - XP_TABLE[index - 1] };
    }
  }
  return { level: MAX_DWARF_LEVEL, xp: 0 };
}

export function setDwarfLevel(data: U8Array, dwarf: DWARFS, level: number, xpIntoLevel: number): void {
  const clampedLevel = Math.max(1, Math.min(MAX_DWARF_LEVEL, level));
  const clampedXp = clampedLevel >= MAX_DWARF_LEVEL ? 0 : Math.max(0, xpIntoLevel);
  data.setInt32(getDwarfUid(dwarf), DWARF_XP_OFFSET, XP_TABLE[clampedLevel - 1] + clampedXp);
}

/** Raw promotion count, clamped to PROMO_RANKS' index range for display. */
export function getDwarfPromotion(data: U8Array, dwarf: DWARFS): number {
  const raw = data.getInt32(getDwarfUid(dwarf), DWARF_XP_OFFSET + DWARF_PROMOTION_OFFSET);
  return Math.min(Math.max(raw, 0), PROMO_RANKS.length - 1);
}

/**
 * Sets the dwarf's promotion rank. If the selection is the max dropdown
 * option ("Legendary 3+"), the raw count is left untouched instead of being
 * overwritten with the index (19) - otherwise a player with e.g. 25 real
 * promotions would have that progress silently destroyed by re-selecting
 * the same displayed rank. Also keeps the derived "total levels across
 * promotions" counter in sync, matching what the game itself expects.
 */
export function setDwarfPromotion(data: U8Array, dwarf: DWARFS, promotionIndex: number): void {
  const maxIndex = PROMO_RANKS.length - 1;
  if (promotionIndex >= maxIndex) {
    return;
  }
  const dwarfUid = getDwarfUid(dwarf);
  data.setInt32(dwarfUid, DWARF_XP_OFFSET + DWARF_PROMOTION_OFFSET, promotionIndex);
  data.setInt32(
    dwarfUid,
    DWARF_XP_OFFSET + DWARF_TOTAL_LEVELS_OFFSET,
    promotionIndex * LEVELS_PER_PROMOTION,
  );
}

export function getPerkPoints(data: U8Array): number {
  const points = data.getInt32(PERK_UID, PERK_OFFSET);
  return points > 0 ? points : 0;
}

export function setPerkPoints(data: U8Array, points: number): void {
  data.setInt32(PERK_UID, PERK_OFFSET, Math.max(0, points));
}

// --- Season progress ---------------------------------------------------------

export function getAvailableSeasons(data: U8Array): SeasonDefinition[] {
  return SEASONS.filter((season) => data.indexOfMulti(season.guid) !== -1);
}

export function getSeasonProgress(
  data: U8Array,
  season: SeasonDefinition,
): { xp: number; scrip: number } {
  return {
    xp: data.getInt32(season.guid, SEASON_XP_OFFSET - 16),
    scrip: data.getInt32(season.guid, SEASON_SCRIP_OFFSET - 16),
  };
}

export function setSeasonProgress(
  data: U8Array,
  season: SeasonDefinition,
  value: { xp?: number; scrip?: number },
): void {
  if (value.xp !== undefined) {
    data.setInt32(season.guid, SEASON_XP_OFFSET - 16, Math.max(0, value.xp));
  }
  if (value.scrip !== undefined) {
    data.setInt32(season.guid, SEASON_SCRIP_OFFSET - 16, Math.max(0, value.scrip));
  }
}

// --- Weapon maintenance ------------------------------------------------------

export interface WeaponMaintenanceEntry {
  index: number;
  position: number;
  xp: number;
  level: number;
}

function weaponLevelFromXp(xp: number): number {
  let level = 0;
  let remaining = xp;
  while (level < MAX_WEAPON_LEVEL && remaining >= XP_PER_WEAPON_LEVEL[level + 1]) {
    remaining -= XP_PER_WEAPON_LEVEL[level + 1];
    level++;
  }
  return level;
}

export function getWeaponEntries(data: U8Array): WeaponMaintenanceEntry[] {
  const markerIndex = data.indexOfMulti(stringToBytes(WEAPON_ENTRY_MARKER));
  if (markerIndex === -1) return [];

  const idNeedle = stringToBytes(WEAPON_ID_MARKER);
  const entries: WeaponMaintenanceEntry[] = [];
  let pos = markerIndex + WEAPON_ENTRY_HEADER_SIZE;
  let index = 0;

  while (bytesMatchAt(data, pos, idNeedle)) {
    const xp = readInt32At(data, pos + WEAPON_XP_OFFSET);
    entries.push({ index, position: pos, xp, level: weaponLevelFromXp(xp) });
    pos += WEAPON_ENTRY_STRIDE;
    index++;
  }

  return entries;
}

export function setWeaponXp(data: U8Array, entry: WeaponMaintenanceEntry, xp: number): void {
  writeInt32At(data, entry.position + WEAPON_XP_OFFSET, Math.max(0, xp));
}

// exported for tests / diagnostics only, not used for editing (see comment above)
export function getWeaponRawLevelField(data: U8Array, entry: WeaponMaintenanceEntry): number {
  return readInt32At(data, entry.position + WEAPON_LEVEL_OFFSET);
}

// --- Schematics (overclocks, weapon skins, victory moves, cosmetics) --------
//
// Read-only for now: the owned-schematics section is a variable-length list
// (counted GUID array) rather than a fixed-width field. Toggling ownership
// means inserting/removing 16-byte entries and rewriting several UE4
// property-serialization headers around it - the same operation Source A's
// overclock editor already gets wrong ("broken again" per its own README).
// Getting this right needs careful, well-tested resize logic; shipping a
// naive version risks corrupting real save files, so it's deferred rather
// than rushed. This still fixes the practical problem: Source A shows
// nothing usable for overclocks/cosmetics today, and this shows an accurate
// read of what's forged/unforged.

export interface OwnedSchematic extends SchematicDefinition {
  status: "FORGED" | "UNFORGED";
}

export function getOwnedSchematics(data: U8Array): OwnedSchematic[] {
  const start = data.indexOfMulti(b`ForgedSchematics`);
  if (start === -1) return [];

  let end = data.indexOfMulti(b`SkinFixupCounter`, start);
  if (end === -1) end = data.indexOfMulti(b`bFirstSchematicMessageShown`, start);
  if (end === -1) end = data.length;

  const catalog = new Map(SCHEMATICS.map((schematic) => [schematic.guid, schematic]));
  const owned: OwnedSchematic[] = [];

  const numForged = readInt32At(data, start + 63);
  for (let i = 0; i < numForged; i++) {
    const guid = readGuidAt(data, start + 141 + i * 16);
    const def = catalog.get(guid);
    if (def) owned.push({ ...def, status: "FORGED" });
  }

  const ownedMarkerIndex = data.indexOfMulti(b`Owned`, start);
  if (ownedMarkerIndex !== -1 && ownedMarkerIndex < end) {
    const numPos = ownedMarkerIndex + 62;
    const numUnforged = readInt32At(data, numPos);
    const listStart = numPos + 77;
    for (let i = 0; i < numUnforged; i++) {
      const guid = readGuidAt(data, listStart + i * 16);
      const def = catalog.get(guid);
      if (def) owned.push({ ...def, status: "UNFORGED" });
    }
  }

  return owned;
}
