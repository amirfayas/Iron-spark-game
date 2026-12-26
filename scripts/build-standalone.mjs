import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';

const root = process.cwd();
const outDir = path.join(root, 'public');
const outFile = path.join(outDir, 'IronSpark-Standalone.html');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
const version = manifest.version || '1.0.0';

fs.mkdirSync(outDir, { recursive: true });

const result = await esbuild.build({
  entryPoints: [path.join(root, 'src/game/standaloneEntry.ts')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  write: false,
});

const bundledJs = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Iron Spark v${version} — Standalone PC Edition</title>
  <style>
    * { box-sizing: border-box; user-select: none; }
    html, body {
      margin: 0; padding: 0; height: 100%; overflow: hidden;
      background: #f4ead2; color: #1b1f2a;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    }
    .is-root { display: flex; flex-direction: column; height: 100vh; width: 100vw; overflow: hidden; }
    .is-topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      height: 54px; padding: 0 14px; background: #fffdf5;
      border-bottom: 3px solid #1b1f2a; flex-shrink: 0;
    }
    .is-brand {
      background: none; border: none; font-size: 24px; font-weight: 900;
      letter-spacing: -0.5px; color: #f24e3e; cursor: pointer;
      text-shadow: 2px 2px 0 #1b1f2a;
    }
    .is-stats { display: flex; align-items: center; gap: 14px; font-size: 13px; font-weight: 800; }
    .is-cash { color: #0e8a7c; font-family: ui-monospace, monospace; font-size: 15px; }
    .is-pump { color: #e5a100; }
    .is-actions, .is-row, .is-tabs, .is-title-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .is-main { position: relative; flex: 1; min-height: 0; overflow: hidden; }
    .is-canvas { display: block; width: 100%; height: 100%; cursor: pointer; touch-action: none; }
    .is-dock {
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      padding: 8px 12px; background: #fffdf5; border-top: 3px solid #1b1f2a; flex-shrink: 0;
    }
    .is-weight { font-family: ui-monospace, monospace; font-weight: 800; font-size: 13px; min-width: 68px; text-align: center; }
    .is-btn {
      padding: 7px 12px; border-radius: 10px; border: 2.5px solid #1b1f2a;
      background: #fffdf5; color: #1b1f2a; font-weight: 800; font-size: 12px;
      cursor: pointer; box-shadow: 2px 2px 0 #1b1f2a;
    }
    .is-btn:hover:not(:disabled) { transform: translate(-1px, -1px); box-shadow: 3px 3px 0 #1b1f2a; }
    .is-btn:active:not(:disabled) { transform: translate(1px, 1px); box-shadow: 1px 1px 0 #1b1f2a; }
    .is-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .is-gold { background: #f7b801; }
    .is-red { background: #f24e3e; color: #fff; }
    .is-teal { background: #16b5a3; color: #fff; }
    .is-blue { background: #dbeafe; }
    .is-dark { background: #1b1f2a; color: #fffdf5; }
    .is-lg { font-size: 20px; padding: 12px 26px; border-radius: 14px; }
    .is-title-wrap {
      position: absolute; inset: 0; display: flex; flex-direction: column;
      align-items: center; justify-content: space-between; padding: 38px 16px;
      pointer-events: none; text-align: center;
    }
    .is-title-wrap > * { pointer-events: auto; }
    .is-title {
      margin: 0; font-size: clamp(56px, 10vw, 96px); font-weight: 900; color: #f7b801;
      -webkit-text-stroke: 3.5px #1b1f2a; text-shadow: 5px 5px 0 #1b1f2a;
      line-height: 0.95;
    }
    .is-sub, .is-hint {
      margin: 8px 0 0; padding: 6px 14px; border-radius: 10px;
      border: 2px solid #1b1f2a; background: #fffdf5; font-weight: 800; font-size: 13px;
      box-shadow: 2px 2px 0 #1b1f2a;
    }
    .is-tier-banner {
      position: absolute; top: 18px; left: 50%; transform: translateX(-50%);
      background: #f7b801; border: 3px solid #1b1f2a; border-radius: 14px;
      padding: 10px 24px; font-weight: 900; font-size: 24px; box-shadow: 4px 4px 0 #1b1f2a;
    }
    .is-banner {
      position: absolute; top: 56px; left: 50%; transform: translateX(-50%);
      background: #fffdf5; border: 3px solid #1b1f2a; border-radius: 16px;
      padding: 18px 28px; text-align: center; box-shadow: 4px 4px 0 #1b1f2a;
    }
    .is-banner h2 { margin: 4px 0; font-size: 32px; }
    .is-kicker { font-size: 12px; font-weight: 800; opacity: 0.65; }
    .is-modal-bg {
      position: fixed; inset: 0; background: rgba(27,31,42,0.58); z-index: 50;
      display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .is-modal {
      width: 100%; max-width: 760px; max-height: 85vh; overflow: auto;
      background: #fffdf5; border: 3px solid #1b1f2a; border-radius: 18px;
      padding: 18px; box-shadow: 5px 5px 0 #1b1f2a;
    }
    .is-modal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
    .is-modal-head h2 { margin: 0; font-size: 24px; }
    .is-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; margin-top: 12px; }
    .is-card { border: 2px solid #1b1f2a; border-radius: 12px; padding: 12px; background: #f9f3e3; display: flex; flex-direction: column; justify-content: space-between; gap: 8px; }
    .is-card h3 { margin: 0; font-size: 16px; }
    .is-card p { margin: 0; font-size: 12px; opacity: 0.78; }
    .is-qrow { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; border: 2px solid rgba(27,31,42,0.18); border-radius: 10px; margin-bottom: 6px; font-size: 13px; font-weight: 700; }
    .is-summary { font-family: ui-monospace, monospace; font-size: 12px; font-weight: 700; background: #f4ead2; padding: 10px; border-radius: 10px; border: 2px solid #1b1f2a; }
    .is-snaps { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; margin-top: 12px; }
    .is-snap { border: 2px solid #1b1f2a; border-radius: 10px; overflow: hidden; text-align: center; font-size: 11px; font-weight: 800; background: #fffdf5; }
    .is-snap img { width: 100%; height: 110px; object-fit: contain; background: #f4ead2; display: block; }
  </style>
</head>
<body>
  <script>${bundledJs}</script>
</body>
</html>
`;

fs.writeFileSync(outFile, html, 'utf8');
const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Built ${outFile} (${kb} KB)`);
