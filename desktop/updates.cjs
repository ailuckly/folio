// New versions, from the project's releases on GitHub. The Windows app and the AppImage fetch one while you read and put
// it in place once Folio is closed. macOS lets only signed apps do that, and a .deb belongs to the system: there you are
// told, and taken to the download.
'use strict';
const { app, dialog, shell } = require('electron');
const { readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const tr = require('./words.cjs');

const RELEASES = 'https://github.com/ailuckly/folio/releases';
const PORTABLE = !!process.env.PORTABLE_EXECUTABLE_FILE; // (one file without an installer: it is changed by hand)
const BY_ITSELF = (process.platform === 'win32' && !PORTABLE) || !!process.env.APPIMAGE;
const DAY = 24 * 60 * 60 * 1000;

const file = () => path.join(app.getPath('userData'), 'updates.json');
let state = null; // { off: not on its own; told: the version last told of }
function settings(change) {
  if (!state) {
    try {
      state = JSON.parse(readFileSync(file(), 'utf8')) || {};
    } catch {
      state = {};
    }
  }
  if (change) {
    Object.assign(state, change);
    try {
      writeFileSync(file(), JSON.stringify(state));
    } catch (err) {
      console.error('updates', err);
    }
  }
  return state;
}

let updater = null;
let ready = null; // the version that is fetched and waits for Folio to close
let busy = false;
let say = () => {}; // a line in the app's own manner

function start() {
  if (updater) return updater;
  updater = require('electron-updater').autoUpdater;
  updater.logger = null;
  updater.autoDownload = false;
  updater.autoInstallOnAppQuit = BY_ITSELF;
  updater.on('error', (err) => console.error('updates', err.message)); // (offline, most often)
  return updater;
}

/** asked: by the reader, who gets an answer whatever it is. */
async function check(window, asked = false) {
  const box = (options) => {
    const all = { type: 'info', title: 'Folio', ...options };
    return window() ? dialog.showMessageBox(window(), all) : dialog.showMessageBox(all);
  };
  if (!app.isPackaged) return void (asked && box({ message: tr('Only the installed app looks for updates.') }));
  if (ready) return void (asked && box({ message: tr('Folio {0} is ready.', ready), detail: tr('It will be there the next time you open Folio.') }));
  if (busy) return void (asked && box({ message: tr('Folio is already looking for an update.') }));
  busy = true;
  try {
    const found = await start().checkForUpdates();
    if (!found || !found.isUpdateAvailable) return void (asked && (await box({ message: tr('Folio {0} is the newest version.', app.getVersion()) })));
    const { version } = found.updateInfo;
    if (BY_ITSELF) {
      if (asked) say(tr('Fetching Folio {0}…', version));
      await updater.downloadUpdate();
      ready = version;
      say(tr('Folio {0} is ready: it will be there the next time you open Folio', version));
      return;
    }
    if (!asked && settings().told === version) return;
    settings({ told: version });
    const { response } = await box({ message: tr('Folio {0} is available.', version), detail: tr('You have {0}. Your library stays as it is.', app.getVersion()), buttons: [tr('Download'), tr('Later')], defaultId: 0, cancelId: 1 });
    if (response === 0) shell.openExternal(`${RELEASES}/latest`);
  } catch (err) {
    console.error('updates', err.message);
    if (asked) await box({ type: 'warning', message: tr('Folio couldn’t get the update.'), detail: tr('Are you connected to the internet? You can also find the newest version on GitHub.') });
  } finally {
    busy = false;
  }
}

/** Once Folio is up: a look soon after, and one a day while it stays open. window(): the window, or null. */
function watch(window, tell) {
  say = tell;
  const look = () => settings().off || check(window);
  setTimeout(look, 5000);
  setInterval(look, DAY);
}

const menu = (window) => [
  { label: tr('Check for Updates…'), click: () => check(window, true) },
  { label: tr('Update Automatically'), type: 'checkbox', checked: !settings().off, click: (item) => settings({ off: !item.checked }) },
];

module.exports = { watch, menu };
