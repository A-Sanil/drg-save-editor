# DRG Save Editor

A free, native Windows desktop editor for your Deep Rock Galactic save file. No browser, no server, no account — download, run, edit, done. Always back up your save before using any editor; this app makes an automatic `.old` backup next to your save on first write, but keep your own copy too.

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
