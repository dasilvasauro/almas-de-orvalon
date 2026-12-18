const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('orvalonDesktop', {
  isFullscreen: () => ipcRenderer.invoke('fs:get'),
  setFullscreen: (on) => ipcRenderer.invoke('fs:set', !!on),
  setStartFullscreen: (on) => ipcRenderer.invoke('fs:startSet', !!on),
  onFullscreenChange: (cb) => {
    const fn = (_, v) => cb(!!v);
    ipcRenderer.on('fs:changed', fn);
    return () => ipcRenderer.removeListener('fs:changed', fn);
  },
  getEnv: () => ipcRenderer.invoke('upd:env'),
  downloadAndInstall: (opts) => ipcRenderer.invoke('upd:install', opts),
  onUpdateProgress: (cb) => {
    const fn = (_, d) => cb(d);
    ipcRenderer.on('upd:progress', fn);
    return () => ipcRenderer.removeListener('upd:progress', fn);
  },
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  quit: () => ipcRenderer.invoke('app:quit')
});
