// Libraries of your own, in the catalogue beside the free ones:
//
//   opds     what Calibre, Calibre-Web, Kavita, Komga and others offer to reading apps (OPDS 1: feeds of books and of feeds)
//   github   a repository there, or a folder of one: every book in it
//   folder   a folder on a web server that shows what is in it
//
// A web page may only read from sites that allow it (CORS), and from an https page only what is https, too. The apps fetch by
// themselves: the desktop's own files answer for it (desktop/main.cjs), on Android a plugin does (folio.reach, mobile/phone.js).

const KEPT = 'folio.libraries';
const KEYS = 'folio.libkeys'; // names and passwords, by themselves: a backup leaves them out (backup.js)
const BOOK = /\.(pdf|epub|txt|md)$/i;
const NO_BOOK = /^(?:readme|licen[cs]e|copying|copyright|changelog|contributing|contributors|authors|notice|security|code_of_conduct|requirements|todo|robots|sitemap)\b/i;
const OLD = 10 * 60e3; // so long a list that was fetched as a whole is good
const PATIENCE = 20e3;

const read = (key, none) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || none;
  } catch {
    return none;
  }
};
const failed = (why) => Object.assign(new Error(why), { why });
const enc = encodeURIComponent;
const path = (p) => p.split('/').map(enc).join('/');

// ------------------------------------------------------------------ which there are
/** [{ key, name, url, kind, … }], in the order they were added */
export const ownLibraries = () => read(KEPT, []).map((l) => ({ ...l, key: `own:${l.id}`, own: true, live: true }));
const userOf = (id) => (read(KEYS, {})[id] || [''])[0];
export const signedAs = userOf;

function keep(lib, sign) {
  const all = read(KEPT, []);
  const i = all.findIndex((l) => l.id === lib.id);
  if (i < 0) all.push(lib);
  else all[i] = lib;
  localStorage.setItem(KEPT, JSON.stringify(all));
  const keys = read(KEYS, {});
  delete keys[lib.id];
  if (sign && sign[0]) keys[lib.id] = sign;
  localStorage.setItem(KEYS, JSON.stringify(keys));
  wholes.delete(lib.id);
  finders.delete(lib.id);
}
/** It is gone from the catalogue. Books that came from it stay. */
export function dropLibrary(id) {
  localStorage.setItem(KEPT, JSON.stringify(read(KEPT, []).filter((l) => l.id !== id)));
  const keys = read(KEYS, {});
  delete keys[id];
  localStorage.setItem(KEYS, JSON.stringify(keys));
}

// ------------------------------------------------------------------ fetching
const DESKTOP = location.protocol === 'app:';
/** Can this Folio read from any address, whatever the site there allows? */
export const reachesAll = () => DESKTOP || !!globalThis.folio?.reach;

async function reach(url, { auth, signal, step }) {
  if (globalThis.folio?.reach) return folio.reach(url, { auth, signal, step });
  const headers = DESKTOP ? { 'x-folio-to': url, ...(auth && { 'x-folio-auth': auth }) } : auth ? { authorization: auth } : {};
  return fetch(DESKTOP ? '/.reach' : url, { signal, headers, credentials: 'omit', referrerPolicy: 'no-referrer' });
}

/** What is at an address of this library's. Its name and password go nowhere but to its own site. → Response, .at: where that was in the end */
async function get(lib, url, { signal, step } = {}) {
  const [user, pass] = lib.sign || read(KEYS, {})[lib.id] || [];
  const auth = user && new URL(url).origin === new URL(lib.url).origin ? `Basic ${btoa(String.fromCharCode(...new TextEncoder().encode(`${user}:${pass}`)))}` : '';
  let r;
  try {
    r = await reach(url, { auth, signal, step });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw failed(reachesAll() || lib.kind === 'github' || navigator.onLine === false ? 'lost' : 'barred');
  }
  if (r.headers.has('x-folio-lost')) throw failed(r.headers.get('x-folio-lost') === 'home' ? 'home' : 'lost');
  if (!r.ok) {
    const no = r.status === 401 || r.status === 403 || r.status === 429;
    throw Object.assign(failed(no ? (lib.kind === 'github' ? 'busy' : 'sign') : r.status >= 500 ? 'lost' : 'status'), { status: r.status });
  }
  r.at = r.headers.get('x-folio-at') || r.url || url;
  return r;
}

/** `go(signal)`, but no longer than PATIENCE: a computer at home may be off. */
async function soon(signal, go) {
  const stop = new AbortController();
  const end = () => stop.abort();
  signal?.addEventListener('abort', end);
  if (signal?.aborted) end();
  let late = false;
  const t = setTimeout(() => ((late = true), end()), PATIENCE);
  try {
    return await go(stop.signal);
  } catch (e) {
    throw late && e.name === 'AbortError' ? failed('lost') : e;
  } finally {
    clearTimeout(t);
    signal?.removeEventListener('abort', end);
  }
}

/** An answer, piece by piece: → Blob. step(share of it that is here) */
export async function drain(r, { step = () => {}, size = 0, type = '' } = {}) {
  const total = size || (r.headers.get('content-encoding') ? 0 : +r.headers.get('content-length')) || 0;
  if (!r.body || !r.body.getReader) return new Blob([await r.arrayBuffer()], { type });
  const from = r.body.getReader();
  const parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await from.read();
    if (done) break;
    parts.push(value);
    n += value.length;
    step(total ? Math.min(0.99, n / total) : 1 - 1 / (1 + n / 4e5));
  }
  return new Blob(parts, { type });
}

// ------------------------------------------------------------------ rows
/** A short name for a long one (FNV-1a, twice): where a book came from is kept with it, and an address may have a key in it. */
function short(s) {
  let a = 0x811c9dc5;
  let b = 0x1000193;
  for (const c of new TextEncoder().encode(s)) {
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x5bd1e995);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
const size = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : n ? `${Math.ceil(n / 1e3)} KB` : '');
const book = (lib, { id, title, author = '', lang = '', href, ext, bytes = 0, sure = false, year = '' }) => ({
  lib: lib.key, title, author, lang, year, href, ext, bytes, sure, key: short(id || href), volume: [ext.slice(1).toUpperCase(), size(bytes)].filter(Boolean).join(' '),
});
const place = (lib, title, at, more = '') => ({ lib: lib.key, title, at, more, key: short(at) });
/** “The_Book.epub” → its row: the name is all there is to go by. */
const named = (lib, name, href, bytes) => book(lib, { href, bytes, ext: name.match(BOOK)[0].toLowerCase(), title: name.replace(BOOK, '').replace(/_+/g, ' ').trim() || name });
const isBook = (name) => BOOK.test(name) && !NO_BOOK.test(name);
const byName = (a, b) => a.title.localeCompare(b.title, undefined, { numeric: true });
const flat = (s) => s.normalize('NFKD').replace(/\p{Mn}/gu, '').toLowerCase();
const matching = (words) => {
  const all = flat(words).split(/\s+/).filter(Boolean);
  return (s) => ((s = flat(s)), all.every((w) => s.includes(w)));
};

// ------------------------------------------------------------------ OPDS
const kids = (el, name) => [...el.children].filter((x) => x.localName === name);
const said = (el, name) => (kids(el, name)[0]?.textContent || '').replace(/\s+/g, ' ').trim();
const linksOf = (el, base) =>
  kids(el, 'link').flatMap((l) => {
    const href = l.getAttribute('href');
    return href ? [{ rel: l.getAttribute('rel') || '', type: (l.getAttribute('type') || '').toLowerCase(), raw: href, base, bytes: +l.getAttribute('length') || 0 }] : [];
  });
const to = (l) => new URL(l.raw, l.base).href;
const FEED = /atom\+xml/;
// (the first is taken if there are several)
const FORMS = [['.epub', /(?:^|\/)epub\+zip/], ['.pdf', /\/pdf\b/], ['.md', /\/(?:x-)?markdown\b/], ['.txt', /^text\/plain\b/]];
const formOf = (l) => FORMS.findIndex(([ext, re]) => re.test(l.type) || (!/^(?:application|text)\/(?!octet-stream)/.test(l.type) && l.raw.split(/[?#]/)[0].toLowerCase().endsWith(ext)));

/** A feed: → { title, rows, next, search } */
function readFeed(lib, root, base) {
  const rows = (root.localName === 'entry' ? [root] : kids(root, 'entry')).flatMap((e) => {
    const links = linksOf(e, base);
    const title = said(e, 'title') || '–';
    // (a copy to keep: not one to buy, to borrow, or a sample)
    const copies = links.filter((l) => /opds-spec\.org\/acquisition(?:\/open-access)?$/.test(l.rel));
    const best = copies.map((l) => [formOf(l), l]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0])[0];
    if (best) {
      const who = kids(e, 'author').map((a) => said(a, 'name')).filter(Boolean).join(', ');
      return [book(lib, { id: said(e, 'id'), title, author: who, lang: said(e, 'language').split('-')[0], year: (said(e, 'issued') || said(e, 'date')).slice(0, 4), href: to(best[1]), ext: FORMS[best[0]][0], bytes: best[1].bytes, sure: true })];
    }
    const into = !copies.length && links.find((l) => FEED.test(l.type) && l.rel !== 'self');
    const about = said(e, 'content') || said(e, 'summary');
    return into ? [place(lib, title, to(into), about.length < 60 && about !== title ? about : '')] : [];
  });
  const links = linksOf(root, base);
  const next = links.find((l) => l.rel === 'next');
  return { title: said(root, 'title'), rows, next: next ? to(next) : null, search: links.find((l) => l.rel === 'search') };
}
const xml = (text) => {
  const root = new DOMParser().parseFromString(text.trimStart(), 'application/xml').documentElement;
  return root && !root.querySelector('parsererror') && root.localName !== 'parsererror' ? root : null;
};
async function feedAt(lib, url, signal) {
  const r = await get(lib, url, { signal });
  const root = xml(await r.text());
  if (!root || !/^(?:feed|entry)$/.test(root.localName)) throw failed('strange');
  return readFeed(lib, root, r.at);
}

const finders = new Map(); // library → what its address for a search looks like, or null if it has none
async function finder(lib, signal) {
  if (!finders.has(lib.id)) {
    const { search } = await feedAt(lib, lib.url, signal);
    let found = null;
    if (search && search.raw.includes('{searchTerms')) found = [search.raw, search.base];
    else if (search && /opensearch/.test(search.type)) {
      const r = await get(lib, to(search), { signal });
      const urls = [...(xml(await r.text())?.querySelectorAll('*') || [])].filter((x) => x.localName === 'Url' && FEED.test(x.getAttribute('type') || '') && x.getAttribute('template'));
      const best = urls.find((x) => /acquisition/.test(x.getAttribute('type'))) || urls[0];
      if (best) found = [best.getAttribute('template'), r.at];
    }
    finders.set(lib.id, found);
  }
  return finders.get(lib.id);
}

// ------------------------------------------------------------------ GitHub, and folders on the web
/** What a page that shows a folder leads to: → { rows } of books and folders, or null if it is no such page. */
function readListing(lib, doc, base) {
  const here = new URL('.', base);
  const rows = new Map();
  for (const a of doc.querySelectorAll('a[href]')) {
    let u;
    try {
      u = new URL(a.getAttribute('href'), base);
    } catch {
      continue;
    }
    if (u.origin !== here.origin || !u.pathname.startsWith(here.pathname) || u.pathname === here.pathname) continue;
    u.hash = u.search = '';
    let name;
    try {
      name = decodeURIComponent(u.pathname.slice(here.pathname.length));
    } catch {
      continue;
    }
    if (/^[^/]+\/$/.test(name) && !name.startsWith('.')) rows.set(u.href, place(lib, name.slice(0, -1), u.href));
    else if (!name.includes('/') && isBook(name)) rows.set(u.href, named(lib, name, u.href));
  }
  const all = [...rows.values()];
  if (!all.some((x) => !x.at) && !/^\s*(?:index of|directory listing|.*的索引)/i.test(doc.title || doc.querySelector('h1')?.textContent || '')) return null;
  return { rows: [...all.filter((x) => x.at).sort(byName), ...all.filter((x) => !x.at).sort(byName)] };
}
const html = (text) => new DOMParser().parseFromString(text, 'text/html');
async function listingAt(lib, url, signal) {
  const r = await get(lib, url, { signal });
  return readListing(lib, html(await r.text()), r.at) || { rows: [] };
}

const wholes = new Map(); // library → { when, files: [{ path, bytes, row }] }: everything in it
async function whole(lib, signal) {
  const has = wholes.get(lib.id);
  if (has && Date.now() - has.when < OLD) return has.files;
  const files = lib.kind === 'github' ? await tree(lib, signal) : await crawl(lib, signal);
  wholes.set(lib.id, { when: Date.now(), files });
  return files;
}
async function tree(lib, signal) {
  const at = `${lib.repo}@${lib.branch}`;
  const ask = async (url) => (await get(lib, url, { signal })).json();
  let all;
  try {
    all = (await ask(`https://api.github.com/repos/${lib.repo}/git/trees/${enc(lib.branch)}?recursive=1`)).tree.filter((f) => f.type === 'blob').map((f) => ({ path: f.path, bytes: f.size }));
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    // (GitHub answers so many questions an hour; its mirror tells the same)
    all = (await ask(`https://data.jsdelivr.com/v1/packages/gh/${lib.repo}@${enc(lib.branch)}?structure=flat`)).files.map((f) => ({ path: f.name.slice(1), bytes: f.size }));
  }
  const top = lib.path ? `${lib.path}/` : '';
  return all
    .filter((f) => f.path.startsWith(top) && isBook(f.path.split('/').pop()))
    .map((f) => ({ path: f.path.slice(top.length), row: named(lib, f.path.split('/').pop(), `${at}/${f.path}`, f.bytes) }));
}
/** A folder with all that is in it, for a search: so far as that can be seen in a while. */
async function crawl(lib, signal) {
  const files = [];
  const todo = [[lib.url, '']];
  const end = Date.now() + PATIENCE / 2;
  for (let looked = 0; todo.length && looked < 80 && Date.now() < end; looked += 4) {
    const now = todo.splice(0, 4);
    const got = await Promise.all(
      now.map(([url, way]) =>
        listingAt(lib, url, signal).catch((e) => {
          if (e.name === 'AbortError' || !way) throw e;
          return { rows: [] };
        }),
      ),
    );
    got.forEach(({ rows }, i) => {
      for (const x of rows) x.at ? todo.push([x.at, `${now[i][1]}${x.title}/`]) : files.push({ path: now[i][1] + x.title, row: x });
    });
  }
  return files;
}

// ------------------------------------------------------------------ looking and searching
/** What is at a place in a library (null: where it begins; or the `next` of the last answer) → { rows, next }. A row with `at` is a place itself. */
export const look = (lib, at, signal) =>
  soon(signal, async (sig) => {
    if (lib.kind === 'opds') return feedAt(lib, at || lib.url, sig);
    if (lib.kind === 'folder') return listingAt(lib, at || lib.url, sig);
    const way = at || '';
    const inside = (await whole(lib, sig)).filter((f) => f.path.startsWith(way));
    const folders = new Map();
    const rows = [];
    for (const { path: p, row } of inside) {
      const [first, ...rest] = p.slice(way.length).split('/');
      if (!rest.length) rows.push(row);
      else folders.set(first, (folders.get(first) || 0) + 1);
    }
    return { rows: [...[...folders].map(([name, n]) => place(lib, name, `${way}${name}/`, String(n))).sort(byName), ...rows.sort(byName)], next: null };
  });

/** What in it has these words → { total, rows, next } */
export const searchOwn = (lib, { words, at = null, signal }) =>
  soon(signal, async (sig) => {
    if (at) return feedAt(lib, at, sig);
    const fits = matching(words);
    if (lib.kind === 'opds') {
      const by = await finder(lib, sig);
      const r = await feedAt(lib, by ? new URL(by[0].replace(/\{searchTerms\??\}/g, enc(words)).replace(/\{[^}]*\}/g, ''), by[1]).href : lib.url, sig);
      if (!by) Object.assign(r, { rows: r.rows.filter((x) => fits(`${x.title} ${x.author || ''}`)), next: null });
      return { ...r, total: r.rows.length + (r.next ? 1 : 0) };
    }
    const rows = (await whole(lib, sig)).filter((f) => fits(f.path)).map((f) => f.row);
    return { total: rows.length, rows: rows.sort(byName), next: null };
  });

/** A row's book → Blob */
export async function fetchOwn(row, { step = () => {}, signal } = {}) {
  const lib = ownLibraries().find((l) => l.key === row.lib);
  if (!lib) throw Object.assign(new Error('404'), { status: 404 });
  const type = { '.pdf': 'application/pdf', '.epub': 'application/epub+zip' }[row.ext] || 'text/plain';
  let urls = [row.href];
  if (lib.kind === 'github') {
    const [repo, rest] = [lib.repo, row.href.slice(lib.repo.length + 1 + lib.branch.length + 1)];
    urls = [`https://raw.githubusercontent.com/${repo}/${enc(lib.branch)}/${path(rest)}`, `https://cdn.jsdelivr.net/gh/${repo}@${enc(lib.branch)}/${path(rest)}`];
  }
  let last;
  for (const u of urls) {
    try {
      return await drain(await get(lib, u, { signal, step }), { step, size: row.bytes, type });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      last = e;
    }
  }
  throw last;
}

// ------------------------------------------------------------------ adding one
// (a computer at home: it hardly ever has a certificate)
const HOME = /^(?:localhost|127\.\d|10\.\d|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|[^.]+$|.*\.(?:local|lan|home|internal)$)/i;

/** What was typed → a URL without a name and password, and those. */
function tidy(address) {
  let s = address.trim();
  if (!/^[a-z][\w+.-]*:\/\//i.test(s)) s = `${HOME.test(s.split(/[/:?#]/)[0]) ? 'http' : 'https'}://${s}`;
  let u;
  try {
    u = new URL(s);
  } catch {
    throw failed('strange');
  }
  if (!/^https?:$/.test(u.protocol)) throw failed('strange');
  const sign = u.username ? [decodeURIComponent(u.username), decodeURIComponent(u.password)] : null;
  u.username = u.password = u.hash = '';
  return [u, sign];
}

/** Find out what is there, and keep it. `was`: the library it takes the place of. → the library. Throws { why }: sign, barred, plain, home, lost, busy, status, strange, none */
export async function joinLibrary({ address, name = '', user = '', pass = '', was = null }, signal) {
  const [u, inside] = tidy(address);
  if (globalThis.folio?.allow && !(await folio.allow(u.href))) throw failed('home'); // (you are asked, and may take your time)
  return soon(signal, async (sig) => {
    if (u.protocol === 'http:' && location.protocol === 'https:' && !reachesAll() && !/^(?:localhost|127\.)/.test(u.hostname)) throw failed('plain');
    let sign = inside || (user ? [user, pass] : null);
    // (the password isn't shown again: left empty, it is still the old one, but for the same site only)
    if (was && sign && !sign[1] && sign[0] === userOf(was.id) && new URL(was.url).origin === u.origin) sign = read(KEYS, {})[was.id];
    const lib = { id: was ? was.id : short(`${u.href} ${Date.now()}`), url: u.href, sign, key: '' };
    lib.key = `own:${lib.id}`;
    const git = u.hostname.replace(/^www\./, '') === 'github.com' && /^\/([^/]+)\/([^/]+?)(?:\.git)?(?:\/tree\/([^/]+)(?:\/(.*?))?)?\/?$/.exec(u.pathname);
    let title;
    if (git) {
      lib.sign = sign = null; // (GitHub is only asked for what everybody may see)
      lib.kind = 'github';
      lib.repo = `${git[1]}/${git[2]}`;
      lib.branch = git[3] ? decodeURIComponent(git[3]) : (await (await get(lib, `https://api.github.com/repos/${lib.repo}`, { signal: sig })).json()).default_branch;
      lib.path = decodeURIComponent(git[4] || '');
      title = lib.path.split('/').pop() || git[2];
      if (!(await tree(lib, sig)).length) throw failed('none');
    } else title = await find(lib, u, sig);
    const { sign: _, key, ...kept } = lib;
    kept.name = name.trim() || (title || '').slice(0, 60) || u.host;
    keep(kept, sign);
    return ownLibraries().find((l) => l.key === key);
  });
}

/** Which kind it is, and where it begins: the address itself, the feed its page tells of, or /opds beside it. → its title */
async function find(lib, u, signal) {
  const r = await get(lib, u.href, { signal }).catch((e) => {
    if (e.why !== 'status') throw e;
    return null; // (nothing there itself: its /opds may be)
  });
  let doc = null;
  if (r) {
    const text = await r.text();
    const root = xml(text);
    if (root && /^(?:feed|entry)$/.test(root.localName)) {
      Object.assign(lib, { kind: 'opds', url: r.at });
      return said(root, 'title');
    }
    doc = html(text);
    const list = readListing(lib, doc, r.at);
    if (list) {
      Object.assign(lib, { kind: 'folder', url: r.at });
      return decodeURIComponent(new URL('.', r.at).pathname).split('/').filter(Boolean).pop() || '';
    }
  }
  const told = doc?.querySelector('link[type*="opds-catalog"][href]')?.getAttribute('href');
  let why = null;
  for (const next of [told && new URL(told, r.at).href, new URL(`${u.pathname.replace(/\/$/, '')}/opds`, u).href].filter(Boolean)) {
    try {
      const f = await feedAt(lib, next, signal);
      Object.assign(lib, { kind: 'opds', url: next });
      return f.title;
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      if (e.why === 'sign') why = e;
    }
  }
  throw why || failed('strange');
}
