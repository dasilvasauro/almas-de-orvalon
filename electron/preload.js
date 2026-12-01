const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('orvalonDesktop', {
  isFullscreen: () => ipcRenderer.invoke('fs:get'),
  setFullscreen: (on) => ipcRenderer.invoke('fs:set', !!on),
  setStartFullscreen: (on) => ipcRenderer.invoke('fs:startSet', !!on),
  onFullscreenChange: (cb) => {
    const fn = (_, v) => cb(!!v);
    ipcRenderer.on('fs:changed', fn);
    return () => ipcRenderer.removeListener('fs:changed', fn);
  }
});
