export interface SeasonDefinition {
  id: number;
  label: string;
  guid: string;
}

// Each season only changes this one marker GUID in the save; the offsets
// below it (XP, Tokens/scrip) have stayed stable across seasons 1-6.
export const SEASONS: SeasonDefinition[] = [
  { id: 1, label: "Season 1", guid: "A47D407EC0E4364892CE2E03DE7DF0B3" },
  { id: 2, label: "Season 2", guid: "B860B55F1D1BB54D8EE2E41FDA9F5838" },
  { id: 3, label: "Season 3", guid: "D8810F6C76D374419AE6A18EF5B3BA26" },
  { id: 4, label: "Season 4", guid: "0A3AE2198CA5B649B56E4E11D6762AC6" },
  { id: 5, label: "Season 5", guid: "82F3091744BBDE4DB1A0C6766C0716EF" },
  { id: 6, label: "Season 6", guid: "E1BF9763D4582E4FB4F6DE7F40554632" },
];

export const SEASON_XP_OFFSET = 169;
export const SEASON_SCRIP_OFFSET = 209;
