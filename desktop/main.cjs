const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const { spawn } = require('child_process');

const GITHUB_RELEASES_URL = 'https://github.com/amirfayas/Iron-spark-game/releases/latest';

// Keep save data safely in AppData even when the portable .exe is updated or moved!
app.setName('IronSpark');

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

  const exeDir = path.dirname(currentExe);
  const tempNewExe = path.join(exeDir, `IronSpark-update-${Date.now()}.exe`);
  const batPath = path.join(app.getPath('temp'), `ironspark-updater-${Date.now()}.cmd`);

  try {
    await downloadWithRedirects(targetUrl, tempNewExe, (pct) => {
      event.sender.send('ironspark:update-progress', pct);
    });

    // Safe Windows self-replace script executed right after quitting
    const script = [
      '@echo off',
      'setlocal',
      'timeout /t 2 /nobreak >nul',
      ':retry',
      `move /y "${tempNewExe}" "${currentExe}" >nul 2>&1`,
      'if errorlevel 1 (',
      '  timeout /t 1 /nobreak >nul',
      '  goto retry',
      ')',
      `start "" "${currentExe}"`,
      `del "%~f0"`,
    ].join('\r\n');

    fs.writeFileSync(batPath, script, 'utf8');
    const child = spawn('cmd.exe', ['/c', batPath], {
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
    try {
      if (fs.existsSync(tempNewExe)) fs.unlinkSync(tempNewExe);
    } catch {}
    await shell.openExternal(GITHUB_RELEASES_URL);
    return { ok: false, mode: 'fallback', message: err.message || 'Update failed' };
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
