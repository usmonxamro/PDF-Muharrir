const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktopAPI', {
  openPdf: () => ipcRenderer.invoke('open-pdf'),
  readFile: p => ipcRenderer.invoke('read-file', p),
  saveFile: (name, bytes, path) => ipcRenderer.invoke('save-file', name, bytes, path),
  officeToPdf: opts => ipcRenderer.invoke('office-to-pdf', opts),
  print: pages => ipcRenderer.invoke('print-pages', pages),
  setTitle: t => ipcRenderer.send('set-title', t),
  onOpenPath: cb => ipcRenderer.on('open-path', (_e, p) => cb(p)),
  platform: process.platform
});
