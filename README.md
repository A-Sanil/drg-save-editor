# DRG Save Editor

A free, native Windows desktop editor for your Deep Rock Galactic save file. No browser, no server, no account — download, run, edit, done. Always back up your save before using any editor; this app makes an automatic `.old` backup next to your save on first write, but keep your own copy too.

[**Download the latest release**](https://github.com/A-Sanil/drg-save-editor/releases/latest)

## Screenshots

Mockups below (not live screenshots) — all values shown are placeholder demo data, not a real save.

<p align="center">
  <img src="assets/screenshots/resources-mockup.svg" width="600" alt="Resources tab: minerals, brewing ingredients, credits, and other misc resources" />
  <img src="assets/screenshots/dwarf-mockup.svg" width="600" alt="Dwarf tab: class selector, level, XP, promotion rank, and shared perk points" />
</p>

Also included: a **Season** tab (XP/scrip per season), a **Weapons** tab (maintenance XP), and a read-only **Overclocks & Cosmetics** tab.

## Roadmap

- **Overclock/cosmetic editing** — currently read-only (see [Safety](#safety) below for why). Needs careful variable-length-list resize logic before it's safe to ship.
- **Custom app icon** — currently the default Tauri icon.
- **macOS/Linux builds** — Tauri supports it; not built or tested yet, Windows-only for now.
- **In-app update check** — notify when a newer release is available.
- Open an issue if there's a field you want editable that isn't yet.

## Credits

This project combines ideas and reverse-engineered save-format knowledge from two earlier open-source editors:

- [MrMarble/drg-editor](https://github.com/MrMarble/drg-editor) (MIT) — the original browser-based editor and UI approach this project's frontend is built on.
- [AnthonyMichaelTDM/DRG-Save-Editor](https://github.com/AnthonyMichaelTDM/DRG-Save-Editor) (GPLv3) — the actively maintained fork whose current-season save-format data (seasons, overclocks, weapon maintenance) this project's data tables are derived from.

Because this project depends on GPLv3-licensed reverse-engineering work, it is licensed under the GNU GPLv3 — see [LICENSE](LICENSE).

## Development

Requires [Node.js](https://nodejs.org) and [Rust](https://www.rust-lang.org/tools/install).

```sh
npm install
npm run tauri dev    # run in dev mode
npm run tauri build   # produce a Windows installer
```

Tests (byte-level round-trip safety checks against a real save file):

```sh
npm run test
```

You'll need to supply your own `.sav` file at `tests/roundtrip/fixtures/` for local testing — real save files are never committed to this repo (see `.gitignore`).

## Safety

This app edits raw save-file bytes directly. It always writes a `<filename>.sav.old` backup before modifying your save. If anything looks wrong after editing, restore from that backup.
