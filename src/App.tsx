import { useState } from "react";
import "./App.css";
import { Resources } from "./views/editor/resources/Resources";
import { Dwarf } from "./views/editor/dwarf/Dwarf";
import { Season } from "./views/editor/season/Season";
import { Weapons } from "./views/editor/dwarf/weapons/Weapons";
import { Schematics } from "./views/editor/schematics/Schematics";
import { backupThenWrite, openSaveFile, saveAsCopy } from "./io/tauriFile";
import type { U8Array } from "./helpers/u8array/uint8array";

type Tab = "resources" | "dwarf" | "season" | "weapons" | "schematics";

const TAB_LABELS: Record<Tab, string> = {
  resources: "Resources",
  dwarf: "Dwarf",
  season: "Season",
  weapons: "Weapons",
  schematics: "Overclocks & Cosmetics",
};

function App() {
  const [path, setPath] = useState<string | null>(null);
  const [data, setData] = useState<U8Array | null>(null);
  const [dirty, setDirty] = useState(false);
  // U8Array mutates in place, so React needs an explicit signal (this counter)
  // to know a re-render is needed even when `dirty` itself doesn't change value.
  const [, setVersion] = useState(0);
  const [tab, setTab] = useState<Tab>("resources");
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const handleOpen = async () => {
    setStatus("");
    try {
      const opened = await openSaveFile();
      if (!opened) return;
      setPath(opened.path);
      setData(opened.data);
      setDirty(false);
      setTab("resources");
      setStatus(`Opened ${opened.path}`);
    } catch (err) {
      setStatus(`Failed to open save: ${String(err)}`);
    }
  };

  const handleSave = async () => {
    if (!data || !path) return;
    setBusy(true);
    setStatus("");
    try {
      await backupThenWrite(path, data);
      setDirty(false);
      setStatus(`Saved. Backup written to ${path}.old`);
    } catch (err) {
      setStatus(`Failed to save: ${String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAs = async () => {
    if (!data) return;
    setBusy(true);
    setStatus("");
    try {
      const savedPath = await saveAsCopy(data);
      if (savedPath) {
        setStatus(`Saved a copy to ${savedPath}`);
      }
    } catch (err) {
      setStatus(`Failed to save copy: ${String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const markDirty = () => {
    setDirty(true);
    setVersion((v) => v + 1);
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="flex items-center justify-between border-b border-neutral-800 px-6 py-4">
        <h1 className="text-lg font-bold tracking-wide text-amber-500">
          DRG Save Editor
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleOpen}
            className="rounded bg-neutral-800 px-4 py-2 text-sm font-medium hover:bg-neutral-700"
          >
            Open Save
          </button>
          <button
            type="button"
            disabled={!data || busy}
            onClick={handleSave}
            className="rounded bg-amber-600 px-4 py-2 text-sm font-medium text-neutral-950 hover:bg-amber-500 disabled:opacity-40"
          >
            {dirty ? "Save*" : "Save"}
          </button>
          <button
            type="button"
            disabled={!data || busy}
            onClick={handleSaveAs}
            className="rounded bg-neutral-800 px-4 py-2 text-sm font-medium hover:bg-neutral-700 disabled:opacity-40"
          >
            Save As...
          </button>
        </div>
      </header>

      {status && (
        <div className="border-b border-neutral-800 bg-neutral-900 px-6 py-2 text-xs text-neutral-400">
          {status}
        </div>
      )}

      <main className="mx-auto max-w-4xl px-6 py-8">
        {!data ? (
          <p className="text-neutral-400">
            Open a DRG save file (.sav) to begin editing. A backup (
            <code>.sav.old</code>) is written automatically the first time you
            save.
          </p>
        ) : (
          <>
            <nav className="mb-6 flex flex-wrap gap-2 border-b border-neutral-800">
              {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`px-4 py-2 text-sm font-medium ${
                    tab === t
                      ? "border-b-2 border-amber-500 text-amber-500"
                      : "text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  {TAB_LABELS[t]}
                </button>
              ))}
            </nav>

            {tab === "resources" && <Resources data={data} onChange={markDirty} />}
            {tab === "dwarf" && <Dwarf data={data} onChange={markDirty} />}
            {tab === "season" && <Season data={data} onChange={markDirty} />}
            {tab === "weapons" && <Weapons data={data} onChange={markDirty} />}
            {tab === "schematics" && <Schematics data={data} />}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
