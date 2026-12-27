const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const { spawn } = require('child_process');

const GITHUB_RELEASES_URL = 'https://github.com/amirfayas/Iron-spark-game/releases/latest';

// Keep ALL saves, caches, logs, and temp files strictly inside Windows AppData / Temp.
// Never create folders, debug.log, or temp update files on the Desktop or beside IronSpark.exe!
app.setName('IronSpark');
app.commandLine.appendSwitch('disable-logging');
app.commandLine.appendSwitch('log-level', '3');

const USER_DATA_DIR = path.join(app.getPath('appData'), 'IronSpark');
const TEMP_WORK_DIR = path.join(app.getPath('temp'), 'IronSpark-runtime');
const TEMP_UPDATE_DIR = path.join(app.getPath('temp'), 'IronSpark-updater');

function ensureDir(dirPath) {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    return true;
  } catch {
    return false;
  }
}

function configureCleanPaths() {
  ensureDir(USER_DATA_DIR);
  ensureDir(TEMP_WORK_DIR);

  try {
    app.setPath('userData', USER_DATA_DIR);
  } catch {}
  try {
    app.setPath('sessionData', path.join(USER_DATA_DIR, 'session'));
  } catch {}
  try {
    app.setPath('crashDumps', path.join(TEMP_WORK_DIR, 'crashes'));
  } catch {}
  try {
    app.setPath('logs', path.join(TEMP_WORK_DIR, 'logs'));
  } catch {}
  try {
    app.setPath('cache', path.join(TEMP_WORK_DIR, 'cache'));
  } catch {}

  // Ensure neither Electron nor any child process writes files into the Desktop folder
  try {
    process.chdir(USER_DATA_DIR);
  } catch {}
}

function cleanupOldTempUpdates() {
  try {
    if (fs.existsSync(TEMP_UPDATE_DIR)) {
      fs.rmSync(TEMP_UPDATE_DIR, { recursive: true, force: true });
    }
  } catch {}
}

configureCleanPaths();

// Disable hardware-cache noise if needed while keeping smooth rendering
app.commandLine.appendSwitch('disk-cache-dir', path.join(TEMP_WORK_DIR, 'disk-cache'));

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 780,
    minWidth: 960,
    minHeight: 620,
    backgroundColor: '#f4ead2',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.ico'),
    title: 'Iron Spark',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Prevent external links from navigating inside the game window
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  // F11 toggles fullscreen cleanly
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });

  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  return win;
}

function downloadWithRedirects(url, destPath, onProgress, redirectsLeft = 6) {
  return new Promise((resolve, reject) => {
    if (redirectsLeft <= 0) {
      reject(new Error('Too many redirects'));
      return;
    }
    const req = https.get(
      url,
      { headers: { 'User-Agent': 'IronSpark-Updater' } },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          res.resume();
          downloadWithRedirects(res.headers.location, destPath, onProgress, redirectsLeft - 1)
            .then(resolve)
            .catch(reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        const total = parseInt(res.headers['content-length'] || '0', 10);
        let received = 0;
        const file = fs.createWriteStream(destPath);
        res.on('data', (chunk) => {
          received += chunk.length;
          if (total > 0 && onProgress) {
            onProgress(Math.min(100, Math.round((received / total) * 100)));
          }
        });
        res.pipe(file);
        file.on('finish', () => {
          file.close(() => resolve(destPath));
        });
        file.on('error', (err) => {
          fs.unlink(destPath, () => {});
          reject(err);
        });
      }
    );
    req.on('error', (err) => {
      fs.unlink(destPath, () => {});
      reject(err);
    });
  });
}

ipcMain.handle('ironspark:get-info', () => {
  return {
    isDesktopExe: true,
    isPortable: Boolean(process.env.PORTABLE_EXECUTABLE_FILE),
    platform: process.platform,
    version: app.getVersion(),
  };
});

ipcMain.handle('ironspark:open-external', async (_event, url) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    await shell.openExternal(url);
    return true;
  }
  await shell.openExternal(GITHUB_RELEASES_URL);
  return false;
});

ipcMain.handle('ironspark:install-exe-update', async (event, downloadUrl) => {
  const targetUrl =
    typeof downloadUrl === 'string' && downloadUrl.startsWith('https://github.com/amirfayas/Iron-spark-game/')
      ? downloadUrl
      : 'https://github.com/amirfayas/Iron-spark-game/releases/latest/download/IronSpark.exe';

  const currentExe = process.env.PORTABLE_EXECUTABLE_FILE;
  if (process.platform !== 'win32' || !currentExe) {
    // Not running as Windows portable exe — open release link safely in browser
    await shell.openExternal(targetUrl);
    return { ok: true, mode: 'browser' };
  }

  // Stage update inside Windows %TEMP% — NEVER next to IronSpark.exe on the Desktop!
  ensureDir(TEMP_UPDATE_DIR);
  const stamp = Date.now();
  const tempNewExe = path.join(TEMP_UPDATE_DIR, `IronSpark-update-${stamp}.exe`);
  const batPath = path.join(TEMP_UPDATE_DIR, `ironspark-updater-${stamp}.cmd`);

  try {
    await downloadWithRedirects(targetUrl, tempNewExe, (pct) => {
      event.sender.send('ironspark:update-progress', pct);
    });

    // Safe Windows self-replace script executed from %TEMP% right after quitting.
    // Supports cross-drive copy fallback and cleans up all temporary files afterwards.
    const script = [
      '@echo off',
      'setlocal',
      'set "SRC=' + tempNewExe + '"',
      'set "DST=' + currentExe + '"',
      'set "TMPDIR=' + TEMP_UPDATE_DIR + '"',
      'timeout /t 2 /nobreak >nul',
      'set /a TRIES=0',
      ':retry',
      'set /a TRIES+=1',
      'move /y "%SRC%" "%DST%" >nul 2>&1',
      'if not errorlevel 1 goto launch',
      'copy /y "%SRC%" "%DST%" >nul 2>&1',
      'if not errorlevel 1 (',
      '  del /f /q "%SRC%" >nul 2>&1',
      '  goto launch',
      ')',
      'if %TRIES% GEQ 20 goto cleanup',
      'timeout /t 1 /nobreak >nul',
      'goto retry',
      ':launch',
      'start "" "%DST%"',
      ':cleanup',
      'timeout /t 1 /nobreak >nul',
      '(goto) 2>nul & del /f /q "%~f0" >nul 2>&1 & rd /s /q "%TMPDIR%" >nul 2>&1',
    ].join('\r\n');

    fs.writeFileSync(batPath, script, 'utf8');
    const child = spawn('cmd.exe', ['/c', batPath], {
      cwd: TEMP_UPDATE_DIR,
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();

    setTimeout(() => {
      app.quit();
    }, 350);

    return { ok: true, mode: 'restarting' };
  } catch (err) {
    cleanupOldTempUpdates();
    await shell.openExternal(GITHUB_RELEASES_URL);
    return { ok: false, mode: 'fallback', message: err.message || 'Update failed' };
  }
});

app.whenReady().then(() => {
  cleanupOldTempUpdates();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
