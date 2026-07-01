// Weapon maintenance entries are a fixed-size repeating struct in the save,
// found by searching for "WeaponMaintenanceEntry" and then striding through
// consecutive "WeaponID"-headed blocks. Neither this project nor the source
// it's derived from can identify which physical weapon each entry is by
// GUID - they're addressed positionally (Weapon 1, Weapon 2, ...).
export const WEAPON_ENTRY_MARKER = "WeaponMaintenanceEntry";
export const WEAPON_ENTRY_HEADER_SIZE = 0x2c;
export const WEAPON_ENTRY_STRIDE = 0xd9;
export const WEAPON_ID_MARKER = "WeaponID";

export const WEAPON_XP_OFFSET = 0x6e;
export const WEAPON_LEVEL_OFFSET = 0x95;
export const WEAPON_LEVEL_UP_OFFSET = 0xca;

// XP required to advance from rank N to N+1 (1-indexed); level is derived
// from cumulative XP against this table, matching in-game maintenance ranks.
export const XP_PER_WEAPON_LEVEL: Record<number, number> = {
  1: 25_000,
  2: 30_000,
  3: 40_000,
  4: 50_000,
  5: 50_000,
  6: 60_000,
  7: 70_000,
  8: 80_000,
  9: 90_000,
};

export const MAX_WEAPON_LEVEL = 9;
