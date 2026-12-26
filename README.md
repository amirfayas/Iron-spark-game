# Iron Spark

A Flash-style animated bodybuilding game built with HTML5 Canvas, TypeScript, and synthesized Web Audio sound effects.

## Download for Windows (Single Portable `.exe` — No Install Needed)
- **[Download IronSpark.exe](https://github.com/amirfayas/Iron-spark-game/releases/latest/download/IronSpark.exe)**
- Or browse all versions on the **[GitHub Releases page](https://github.com/amirfayas/Iron-spark-game/releases)**.

Double-click `IronSpark.exe` on Windows 10/11 to launch instantly with zero setup. Press **F11** for fullscreen. Your saved progress is stored safely in Windows AppData so updating never wipes your muscles, cash, gear, or trophies.

## Automatic Updates from GitHub
- `IronSpark.exe` checks `version.json` in `amirfayas/Iron-spark-game` automatically.
- Whenever a newer version is published to GitHub Releases, click **Update EXE & Restart** inside the game to download the new `IronSpark.exe`, replace itself, and relaunch automatically.

### Publishing a New Update
1. Make your changes and bump `"version"` (and `"notes"`) in `version.json` and `src/game/version.ts`.
2. Push to `main`.
3. GitHub Actions (`.github/workflows/release.yml`) automatically builds a fresh **portable `IronSpark.exe`** on a Windows runner and publishes it to **GitHub Releases**.

## Local Commands
- `npm run dev` — start local web dev server
- `npm run build` — build web app
- `npm run build:standalone` — bundle single-file HTML into `public/IronSpark-Standalone.html`
- `node scripts/make-icon.mjs` — regenerate `desktop/icon.png` and `desktop/icon.ico`
