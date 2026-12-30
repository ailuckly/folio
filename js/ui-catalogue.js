// The catalogue: free libraries searched from inside Folio (catalogue.js). A tap on a text brings it onto the shelf; one that is
// there already is opened. Libraries of your own (ownlib.js) stand first; they can also be gone through folder by folder.
import { ICON } from './icons.js';
import { lang as LANG, tr } from './lang.js';
import { dropLibrary, joinLibrary, ownLibraries, reachesAll, signedAs } from './ownlib.js';
import { ask as sureOf, binRow, clearing, $, esc, field, typing } from './ui-common.js';

let C = null; // (catalogue.js, fetched when it is first wanted)
const names = new Intl.DisplayNames([LANG === 'zh' ? 'zh-CN' : LANG], { type: 'language', fallback: 'code' });
const tongue = (l) => (l === 'grc' ? tr('Ancient Greek') : l === 'el' ? tr('Greek') : l ? names.of(l) : '');
const PAGE = 60;
const KINDS = { who: 'Author', sub: 'Subject', era: 'Period' }; // … that the filter's icon brings out
const MOST = { lang: 14, who: 16 }; // so many of a kind to choose from
// why a library of yours says nothing (ownlib.js)
const WHY = {
  sign: 'The name or the password isn’t right',
  barred: 'No answer, or the site doesn’t let a web page read it. The app can.',
  plain: 'A web page can’t read addresses with http://. The app can.',
  home: 'Folio may not look round your network at home. Allow it in the settings of the system.',
  strange: 'There is no library at this address',
  status: 'There is no library at this address',
  none: 'There are no books in it',
  busy: 'GitHub answers no more for now. Try again in an hour.',
  lost: 'No answer from this address',
};
const whyNot = (e) => tr(WHY[e.why] || 'No connection');

export class CatalogueUI {
  /** lib: the library to begin with; words: what to look for there (else what was looked for last). */
  async openCatalogue(lib = null, words = null) {
    this.pop('add-menu', false);
    C ||= await import('./catalogue.js');
    const c = (this.cat ||= { words: '', lib: null, lang: null, who: null, sub: null, era: null, wide: false, trail: [], jobs: new Map() });
    if (words != null) c.words = words;
    const body = this.openPanel('catalogue', tr('Catalogue'), tr`<div class="strips"><div class="strip" data-k="lib" role="group" aria-label="Library"></div><div class="strip" data-k="lang" role="group" aria-label="Language" hidden></div>` + Object.entries(KINDS).map(([k, name]) => `<div class="strip" data-k="${k}" role="group" aria-label="${tr(name)}" hidden></div>`).join('') + '</div><div class="found"></div>', tr`${field('f-cat', tr('Search free libraries'), c.words)}<button type="button" class="ib toggle" id="cat-filter" aria-label="Filters" title="Filters" aria-pressed="false">${ICON.filter}</button>`);
    const input = $('f-cat');
    this.unfilter();
    c.lib = lib; // (all libraries again; the words stay, marked, so that new ones take their place)
    c.trail = [];
    C.warm();
    C.whenTold(() => here() && c.wide && ask(0)); // (subjects and periods come a moment after the lists)
    clearing(input);
    const box = body.querySelector('.found');
    const here = () => this.panelMode === 'catalogue' && body.contains(box);
    let wait = 0;
    const ask = (ms = 0) => {
      clearTimeout(wait);
      wait = setTimeout(() => here() && this.lookUp(box), ms);
    };
    input.addEventListener('input', () => {
      c.words = input.value;
      c.who = null; // (another question: not the person picked for the last one)
      ask(260);
    });
    // author, subject and period: out of the way until they are wanted; put away, they no longer count
    $('cat-filter').addEventListener('click', () => {
      const wide = !c.wide;
      const { lang } = c;
      if (!wide) this.unfilter();
      Object.assign(c, { wide, lang });
      body.scrollTop = 0;
      ask();
    });
    typing(input, () => {
      input.blur();
      ask();
    });
    body.querySelector('.strips').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const k = b.parentElement.dataset.k;
      c[k] = c[k] === b.dataset.v ? null : b.dataset.v || null;
      if (k === 'lib') (c.lang = c.who = null), (c.trail = []);
      body.scrollTop = 0;
      ask();
    });
    box.addEventListener('click', (e) => {
      if (e.target.closest('[data-join]')) return this.openLibrary();
      const more = e.target.closest('[data-lib]');
      if (more) {
        c.lib = more.dataset.lib;
        c.trail = [];
        body.scrollTop = 0;
        return ask();
      }
      // into a folder of one of yours, and out of it
      const into = e.target.closest('[data-into]');
      if (into || e.target.closest('[data-out]')) {
        if (into) {
          const row = box.rows[+into.dataset.into];
          if (c.lib !== row.lib || c.words.trim()) c.trail = []; // (found, not come to)
          c.lib = row.lib;
          c.trail.push(row);
          c.words = input.value = '';
          input.dispatchEvent(new Event('input'));
        } else c.trail.pop();
        body.scrollTop = 0;
        return ask();
      }
      const b = e.target.closest('[data-row]');
      if (b) this.takeRow(box.rows[+b.dataset.row], b);
    });
    body.onscroll = () => here() && box.more && body.scrollTop + body.clientHeight > body.scrollHeight - 500 && box.more();
    this.lookUp(box);
    if (!matchMedia('(pointer: coarse)').matches || !c.words) input.focus({ preventScroll: true });
    if (c.words) input.select();
  }

  /** What there is, for what stands in the field. */
  async lookUp(box) {
    const c = this.cat;
    const turn = (box.turn = (box.turn || 0) + 1);
    if (this.catStop) this.catStop.abort();
    const { signal } = (this.catStop = new AbortController());
    const now = () => box.turn === turn && this.panelMode === 'catalogue';
    const words = c.words.trim();
    const { lib, lang, who, sub, era } = c;
    const chosen = { who, sub, era };
    const some = !!(who || sub || era);
    const mine = ownLibraries().find((l) => l.key === lib);
    const live = (key) => C.LIBRARIES.find((l) => l.key === key)?.live;
    this.catStrips(lib); // (the others stay as they are until there is an answer)
    box.more = null;
    if (mine) return this.lookInto(box, mine, words, now, signal);
    // (what begins like the words comes after what has them)
    const list = (q) => C.search({ text: words, lib, lang, ...chosen, loose: true, any: c.wide, ...q });
    if (!words && !some && (!lib || live(lib))) {
      // (nothing asked yet: the libraries themselves)
      box.rows = [];
      box.innerHTML = lib ? '' : `<ul class="rows">${C.libraries().map((l) => `<li><button type="button" data-lib="${esc(l.key)}"><span class="w">${esc(l.name)}</span>${ICON.right}</button></li>`).join('')}<li>${this.joinRow()}</li></ul>`;
      const all = (of) => (c.wide && !lib ? Object.keys(of).map((k) => [k]) : []);
      this.catStrips(lib, { subs: all(C.SUBJECTS), eras: all(C.ERAS) });
      return;
    }
    const online = { ...Object.fromEntries(ownLibraries().map((l) => [l.key, (q) => C.searchOwn(l, q)])), archive: C.searchArchive, wikisource: C.searchWiki }; // (they know nothing of subjects and periods)
    const theirs = C.asked(words);
    box.setAttribute('aria-busy', 'true');
    if (lib) {
      // one library, all of it
      let from = 0;
      let total = 1;
      let busy = false;
      box.rows = [];
      const ul = document.createElement('ul');
      ul.className = 'rows books cat';
      const next = async () => {
        if (busy || from >= total) return;
        busy = true;
        try {
          const many = lib === 'archive' ? 25 : PAGE;
          const r = online[lib] ? await online[lib]({ words: theirs, lang, from, many, signal }) : await list({ from, many });
          if (!now()) return;
          if (!from) box.replaceChildren(ul);
          total = r.lost ? 0 : r.total;
          if (r.lost) throw new Error('lost');
          from += many;
          this.catStrips(lib, r.langs ? r : { langs: lang ? [[lang, 0]] : [...new Set(r.rows.map((x) => x.lang).filter(Boolean))].map((x) => [x, 0]) });
          this.catCount(total);
          ul.insertAdjacentHTML('beforeend', r.rows.map((x) => this.catRow(x, box)).join(''));
          if (!total) box.innerHTML = this.catNone();
        } catch (e) {
          if (now() && e.name !== 'AbortError') box.innerHTML = this.catNone(true);
          total = 0;
        }
        busy = false;
        box.removeAttribute('aria-busy');
      };
      box.more = next;
      return next();
    }
    // all of them: the best of each, and how many more it has
    const part = new Map();
    const show = (key, r) => {
      if (!now()) return;
      if (!part.size) (box.innerHTML = ''), (box.rows = []);
      if (part.has(key) || !r.rows.length) return;
      const l = C.libraries().find((x) => x.key === key);
      if (!l) return;
      const el = document.createElement('section');
      const more = r.total > r.rows.length;
      el.innerHTML = `<h3><button type="button" data-lib="${esc(key)}">${esc(l.name)}${more ? `<span class="n">${r.total.toLocaleString('en')}</span>${ICON.right}` : ''}</button></h3><ul class="rows books cat">${r.rows.map((x) => this.catRow(x, box)).join('')}</ul>`;
      part.set(key, el);
      box.append(el);
    };
    const own = await list({ many: 4 });
    if (!now()) return;
    for (const g of own.groups || []) show(g.lib, g);
    this.catStrips(null, own);
    let failed = 0;
    const said = own.instead || theirs; // (what was probably meant)
    await Promise.all((some || !said ? [] : Object.entries(online)).map(([key, fn]) => fn({ words: said, lang, from: 0, many: key === 'archive' ? 25 : 12, signal }).then((r) => show(key, { total: r.total, rows: r.rows.slice(0, 4) })).catch((e) => e.name !== 'AbortError' && failed++)));
    if (!now()) return;
    box.removeAttribute('aria-busy');
    if (!part.size) box.innerHTML = this.catNone(failed > 1);
  }

  /** One of your own: what is in it, or in the folder you are in, or what has the words. */
  async lookInto(box, lib, words, now, signal) {
    const { trail } = this.cat;
    const at = words ? null : trail[trail.length - 1];
    const ul = document.createElement('ul');
    ul.className = 'rows books cat';
    let next = null;
    let begun = false;
    let busy = false;
    const more = async () => {
      if (busy || (begun && !next)) return;
      busy = true;
      try {
        const r = words ? await C.searchOwn(lib, { words, at: next, signal }) : await C.look(lib, next || (at && at.at), signal);
        if (!now()) return;
        if (!begun) {
          box.rows = [];
          if (at) ul.innerHTML = `<li><button type="button" data-out aria-label="${tr('Out of {0}', esc(at.title))}">${ICON.left}<span class="w"><b>${esc(at.title)}</b></span></button></li>`;
          box.replaceChildren(ul);
        }
        begun = true;
        next = r.next;
        ul.insertAdjacentHTML('beforeend', r.rows.map((x) => this.catRow(x, box)).join(''));
        if (!box.rows.length && !next) box.insertAdjacentHTML('beforeend', this.catNone());
      } catch (e) {
        if (now() && e.name !== 'AbortError') {
          next = null;
          if (begun) this.toast(whyNot(e), 4200);
          else box.innerHTML = `<p class="none">${esc(whyNot(e))}</p><p class="none"><button type="button" class="btn" data-own="${esc(lib.id)}">${tr('Check its address')}</button></p>`;
          box.querySelector('[data-own]')?.addEventListener('click', () => this.openLibrary(lib.id));
        }
      } finally {
        busy = false;
        if (now()) box.removeAttribute('aria-busy');
      }
      // (a feed gives a few at a time: as many as there is room for)
      const { scrollHeight, clientHeight, scrollTop } = this.panelBody;
      if (now() && next && scrollTop + clientHeight > scrollHeight - 500) return more();
    };
    this.catStrips(lib.key, {});
    box.setAttribute('aria-busy', 'true');
    box.more = more;
    return more();
  }

  joinRow() {
    return tr`<button type="button" data-join><span class="w">Add a library of your own</span>${ICON.plus}</button>`;
  }

  /** A library of your own: its address. id: one that is there already. Then on to it. */
  openLibrary(id = null) {
    const was = ownLibraries().find((l) => l.id === id) || null;
    const from = this.panelMode;
    const plain = 'autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"';
    const body = this.openPanel(
      'library',
      was ? was.name : tr('A library of your own'),
      tr`<section><div class="card"><input id="ol-url" type="text" inputmode="url" value="${esc(was ? was.url : '')}" placeholder="Address" aria-label="Address" ${plain} enterkeyhint="go"><input id="ol-name" value="${esc(was ? was.name : '')}" placeholder="Name (if you like)" aria-label="Name (if you like)" autocomplete="off" enterkeyhint="go"></div>
       <p class="quiet hint">Calibre, Calibre-Web, Kavita, Komga and others (OPDS), a repository on GitHub, or a folder on a web server.</p></section>
       <section><div class="card"><input id="ol-user" value="${esc(was ? signedAs(was.id) : '')}" placeholder="User name (if it asks for one)" aria-label="User name (if it asks for one)" ${plain} enterkeyhint="go"><input id="ol-pass" type="password" placeholder="${tr(was && signedAs(was.id) ? 'Password (as before)' : 'Password')}" aria-label="Password" autocomplete="off" enterkeyhint="go"></div>
       <p class="quiet hint">They stay on this device, and only this library is told.</p></section>
       ${reachesAll() ? '' : tr`<p class="quiet hint">A web page can only read libraries that allow it, as GitHub does. Those at home open in the app.</p>`}
       <p class="hint wrong" role="alert" id="ol-why" hidden></p>
       <section><button type="button" class="btn main wide" id="ol-go">${tr(was ? 'Save' : 'Connect')}</button></section>
       ${was ? `<section>${binRow('library', 'Remove the library; its books on your shelf stay', 'Remove the library')}</section>` : ''}`,
    );
    const [url, name, user, pass] = ['url', 'name', 'user', 'pass'].map((k) => $(`ol-${k}`));
    const go = $('ol-go');
    const why = $('ol-why');
    let stop = null;
    const join = async () => {
      if (!url.value.trim()) return url.focus();
      if (stop) return;
      stop = new AbortController();
      why.hidden = true;
      go.disabled = true;
      go.setAttribute('aria-busy', 'true');
      try {
        const lib = await joinLibrary({ address: url.value, name: name.value, user: user.value.trim(), pass: pass.value, was }, stop.signal);
        if (body.contains(go)) await this.openCatalogue(lib.key, '');
      } catch (e) {
        if (!e.why && e.name !== 'AbortError') console.warn('library', e);
        if (!body.contains(go)) return;
        why.textContent = whyNot(e);
        why.hidden = false;
        (e.why === 'sign' ? user : url).focus();
      } finally {
        stop = null;
        go.disabled = false;
        go.removeAttribute('aria-busy');
      }
    };
    for (const f of [url, name, user, pass]) typing(f, join);
    go.addEventListener('click', join);
    if (was)
      sureOf(body, 'library', () => {
        dropLibrary(was.id);
        if (from === 'settings') this.openSettings();
        else this.openCatalogue();
      });
    if (!was && !matchMedia('(pointer: coarse)').matches) url.focus({ preventScroll: true });
  }

  /** Somebody is about to open it: its lists are got ready (that takes a second or two). */
  async warmCatalogue() {
    C ||= await import('./catalogue.js');
    C.warm();
    this.leaveCatalogue();
  }
  /** Shut: its lists take room, so they go, unless it is wanted again soon. */
  leaveCatalogue() {
    clearTimeout(this.catLeft);
    this.catLeft = setTimeout(() => this.panelMode !== 'catalogue' && C && C.forget(), 60e3);
  }

  catNone(lost = false) {
    return `<p class="none">${tr(lost ? 'No connection' : 'Nothing found')}</p>`;
  }

  catCount(n) {
    const el = this.panel.querySelector('.find .n');
    if (el) el.textContent = n ? n.toLocaleString('en') : '';
  }

  /** The libraries, and the languages, people, subjects and periods of what was found. */
  catStrips(lib, found = null) {
    const c = this.cat;
    const strips = Object.fromEntries([...this.panelBody.querySelectorAll('.strips .strip')].map((el) => [el.dataset.k, el]));
    if (!strips.lib) return;
    this.catCount(0);
    $('cat-filter').setAttribute('aria-pressed', String(c.wide));
    const chip = (v, on, text) => `<button type="button" data-v="${esc(v)}" aria-pressed="${on}">${esc(text)}</button>`;
    strips.lib.hidden = !c.words.trim() && !lib && !c.who && !c.sub && !c.era;
    if (strips.lib.dataset.now !== `${lib}`) (strips.lib.innerHTML = C.libraries().map((l) => chip(l.key, l.key === lib, l.name)).join('')), (strips.lib.dataset.now = `${lib}`), strips.lib.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    for (const k in KINDS) if (!c.wide) strips[k].hidden = true;
    if (!found) return;
    const { langs = [], who = [], subs = [], eras = [] } = found;
    const fill = (k, all, name, few = 2) => {
      // (what is chosen stays, first, whatever else was found)
      const its = all.slice(0, MOST[k]).filter((x) => x[0] !== c[k]);
      if (c[k]) its.unshift(all.find((x) => x[0] === c[k]) || [c[k], 0]);
      strips[k].hidden = its.length < few && !c[k];
      strips[k].innerHTML = its.map((x) => chip(x[0], x[0] === c[k], name(x))).join('');
    };
    fill('lang', langs, ([l]) => tongue(l));
    if (!c.wide) return;
    for (const [id, , name] of who) (c.names ||= new Map()).set(id, name);
    fill('who', who, ([id]) => c.names?.get(id) || id);
    fill('sub', subs, ([x]) => tr(C.SUBJECTS[x]), 1);
    fill('era', eras, ([x]) => tr(C.ERAS[x]), 1);
  }
  unfilter() {
    Object.assign(this.cat, { lang: null, who: null, sub: null, era: null, wide: false });
  }

  catRow(row, box) {
    const i = box.rows.push(row) - 1;
    if (row.at) return `<li><button type="button" data-into="${i}">${ICON.folder}<span class="w"><b>${esc(row.title)}</b>${/\D/.test(row.more) ? `<small>${esc(row.more)}</small>` : ''}</span>${/^\d+$/.test(row.more) ? `<span class="n">${row.more}</span>` : ''}${ICON.right}</button></li>`;
    const about = [row.aka, row.author, tongue(row.lang), row.more && !/^(?:eulogikon|greeklibrary|idealism)$/.test(row.lib) ? tr('tr. {0}', row.more) : row.more, row.volume, row.year, row.no && tr('no. {0}', row.no)].filter(Boolean).join(' · ');
    const pic = row.lib === 'archive' ? `<span class="pic"><img src="https://archive.org/services/img/${encodeURIComponent(row.key)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>` : '';
    return `<li><button type="button" data-row="${i}" data-src="${esc(C.sourceOf(row))}">${pic}<span class="w"><b>${esc(row.title)}</b><small>${esc(about)}</small></span><span class="state">${this.catState(row)}</span></button></li>`;
  }

  catState(row) {
    const src = C.sourceOf(row);
    const job = this.cat.jobs.get(src);
    if (job) return tr`<i class="ring" style="--p:${Math.round(job.p * 100)}" role="progressbar" aria-label="Fetching it"></i>`;
    return this.app.metas.some((m) => m.source === src) ? tr`<span role="img" aria-label="On the shelf">${ICON.book}</span>` : tr`<span role="img" aria-label="Fetch it">${ICON.fetch}</span>`;
  }

  /** A tap: fetch it, stop fetching it, or go to it. */
  async takeRow(row, el) {
    const src = C.sourceOf(row);
    const { jobs } = this.cat;
    const mark = () => this.panel.querySelectorAll(`[data-src="${CSS.escape(src)}"] .state`).forEach((s) => (s.innerHTML = this.catState(row)));
    const has = this.app.metas.find((m) => m.source === src);
    if (has) {
      this.closePanel();
      return this.app.reader.isOpen ? this.app.openBookById(has.id) : this.app.selectBook(has.id);
    }
    if (jobs.has(src)) return jobs.get(src).stop.abort();
    const job = { p: 0.02, stop: new AbortController() };
    jobs.set(src, job);
    mark();
    let drawn = 0;
    const step = (p) => {
      job.p = Math.max(job.p, p);
      if (performance.now() - drawn < 90) return;
      drawn = performance.now();
      this.panel.querySelectorAll(`[data-src="${CSS.escape(src)}"] .ring`).forEach((r) => r.style.setProperty('--p', Math.round(job.p * 100)));
    };
    try {
      await this.app.fetchBook(row, { step, signal: job.stop.signal });
    } catch (e) {
      if (e.name !== 'AbortError') {
        console.warn('catalogue', src, e);
        this.toast(e.status === 404 ? tr('Not to be had: {0}', row.title) : e.why && e.why !== 'status' ? whyNot(e) : navigator.onLine === false || !e.status ? tr('No connection') : `${row.title}: ${tr(String(e.status))}`, 4200);
      }
    } finally {
      jobs.delete(src);
      mark();
    }
  }
}
