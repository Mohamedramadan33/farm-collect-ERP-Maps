const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('electronUpdater', {
  onUpdateAvailable: (callback) => subscribe('update-available', callback),
  onUpdateDownloaded: (callback) => subscribe('update-downloaded', callback),
  onUpdateError: (callback) => subscribe('update-error', callback),
  restartApp: () => ipcRenderer.invoke('restart-app'),
});

contextBridge.exposeInMainWorld('electronCredentials', {
  save: (usr, pwd) => ipcRenderer.invoke('credentials:save', { usr, pwd }),
  load: () => ipcRenderer.invoke('credentials:load'),
  clear: () => ipcRenderer.invoke('credentials:clear'),
});
