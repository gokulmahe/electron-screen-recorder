const { app, BrowserWindow, ipcMain, desktopCapturer, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    backgroundColor: '#1e1e1e', // Dark background to avoid white flash
    titleBarStyle: 'hiddenInset', // Modern look on Mac
    icon: path.join(__dirname, '../build/icon.png') // Window icon
  });

  win.loadFile('src/index.html');
  // win.webContents.openDevTools(); // Uncomment for debugging
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers

// Get available screen/window sources
ipcMain.handle('get-sources', async () => {
  const inputSources = await desktopCapturer.getSources({
    types: ['window', 'screen'],
    thumbnailSize: { width: 150, height: 150 } // Fetch thumbnails for UI
  });
  return inputSources;
});

// Show Save Dialog
ipcMain.handle('show-save-dialog', async () => {
  const { filePath } = await dialog.showSaveDialog({
    buttonLabel: 'Save Video',
    defaultPath: `recording-${Date.now()}.webm`,
    filters: [
      { name: 'WebM Video', extensions: ['webm'] }
    ]
  });
  return filePath;
});

// Save Video File
ipcMain.handle('save-video', async (event, { filePath, buffer }) => {
  try {
    fs.writeFileSync(filePath, Buffer.from(buffer));
    return { success: true };
  } catch (error) {
    console.error('Failed to save video:', error);
    return { success: false, error: error.message };
  }
});

// Request Media Access (macOS)
ipcMain.handle('ask-media-access', async (event, mediaType) => {
  if (process.platform !== 'darwin') return true;
  const { systemPreferences } = require('electron');
  const status = systemPreferences.getMediaAccessStatus(mediaType);
  if (status === 'not-determined') {
    return await systemPreferences.askForMediaAccess(mediaType);
  }
  return status === 'granted';
});

// Get System Username
ipcMain.handle('get-username', () => {
  const os = require('os');
  return os.userInfo().username;
});
