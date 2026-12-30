// What a phone needs besides the website: books opened from other apps, folders, your own libraries, files saved where you
// choose, the back button, the whole screen, and word of new versions. The other half is android/…/FolioPlugin.java.
import { setIcon } from './icons.js';
import { lang } from './lang.js';

const { Folio } = window.Capacitor.Plugins;
const ZH = { 'A new version is out: {0}': '新版 {0} 已发布', Download: '下载', 'Could not open {0}': '无法打开 {0}' };
const tr = (s, ...v) => ((lang === 'zh' && ZH[s]) || s).replace(/\{(\d)\}/g, (_, i) => v[i]);

// The page lies under the bars of the system: how far they reach in (app.css keeps the buttons clear of them).
const setRoom = (room) => {
  for (const [side, px] of Object.entries(room)) document.documentElement.style.setProperty(`--${side}`, `${px}px`);
  dispatchEvent(new Event('resize'));
};
Folio.addListener('room', setRoom);
setRoom(await Folio.room());

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
while (!(window.folio && folio.lastRenderT)) await wait(50);
const { ui } = folio;

// ------------------------------------------------------------------ books from other apps, and folders
/** What Android calls it → the file. */
async function fileOf({ uri, name, path }) {
  const res = await fetch(window.Capacitor.convertFileSrc(uri));
  if (!res.ok) throw new Error(name);
  const file = new File([await res.blob()], name);
  if (path) Object.defineProperty(file, 'webkitRelativePath', { value: path });
  return file;
}
async function filesOf(list) {
  const files = [];
  for (const x of list) {
    try {
      files.push(await fileOf(x));
    } catch (err) {
      console.error('open', err);
      ui.toast(tr('Could not open {0}', x.name), 4000);
    }
  }
  return files;
}
/** One by itself is opened, several go onto the shelf (as in ../desktop/main.cjs). */
async function takeIn(list) {
  const files = await filesOf(list);
  if (files.length > 1) return void folio.addFiles(files);
  if (!files.length) return;
  let res = null;
  await folio.queueImport(1, async () => {
    res = await folio.takeFiles(files, folio.shelf.mode === 'case' ? folio.shelf.row.shelfId : null);
  });
  const meta = res && (res.added[0] || (res.known[0] && res.known[0].meta));
  if (meta) folio.openBookById(meta.id);
}
const handed = async () => {
  const { files } = await Folio.handed();
  if (files.length) await takeIn(files);
};
Folio.addListener('handed', handed);
handed();

// Dragged in from an app beside this one (split screen): onto the shelf, as on a computer.
const drop = document.getElementById('drop');
Folio.addListener('over', ({ on }) => (drop.hidden = !on));
Folio.addListener('dropped', async ({ files }) => {
  drop.hidden = true;
  const all = await filesOf(files);
  if (all.length) folio.addFiles(all);
});

folio.pickFolder = async () => {
  const { files } = await Folio.pickFolder();
  if (!files) return; // (thought better of)
  const all = await filesOf(files);
  folio.addFolder(all, (f) => f.webkitRelativePath);
};

// ------------------------------------------------------------------ libraries of your own
folio.allow = async (url) => (await Folio.allow({ url })).ok;
/** What is at an address, whatever its site allows a web page (ownlib.js) → a Response, as fetch gives it. */
folio.reach = async (url, { auth, signal, step }) => {
  signal?.throwIfAborted();
  const id = crypto.randomUUID();
  const leave = () => Folio.leave({ id });
  const steps = step && (await Folio.addListener('reached', (x) => x.id === id && x.of > 0 && step(Math.min(0.99, x.have / x.of))));
  signal?.addEventListener('abort', leave);
  try {
    signal?.throwIfAborted();
    const stopped = new Promise((_, no) => signal?.addEventListener('abort', () => no(signal.reason), { once: true })); // (at once, whatever the other end does)
    const { status, type, at, file, lost } = await Promise.race([Folio.reach({ id, url, auth }), stopped]);
    if (lost) return new Response('', { status: 502, headers: { 'x-folio-lost': lost } });
    const blob = await (await fetch(window.Capacitor.convertFileSrc(file))).blob();
    return new Response([204, 205, 304].includes(status) ? null : blob, { status, headers: { 'content-type': type || 'application/octet-stream', 'x-folio-at': new URL(at).href } });
  } finally {
    signal?.removeEventListener('abort', leave);
    steps?.remove();
    leave();
  }
};

// ------------------------------------------------------------------ files that are saved
const PIECE = 3 * 512 * 1024; // (thirds, so that the pieces of base64 fit together)
const base64 = (blob) =>
  new Promise((done, no) => {
    const r = new FileReader();
    r.onload = () => done(r.result.slice(r.result.indexOf(',') + 1));
    r.onerror = () => no(r.error);
    r.readAsDataURL(blob);
  });
folio.giveFile = async (file) => {
  const { id } = await Folio.saveAs({ name: file.name, type: file.type || 'application/octet-stream' });
  if (!id) return false;
  try {
    for (let at = 0; at < file.size; at += PIECE) await Folio.write({ id, data: await base64(file.slice(at, at + PIECE)) });
  } catch (err) {
    await Folio.finish({ id, failed: true });
    throw err;
  }
  await Folio.finish({ id });
  return true;
};

// ------------------------------------------------------------------ the whole screen
let full = false;
const button = document.getElementById('full-btn');
const setFull = (on) => {
  full = on;
  Folio.setFull({ on });
  setIcon(button, on ? 'unfull' : 'full', on ? 'Leave full screen' : 'Full screen');
};
button.hidden = false;
ui.toggleFull = () => setFull(!full);
new MutationObserver(() => full && document.body.dataset.mode === 'shelf' && setFull(false)).observe(document.body, { attributeFilter: ['data-mode'] });

// Dark signs in the bars of the system over a light page, and light ones over a dark page, whatever theme the phone has.
const { SystemBars } = window.Capacitor.Plugins;
const meta = document.querySelector('meta[name="theme-color"]');
let style = '';
const paint = () => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(meta.content.slice(i, i + 2), 16));
  const now = 0.3 * r + 0.59 * g + 0.11 * b < 128 ? 'DARK' : 'LIGHT';
  if (now !== style) SystemBars.setStyle({ style: (style = now) });
};
new MutationObserver(paint).observe(meta, { attributeFilter: ['content'] });
paint();

// ------------------------------------------------------------------ the back button
/** True if there was something here to go back from; else the app makes way. */
window.folioBack = () => {
  const note = document.activeElement?.closest?.('#note-pop, #note-in');
  if (!(note || ui.panelMode || ui.popped || folio.peek || folio.reader.isOpen || folio.lexicon.on || folio.bookcase.on)) return false;
  if (full && folio.reader.isOpen && !ui.panelMode && !ui.popped && !folio.lexicon.on) return setFull(false), true;
  (note ? document.activeElement : window).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return true;
};

// ------------------------------------------------------------------ new versions
// Asked once a day, and only told of at the shelf.
const RELEASES = 'https://github.com/ailuckly/folio/releases';
const later = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('-')[0].split('.').map(Number));
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
};
async function look() {
  if (Date.now() - (+localStorage.getItem('folio.looked') || 0) < 24 * 3600e3) return;
  const { version } = await Folio.about();
  const res = await fetch('https://api.github.com/repos/ailuckly/folio/releases/latest', { signal: AbortSignal.timeout(12000) });
  if (!res.ok) return;
  localStorage.setItem('folio.looked', Date.now());
  const { tag_name: tag } = await res.json();
  const newest = String(tag).replace(/^v/, '');
  if (!later(newest, version) || localStorage.getItem('folio.told') === newest || folio.reader.isOpen || ui.taken) return;
  localStorage.setItem('folio.told', newest);
  if (await ui.offer(tr('A new version is out: {0}', newest), tr('Download'), 15000)) window.open(`${RELEASES}/latest`, '_blank');
}
setTimeout(() => look().catch(() => {}), 6000); // (no network, most often)
