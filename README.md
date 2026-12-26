# Iron Spark

A Flash-style animated bodybuilding game built with HTML5 Canvas, TypeScript, and synthesized Web Audio sound effects.

## Download Standalone PC File (No Install Needed)
Download the latest single-file offline build directly from GitHub Releases:
- **[Download IronSpark-Standalone.html](https://github.com/amirfayas/Iron-spark-game/releases/latest/download/IronSpark-Standalone.html)**
- Or browse all versions on the **[Releases page](https://github.com/amirfayas/Iron-spark-game/releases)**.

Double-click `IronSpark-Standalone.html` on Windows, macOS, or Linux to play offline immediately. Your saved progress stays intact in your browser when updating to newer versions.

## Auto-Updates from GitHub
Every release is tracked via `version.json`. Both the web app and the standalone PC file include a built-in **GitHub Updates** checker that compares against `amirfayas/Iron-spark-game` and offers a one-click download whenever a newer version is published.

### Releasing an Update
1. Update the game code and bump `"version"` (and `"notes"`) in `version.json` and `src/game/version.ts`.
2. Push to `main`.
3. GitHub Actions (`.github/workflows/release.yml`) automatically builds `IronSpark-Standalone.html` and publishes it to **GitHub Releases** as the latest downloadable single file.

## Local Commands
- `npm run dev` — start local dev server
- `npm run build` — build web app
- `npm run build:standalone` — regenerate `public/IronSpark-Standalone.html`
