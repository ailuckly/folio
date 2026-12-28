// Notes from the keyboard, in handwriting: with the pen or the pencil in hand, a tap on the paper sets a caret there, and what
// you type is written as you type it, in that pen's ink. No box: the lines are as long as there is empty paper. What is written
// are strokes like any others (hand.js); the first of them remembers the words, so that a tap on them with the pen lets you
// write on. The words can be dragged to another place: while they are written, or with no pen in hand (a finger rests first).

import { clamp } from './anim.js';
import { longest, pressures, write } from './hand.js';
import { TOOL_KIND, inkSettings, makeStroke, pointFactors } from './ink.js';

const UNIT = 0.00098; // of a page's height: a tenth of a small letter's (they are about 2 mm high)
const field = () => document.getElementById('note-in');
const round = (x) => +x.toFixed(5);
const FAR = { mouse: 3, pen: 5, touch: 8 }; // px: moved no further, it's a tap
/** The rectangle round some strokes. */
const boxOf = (strokes) => {
  const b = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
  for (const { pts } of strokes) {
    for (let i = 0; i < pts.length; i += 2) {
      b.x0 = Math.min(b.x0, pts[i]);
      b.x1 = Math.max(b.x1, pts[i]);
      b.y0 = Math.min(b.y0, pts[i + 1]);
      b.y1 = Math.max(b.y1, pts[i + 1]);
    }
  }
  return b;
};

export class Notes {
  /** The tool in hand writes with the keyboard too. (Not once the Pencil is there: whoever has that writes by hand.) */
  get writes() {
    const kind = TOOL_KIND[this.tool];
    return !this.app.penSeen && (kind === 'pen' || kind === 'pencil');
  }

  /** A tap at (u, v) of a page: a caret there; or in the note that stands there. */
  openNote({ page, u, v }) {
    this.endNote();
    const { aspect } = this.ink;
    const old = this.ink.noteAt(page, u, v);
    let n;
    if (old) {
      const { txt, pts } = old[0];
      n = { page, x: pts[0] - txt.x, y: pts[1] - txt.y, wide: txt.wide, unit: txt.unit, was: old, as: old[0] };
      // (it was moved to where there is less room; or it once ran off the paper)
      n.wide = Math.min(n.wide, Math.max(60, ((0.992 - n.x) * aspect) / n.unit));
      n.anew = boxOf(old).x1 > 0.997;
      field().value = txt.t;
      this.ink.lift(page, old);
    } else {
      n = { page, y: v, was: [], as: makeStroke(this.tool), ...this.roomAt(page, u) };
      n.y += 4 * n.unit;
      field().value = '';
    }
    n.aspect = aspect;
    this.note = n;
    const f = field();
    f.hidden = document.getElementById('caret').hidden = false;
    document.getElementById('caret').style.background = `rgb(${n.as.c.join(',')})`;
    this.layNote();
    f.focus({ preventScroll: true });
    f.setSelectionRange(f.value.length, f.value.length);
    this.app.ui.writing();
  }

  /** How long the lines can be that begin at u: as far as the paper is empty, beside the text or as wide as it. */
  roomAt(page, u) {
    const t = this.text && this.text.words(page);
    const at = (list, k) => list.sort((a, b) => a - b)[Math.floor(k * (list.length - 1))];
    const lines = (t && t.lines) || [];
    const l = lines.length > 3 ? at(lines.map((q) => q.x0), 0.1) : 0.12;
    const r = lines.length > 3 ? at(lines.map((q) => q.x1), 0.9) : 0.9;
    let from = 0.02;
    let to = 0.992;
    if (u > r - 0.01) from = r + 0.01;
    else if (u < l + 0.005) to = l - 0.012;
    else to = Math.max(r, u + 0.1);
    // (a tap close to where the paper ends: the line begins further in)
    const x = clamp(u, from, Math.max(from, to - Math.min(0.11, to - from)));
    const u1 = UNIT / this.ink.aspect;
    const unit = UNIT * clamp((to - x) / u1 / 100, 0.84, 1);
    return { x, wide: ((to - x) * this.ink.aspect) / unit, unit };
  }

  /** What stands in the field, as strokes on the page. */
  layNote() {
    const n = this.note;
    const { aspect } = n;
    const text = field().value;
    // (a word a little longer than the line: all of it is written smaller, though not so small that the pen would fill it)
    let small = clamp(n.wide / longest(text), 0.86, 1);
    let w = write(text, n.wide / small);
    // (nor does it run off the foot of the page: a very long one is written smaller, too)
    while (small > 0.45 && ((w.lines - 1) * w.lead + 28) * n.unit * small > 0.97) w = write(text, n.wide / (small *= 0.92));
    const unit = n.unit * small;
    // (at the foot of a page it grows upward)
    const foot = 0.988 - ((w.lines - 1) * w.lead + 8) * unit;
    n.top = Math.max(0.02, Math.min(n.y, foot));
    n.at = w.at;
    n.lead = w.lead;
    n.now = unit;
    const { w: thick, tool, ...as } = n.as;
    const sens = inkSettings.get(tool).pressure;
    n.strokes = w.ways.map((P) => {
      const f = pressures(P).map((p) => pointFactors(tool, p, sens));
      const s = { tool, c: as.c, a: as.a, w: thick, tip: 'round', pts: P.flatMap(([x, y]) => [round(n.x + (x * unit) / aspect), round(n.top - y * unit)]), wf: f.map((q) => +q.wf.toFixed(2)) };
      if (as.g) s.g = as.g;
      if (f[0].gf != null) s.gf = f.map((q) => +q.gf.toFixed(2));
      return s;
    });
    this.ink.setOver(n.strokes.length ? { page: n.page, strokes: n.strokes } : null);
    this.placeCaret();
    this.app.invalidate();
  }

  placeCaret() {
    const n = this.note;
    if (!n) return;
    const f = field();
    const unit = n.now;
    const [x, line] = n.at[Math.min(f.selectionStart ?? 0, n.at.length - 1)] || [0, 0];
    const u = n.x + ((x + 0.6) * unit) / n.aspect;
    const v = n.top + line * n.lead * unit;
    const a = this.pagePx(n.page, u + (16 * 0.17 * unit) / n.aspect, v - 16 * unit);
    const b = this.pagePx(n.page, u - (4 * 0.17 * unit) / n.aspect, v + 4 * unit);
    const c = document.getElementById('caret');
    if (!a || !b) return;
    const h = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const el of [c, f]) {
      el.style.left = `${a[0]}px`;
      el.style.top = `${a[1]}px`;
    }
    c.style.height = `${h}px`;
    c.style.transform = `rotate(${Math.atan2(a[0] - b[0], b[1] - a[1])}rad)`;
    // (it doesn't blink while you type)
    c.style.animation = 'none';
    c.offsetWidth;
    c.style.animation = '';
  }

  /** Done: it is ink now. One thing to undo, however long it was. True if there was anything to it. */
  endNote() {
    if (this.moving) this.dropTyped(this.moving, true);
    const n = this.note;
    if (!n) return false;
    this.note = null;
    const f = field();
    const text = f.value.replace(/\s+$/, '');
    f.hidden = document.getElementById('caret').hidden = true;
    f.blur();
    this.ink.setOver(null);
    const id = Date.now().toString(36);
    const [first] = n.strokes;
    if (text && first) {
      for (const s of n.strokes) s.n = id;
      first.txt = { t: text, x: round(first.pts[0] - n.x), y: round(first.pts[1] - n.top), wide: Math.round(n.wide), unit: +n.unit.toPrecision(4) };
    }
    const same = n.was.length && n.was[0].txt.t === text && !n.anew;
    this.ink.lay(n.page, n.was, same ? n.was : text ? n.strokes : []);
    this.updateBar();
    this.app.invalidate();
    return !!text;
  }

  // ------------------------------------------------------------------ moving one
  /** Something pressed down on words from the keyboard: those being written now, or (nothing in hand) any others. */
  takeTyped(x, y, type) {
    const n = this.note;
    if (n) {
      if (!n.strokes.length) return false;
      const at = this.spotOn(n.page, x, y);
      const b = boxOf(n.strokes);
      const [dx, dy] = [(6 * n.now) / n.aspect, 8 * n.now];
      if (!at || at[0] < b.x0 - dx || at[0] > b.x1 + dx || at[1] < b.y0 - dy || at[1] > b.y1 + dy) return false;
      this.gesture = { mode: 'typed', n, page: n.page, at, box: b, x: n.x, y: n.top, moved: false, far: FAR[type] || 8 };
      return true;
    }
    const hit = !this.tool && this.hitPage(x, y);
    const was = hit && this.ink.noteAt(hit.page, hit.u, hit.v);
    if (!was) return false;
    this.gesture = { mode: 'typed', page: hit.page, at: [hit.u, hit.v], box: boxOf(was), was, moved: false, far: FAR[type] || 8 };
    return true;
  }

  /** Would a press here take hold of such words? */
  typedUnder(x, y) {
    const was = this.gesture;
    const on = this.takeTyped(x, y, 'mouse');
    this.gesture = was;
    return on;
  }

  dragTyped(g, p) {
    if (!g.moved) {
      if (Math.hypot(p.x - p.x0, p.y - p.y0) < g.far) return;
      g.moved = true;
      this.moving = g;
      if (!g.n) this.ink.lift(g.page, g.was);
      this.app.canvas.style.cursor = 'grabbing';
    }
    const at = this.spotOn(g.page, p.x, p.y);
    if (!at) return;
    // (on this page, all of it)
    const { box } = g;
    const du = clamp(at[0] - g.at[0], Math.min(0, 0.012 - box.x0), Math.max(0, 0.988 - box.x1));
    const dv = clamp(at[1] - g.at[1], Math.min(0, 0.012 - box.y0), Math.max(0, 0.988 - box.y1));
    if (g.n) {
      g.n.x = g.x + du;
      g.n.y = g.y + dv;
      g.n.anew = true;
      this.layNote();
      return;
    }
    g.now = g.was.map((s) => ({ ...s, pts: s.pts.map((q, i) => round(q + (i % 2 ? dv : du))) }));
    this.ink.setOver({ page: g.page, strokes: g.now });
    this.app.invalidate();
  }

  /** Let go. off: it isn't to be moved after all. True if it was only touched. */
  dropTyped(g, off = false) {
    this.gesture = this.moving = null;
    if (g.moved) this.app.canvas.style.cursor = 'default';
    if (g.n) {
      if (g.moved || off) return false;
      this.caretTo(g.at);
      return false;
    }
    if (!g.moved) return !off;
    this.ink.setOver(null);
    this.ink.lay(g.page, g.was, off || !g.now ? g.was : g.now);
    this.updateBar();
    this.app.invalidate();
    return false;
  }

  /** The caret to where the words being written were tapped. */
  caretTo([u, v]) {
    const n = this.note;
    const x = ((u - n.x) * n.aspect) / n.now;
    const line = Math.round((v + 7 * n.now - n.top) / (n.lead * n.now));
    let best = 0;
    let least = Infinity;
    n.at.forEach(([a, l], i) => {
      const d = Math.abs(l - line) * 1e4 + Math.abs(a - x);
      if (d < least) [best, least] = [i, d];
    });
    field().setSelectionRange(best, best);
    this.placeCaret();
  }

  initNotes() {
    const f = field();
    // (after a finger's tap a browser says “mouse down” there as well, which would take the keyboard away again)
    this.app.canvas.addEventListener('mousedown', (e) => this.note && e.preventDefault());
    f.addEventListener('input', () => this.note && this.layNote());
    f.addEventListener('blur', () => {
      if (this.endNote()) this.noteDone = performance.now();
    });
    f.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') this.endNote();
    });
    document.addEventListener('selectionchange', () => this.note && document.activeElement === f && this.placeCaret());
  }
}
