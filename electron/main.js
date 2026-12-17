'use strict';

const { app, BrowserWindow, dialog } = require('electron');
const { spawn } = require('node:child_process');
const path = require('node:path');

let serverProcess;
let appUrl;
let isQuitting = false;

function startServer() {
  return new Promise((resolve, reject) => {
    let startupOutput = '';
    let startupError = '';
    let settled = false;
    const timeout = setTimeout(() => {
      serverProcess.kill();
      fail(new Error(`The local server did not start in time.\n${startupOutput}${startupError}`));
    }, 15000);

    function fail(error) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(error);
    }

    serverProcess = spawn(
      process.execPath,
      [path.join(app.getAppPath(), 'server.js'), '--port', '0', '--no-open'],
      {
        env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      },
    );

    serverProcess.stdout.setEncoding('utf8');
    serverProcess.stdout.on('data', (chunk) => {
      startupOutput = (startupOutput + chunk).slice(-4000);
      const match = startupOutput.match(/Ounda is running at (http:\/\/127\.0\.0\.1:\d+\/)/);
      if (match && !settled) {
        settled = true;
        clearTimeout(timeout);
        resolve(match[1]);
      }
    });
    serverProcess.stderr.setEncoding('utf8');
    serverProcess.stderr.on('data', (chunk) => {
      startupError = (startupError + chunk).slice(-4000);
      console.error(`[Ounda server] ${chunk}`);
    });
    serverProcess.on('error', fail);
    serverProcess.on('exit', (code, signal) => {
      if (!settled) {
        fail(new Error(`The local server exited before becoming ready (code ${code}, signal ${signal}).\n${startupOutput}${startupError}`));
      } else if (!isQuitting) {
        dialog.showErrorBox('Ounda stopped unexpectedly', `The local server exited (code ${code}, signal ${signal}).`);
        app.quit();
      }
    });
  });
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 640,
    title: 'Ounda',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  window.loadURL(appUrl).catch((error) => {
    dialog.showErrorBox('Unable to open Ounda', error.message);
    app.quit();
  });
}

app.whenReady().then(async () => {
  try {
    appUrl = await startServer();
    createWindow();
  } catch (error) {
    dialog.showErrorBox('Unable to start Ounda', error.message);
    app.quit();
  }
});

app.on('activate', () => {
  if (appUrl && BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on('before-quit', () => {
  isQuitting = true;
  if (serverProcess && !serverProcess.killed) serverProcess.kill();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
