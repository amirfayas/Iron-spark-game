const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ironSparkDesktop', {
  isDesktopExe: true,
  getInfo: () => ipcRenderer.invoke('ironspark:get-info'),
  openExternal: (url) => ipcRenderer.invoke('ironspark:open-external', url),
  installExeUpdate: (downloadUrl) => ipcRenderer.invoke('ironspark:install-exe-update', downloadUrl),
  onUpdateProgress: (cb) => {
    const handler = (_event, pct) => cb(pct);
    ipcRenderer.on('ironspark:update-progress', handler);
    return () => ipcRenderer.removeListener('ironspark:update-progress', handler);
  },
});
