import { open, save } from "@tauri-apps/plugin-dialog";
import { copyFile, exists, readFile, writeFile } from "@tauri-apps/plugin-fs";
import { U8Array } from "../helpers/u8array/uint8array";

export interface OpenedSave {
  path: string;
  data: U8Array;
}

const SAVE_FILE_FILTER = { name: "DRG Save", extensions: ["sav"] };

export async function openSaveFile(): Promise<OpenedSave | null> {
  const path = await open({
    multiple: false,
    filters: [SAVE_FILE_FILTER],
  });
  if (!path || Array.isArray(path)) {
    return null;
  }
  const bytes = await readFile(path);
  return { path, data: new U8Array(bytes) };
}

/**
 * Writes `data` to `path`, first backing up whatever is currently on disk to
 * `<path>.old` (only if that backup doesn't already exist) so a bad edit is
 * always recoverable. The backup source is the file on disk, not `data`,
 * since nothing else touches the file between open and write in this app.
 */
export async function backupThenWrite(
  path: string,
  data: U8Array,
): Promise<void> {
  const backupPath = `${path}.old`;
  if (!(await exists(backupPath))) {
    await copyFile(path, backupPath);
  }
  await writeFile(path, data);
}

export async function saveAsCopy(data: U8Array): Promise<string | null> {
  const path = await save({ filters: [SAVE_FILE_FILTER] });
  if (!path) {
    return null;
  }
  await writeFile(path, data);
  return path;
}
