const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('tinsel', {
  on: (c, f) => ipcRenderer.on(c, (_, d) => f(d)),
  send: (c, d) => ipcRenderer.send(c, d)
});
