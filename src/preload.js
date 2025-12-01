const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    getSources: () => ipcRenderer.invoke('get-sources'),
    showSaveDialog: () => ipcRenderer.invoke('show-save-dialog'),
    saveVideo: (filePath, buffer) => ipcRenderer.invoke('save-video', { filePath, buffer }),
    askMediaAccess: (mediaType) => ipcRenderer.invoke('ask-media-access', mediaType),
    getUsername: () => ipcRenderer.invoke('get-username'),
});
