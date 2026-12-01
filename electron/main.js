/* Almas de Orvalon — versão desktop (Linux/Windows/macOS) via Electron */
const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function prefsPath() { return path.join(app.getPath('userData'), 'window-prefs.json'); }
function readPrefs() {
  try { return JSON.parse(fs.readFileSync(prefsPath(), 'utf8')) || {}; } catch (e) { return {}; }
}
function writePrefs(p) {
  try { fs.writeFileSync(prefsPath(), JSON.stringify(p)); } catch (e) { }
}

let mainWin = null;
function createWindow() {
  const prefs = readPrefs();
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 960, minHeight: 640, backgroundColor: '#100a15', title: 'Almas de Orvalon',
    fullscreen: !!prefs.fullscreen,
    icon: path.join(__dirname, '..', 'resources', 'icons', '512x512.png'), autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, preload: path.join(__dirname, 'preload.js') }
  });
  mainWin = win;
  Menu.setApplicationMenu(null);
  // o jogo é 100% local: bloqueia janelas novas e navegação para fora dos arquivos do app
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  win.on('enter-full-screen', () => win.webContents.send('fs:changed', true));
  win.on('leave-full-screen', () => win.webContents.send('fs:changed', false));
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
}

ipcMain.handle('fs:get', () => !!(mainWin && mainWin.isFullScreen()));
ipcMain.handle('fs:set', (_, on) => { if (mainWin) mainWin.setFullScreen(!!on); return !!(mainWin && mainWin.isFullScreen()); });
ipcMain.handle('fs:startSet', (_, on) => { const p = readPrefs(); p.fullscreen = !!on; writePrefs(p); return p.fullscreen; });

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
