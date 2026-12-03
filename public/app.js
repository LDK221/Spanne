import { QUESTIONS, CATS, CAT_ORDER, CAT_ORDER2, CAT_ALL, HAS_PHOTOS, timelineEvents, timelineScore, zeitNo, ZEIT_START, dailyQuestions, dailyPlan, dayIndex, toPos, fromPos, roundVal, scoreRange, potential } from './questions.js';
import { t, LANG, LOCALE, setLang, unitText, catText, applyStatic } from './i18n.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('spanne.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('spanne.' + k, JSON.stringify(v)); } catch {} },
};
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const JOKER_MISS = -300;
const ALL_CATS = [...CAT_ALL.filter(c => QUESTIONS.some(q => q.cat === c)), ...(HAS_PHOTOS() ? ['foto'] : [])];

// Englische Fragentexte (werden nur bei Bedarf geladen)
let EN = {};
let COMMUNITY = [];
const qText = q => (LANG === 'en' && (q.q_en || EN[q.id]?.q)) || q.q;
const qFact = q => (LANG === 'en' && (q.f_en || EN[q.id]?.f)) || q.fact;

// ---------------- Formatierung ----------------
const nf = (v, dec) => Number(v).toLocaleString(LOCALE(), { maximumFractionDigits: dec, minimumFractionDigits: 0 });
function countUp(el, to, { prefix = '', ms = 700 } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = v => (prefix && v > 0 ? prefix : '') + nf(Math.round(v), 0);
  if (reduce || !to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = tm => { const k = Math.min(1, (tm - t0) / ms), e = 1 - (1 - k) ** 3; el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function fmtVal(q, v) {
  if (q.unit === 'year') { v = Math.round(v); return v < 0 ? `${-v} ${t('bc')}` : String(v); }
  const mag = Math.floor(Math.log10(Math.abs(v) || 1));
  return nf(v, Math.max(0, Math.min(6, Math.max(2 - mag, 0))));
}
const fmtAns = q => q.unit === 'year' ? fmtVal(q, q.a) : nf(q.a, q.dec);
const unitOf = q => q.unit === 'year' ? '' : unitText(q.unit);
const withUnit = (q, s) => unitOf(q) ? `${s} ${unitOf(q)}` : s;
function compact(v) {
  if (v >= 1e9) return nf(v / 1e9, 1) + ' ' + t('B');
  if (v >= 1e6) return nf(v / 1e6, 1) + ' ' + t('M');
  if (v >= 1e4) return nf(v / 1e3, 0) + ' ' + t('k');
  return nf(v, 3);
}
function stepVal(q, v, dir) {
  if (q.scale === 'lin') return v + dir;
  const mag = Math.floor(Math.log10(v) + 1e-9);
  let step = Math.pow(10, mag - 2);
  if (dir < 0 && Math.abs(v - Math.pow(10, mag)) < step / 2) step /= 10;
  step = Math.max(step, Math.pow(10, -q.dec));
  return roundVal(q, v + dir * step);
}
const fmtDate = (d, opts) => new Date(d + 'T12:00:00').toLocaleDateString(LOCALE(), opts);

// ---------------- Maßband ----------------
class Tape {
  constructor(host, { onChange, onCommit } = {}) {
    this.host = host; this.onChange = onChange || (() => {}); this.onCommit = onCommit || (() => {});
    host.innerHTML = `<div class="tape"><div class="others"></div><div class="track"><svg aria-hidden="true"></svg>
      <div class="forbid fl"></div><div class="forbid fr"></div><div class="shade l"></div><div class="shade r"></div><div class="win"></div>
      <div class="jaw" data-k="lo" role="slider" tabindex="0" aria-label="${esc(t('tape.lo'))}"></div>
      <div class="jaw" data-k="hi" role="slider" tabindex="0" aria-label="${esc(t('tape.hi'))}"></div>
      <div class="needle" hidden><span></span></div></div></div>`;
    this.el = host.firstElementChild; this.track = this.el.querySelector('.track'); this.svg = this.track.querySelector('svg');
    this.jaws = { lo: this.el.querySelector('[data-k=lo]'), hi: this.el.querySelector('[data-k=hi]') };
    this.locked = false; this.bounds = null; this.others = [];
    this.track.addEventListener('pointerdown', e => this.down(e));
    this.track.addEventListener('pointermove', e => this.move(e));
    this.track.addEventListener('pointerup', e => this.up(e));
    this.track.addEventListener('pointercancel', e => this.up(e));
    for (const k of ['lo', 'hi']) this.jaws[k].addEventListener('keydown', e => this.key(e, k));
    this.ro = new ResizeObserver(() => { this.drawTicks(); this.render(); }); this.ro.observe(this.track);
  }
  setQuestion(q, lo, hi) {
    this.q = q; this.bounds = null; this.locked = false; this.others = [];
    this.lo = lo ?? roundVal(q, fromPos(q, 0.3)); this.hi = hi ?? roundVal(q, fromPos(q, 0.7));
    this.el.classList.remove('locked', 'great'); this.track.querySelector('.needle').hidden = true;
    this.renderOthers(); this.drawTicks(); this.render();
  }
  setRange(lo, hi) { this.lo = lo; this.hi = hi; this.render(); }
  setBounds(lo, hi) { this.bounds = lo == null ? null : [lo, hi]; this.render(); }
  setLocked(b) { this.locked = b; this.el.classList.toggle('locked', b); this.drag = null; }
  setOthers(list) { this.others = list; this.renderOthers(); this.render(); }
  showAnswer(a) {
    const n = this.track.querySelector('.needle'), p = toPos(this.q, a);
    n.style.left = (p * 100) + '%'; n.querySelector('span').textContent = fmtVal(this.q, a);
    n.hidden = false; n.classList.remove('drop'); void n.offsetWidth; n.classList.add('drop');
    n.querySelector('span').style.transform = `translateX(${p < .08 ? '-10%' : p > .92 ? '-90%' : '-50%'})`;
  }
  clampVal(v) {
    const q = this.q; let lo = q.min, hi = q.max;
    if (this.bounds) { lo = Math.max(lo, this.bounds[0]); hi = Math.min(hi, this.bounds[1]); }
    return Math.min(hi, Math.max(lo, v));
  }
  posAt(e) { const r = this.track.getBoundingClientRect(); return { p: (e.clientX - r.left) / r.width, x: e.clientX - r.left, W: r.width }; }
  down(e) {
    if (this.locked || !this.q) return;
    e.preventDefault();
    const { p, x, W } = this.posAt(e);
    const pl = toPos(this.q, this.lo), ph = toPos(this.q, this.hi);
    const dl = Math.abs(x - pl * W), dh = Math.abs(x - ph * W);
    const jawK = e.target.closest?.('.jaw')?.dataset.k;
    if (jawK) this.drag = { k: jawK };
    else if (Math.min(dl, dh) < 24) this.drag = { k: dl <= dh ? 'lo' : 'hi' };
    else if (p > pl && p < ph) this.drag = { k: 'win', off: p - pl, w: ph - pl };
    else { this.drag = { k: dl <= dh ? 'lo' : 'hi' }; this.apply(p); }
    this.track.setPointerCapture(e.pointerId);
    this.jaws[this.drag.k === 'win' ? 'lo' : this.drag.k].focus({ preventScroll: true });
  }
  move(e) { if (!this.drag || this.locked) return; this.apply(this.posAt(e).p); }
  up() { if (!this.drag) return; this.drag = null; this.onCommit(this.lo, this.hi); }
  apply(p) {
    const q = this.q, d = this.drag;
    if (d.k === 'win') {
      let b0 = 0, b1 = 1;
      if (this.bounds) { b0 = toPos(q, this.bounds[0]); b1 = toPos(q, this.bounds[1]); }
      const start = Math.min(b1 - d.w, Math.max(b0, p - d.off));
      this.lo = this.clampVal(roundVal(q, fromPos(q, start)));
      this.hi = this.clampVal(roundVal(q, fromPos(q, start + d.w)));
    } else {
      const v = this.clampVal(roundVal(q, fromPos(q, p)));
      if (d.k === 'lo') { if (v > this.hi) { this.lo = this.hi; this.hi = v; d.k = 'hi'; } else this.lo = v; }
      else { if (v < this.lo) { this.hi = this.lo; this.lo = v; d.k = 'lo'; } else this.hi = v; }
    }
    this.render(); this.onChange(this.lo, this.hi);
  }
  nudge(k, dir) {
    if (this.locked || !this.q) return;
    const v = this.clampVal(stepVal(this.q, this[k], dir));
    if (k === 'lo') this.lo = Math.min(v, this.hi); else this.hi = Math.max(v, this.lo);
    this.render(); this.onChange(this.lo, this.hi); this.onCommit(this.lo, this.hi);
  }
  key(e, k) {
    const map = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const n = Math.abs(map[e.key]) * (e.shiftKey ? 10 : 1), dir = Math.sign(map[e.key]);
    for (let i = 0; i < n; i++) this.nudge(k, dir);
  }
  render() {
    if (!this.q) return;
    const q = this.q, pl = toPos(q, this.lo) * 100, ph = toPos(q, this.hi) * 100;
    this.jaws.lo.style.left = pl + '%'; this.jaws.hi.style.left = ph + '%';
    for (const [k, p] of [['lo', pl], ['hi', ph]]) { const j = this.jaws[k]; j.setAttribute('aria-valuetext', withUnit(q, fmtVal(q, this[k]))); j.setAttribute('aria-valuemin', '0'); j.setAttribute('aria-valuemax', '100'); j.setAttribute('aria-valuenow', String(Math.round(p))); }
    const tr = this.track;
    tr.querySelector('.win').style.cssText = `left:${pl}%;width:${ph - pl}%`;
    tr.querySelector('.shade.l').style.width = pl + '%';
    tr.querySelector('.shade.r').style.width = (100 - ph) + '%';
    const fl = tr.querySelector('.fl'), fr = tr.querySelector('.fr');
    if (this.bounds) {
      const b0 = toPos(q, this.bounds[0]) * 100, b1 = toPos(q, this.bounds[1]) * 100;
      fl.style.cssText = `left:0;width:${b0}%`; fr.style.cssText = `left:${b1}%;right:0`;
    } else { fl.style.cssText = 'width:0'; fr.style.cssText = 'width:0'; }
  }
  renderOthers() {
    const box = this.el.querySelector('.others'), rows = this.others.length;
    this.el.style.setProperty('--top', (rows ? 22 + rows * 22 + 34 : 34) + 'px');
    box.innerHTML = this.others.map((o, i) => {
      if (o.lo == null) return '';
      const a = toPos(this.q, o.lo) * 100, b = toPos(this.q, o.hi) * 100;
      return `<div class="ob" style="left:${a}%;width:max(4px,${b - a}%);top:${22 + i * 22}px;background:${esc(o.color)}"><b style="${a > 70 ? 'left:auto;right:0' : ''}">${esc(o.name)}</b></div>`;
    }).join('');
  }
  drawTicks() {
    const q = this.q; if (!q) return;
    const W = this.track.clientWidth, H = this.track.clientHeight; if (!W) return;
    const parts = [];
    const tick = (p, len, w = 1.5) => parts.push(`<line x1="${(p * W).toFixed(1)}" x2="${(p * W).toFixed(1)}" y1="0" y2="${len}" stroke="#111" stroke-width="${w}"/>`);
    const label = (p, s) => { const x = Math.min(W - 4, Math.max(4, p * W)); const anchor = p * W < 20 ? 'start' : p * W > W - 20 ? 'end' : 'middle'; parts.push(`<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="${anchor}" fill="#111" font-family="Barlow Condensed, sans-serif" font-weight="700" font-size="15">${esc(s)}</text>`); };
    if (q.scale === 'lin') {
      const span = q.max - q.min, maxLabels = Math.max(3, Math.floor(W / 70));
      const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
      const step = steps.find(s => span / s <= maxLabels) || 10000;
      const minor = step >= 5 && step % 5 === 0 ? step / 5 : step / 2;
      if (W / (span / minor) >= 5) for (let v = Math.ceil(q.min / minor) * minor; v <= q.max; v += minor) tick(toPos(q, v), 14, 1);
      for (let v = Math.ceil(q.min / step) * step; v <= q.max; v += step) { tick(toPos(q, v), 28, 2); label(toPos(q, v), v < 0 ? `${-v} ${t('bcShort')}` : String(v)); }
    } else {
      const k0 = Math.floor(Math.log10(q.min)), k1 = Math.ceil(Math.log10(q.max));
      const decPx = W / (Math.log10(q.max) - Math.log10(q.min)), every = decPx < 46 ? 2 : 1;
      for (let k = k0; k <= k1; k++) for (let m = 1; m < 10; m++) {
        const v = m * Math.pow(10, k); if (v < q.min * 0.999 || v > q.max * 1.001) continue;
        const p = toPos(q, v);
        if (m === 1) { tick(p, 28, 2); if ((k - k0) % every === 0) label(p, compact(v)); }
        else if (decPx > 50) { tick(p, m === 5 ? 20 : 12, 1); if (decPx > 190 && (m === 2 || m === 5)) label(p, compact(v)); }
      }
    }
    this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this.svg.innerHTML = parts.join('');
  }
}

// Ablesung mit Feinjustierung unter dem Maßband
function readout(host, tape) {
  host.innerHTML = `<div class="rv"><button class="nud" data-n="lo,-1" aria-label="${esc(t('read.loLess'))}">−</button><span class="val lo"></span><button class="nud" data-n="lo,1" aria-label="${esc(t('read.loMore'))}">+</button></div>
    <div class="mid"><div class="pot"></div><div class="unit"></div></div>
    <div class="rv right"><button class="nud" data-n="hi,-1" aria-label="${esc(t('read.hiLess'))}">−</button><span class="val hi"></span><button class="nud" data-n="hi,1" aria-label="${esc(t('read.hiMore'))}">+</button></div>`;
  let hold = null;
  host.querySelectorAll('.nud').forEach(b => {
    const [k, d] = b.dataset.n.split(',');
    const fire = () => tape.nudge(k, Number(d));
    b.addEventListener('pointerdown', e => { e.preventDefault(); fire(); let n = 0; clearInterval(hold); hold = setInterval(() => { fire(); if (++n > 12) { fire(); fire(); } }, 110); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => clearInterval(hold)));
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(); } });
  });
  return (q, lo, hi, mult = 1, note = '') => {
    host.querySelector('.lo').textContent = fmtVal(q, lo);
    host.querySelector('.hi').textContent = fmtVal(q, hi);
    host.querySelector('.pot').textContent = t('read.potential', { n: nf(potential(q, lo, hi) * mult, 0) });
    host.querySelector('.unit').textContent = note || (unitOf(q) ? t('read.in', { u: unitOf(q) }) : t('read.year')) + (q.scale === 'log' ? t('read.log') : '');
  };
}
// Symbole je Kategorie
const ICON_PATHS = {
  wann: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  weit: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  viele: '<circle cx="7" cy="7" r="1.8" fill="currentColor"/><circle cx="17" cy="7" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="7" cy="17" r="1.8" fill="currentColor"/><circle cx="17" cy="17" r="1.8" fill="currentColor"/>',
  gross: '<path d="M2 20l7-12 4 6 3-4 6 10z"/>',
  teuer: '<circle cx="12" cy="12" r="9"/><path d="M15.5 9a4 4 0 1 0 0 6M7.5 11h6M7.5 13.5h6"/>',
  lange: '<path d="M7 3h10v3l-5 6-5-6zM7 21h10v-3l-5-6-5 6z"/>',
  foto: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7l2-3h4l2 3"/><circle cx="12" cy="13.5" r="3.5"/>',
  alt: '<path d="M4 21h16v-8H4zM4 16.5c2 1.5 4 1.5 6 0s4-1.5 6 0 2 1.5 4 0M12 13V9"/><path d="M12 4.5c1 1 1 2.5 0 3-1-.5-1-2 0-3z" fill="currentColor"/>',
  heiss: '<path d="M10 4a2 2 0 1 1 4 0v10.3a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
  schnell: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/><path d="M7 13h.01M12 9h.01M17 13h.01"/>',
  schwer: '<path d="M6 9h12l2 11H4z"/><circle cx="12" cy="6" r="2.5"/>',
  prozent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  oft: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  beliebt: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
};
const catIcon = c => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[c] || ''}</svg>`;
const catChip = (el, q) => { el.innerHTML = catIcon(q.cat) + `<span>${esc(catText(q.cat, CATS[q.cat].label))}</span>`; el.style.background = CATS[q.cat].color; };
// Foto-Fragen: Bild zeigen; die Beschreibung (die das Jahr verraten könnte) erst nach der Auflösung
// Fotos: vorladen, Ladeanzeige, bei Fehler automatisch neu versuchen, danach Knopf zum erneuten Laden
const preloaded = new Map();
function preloadPhoto(src) { if (!src || preloaded.has(src)) return; const i = new Image(); i.decoding = 'async'; i.src = src; preloaded.set(src, i); }
function setPhoto(fig, q) {
  fig.hidden = !q.img;
  if (!q.img) return;
  const img = fig.querySelector('img');
  fig.querySelector('figcaption').textContent = t('photo.credit', { c: (LANG === 'en' && q.credit_en) || q.credit || '' });
  if (img.dataset.want === q.img && img.dataset.state === 'ok') return;
  img.dataset.want = q.img; img.dataset.tries = '0';
  loadPhoto(fig, img, q.img);
}
function loadPhoto(fig, img, src) {
  fig.classList.add('loading'); fig.classList.remove('failed');
  img.dataset.state = 'loading';
  img.onload = () => { if (img.dataset.want !== src) return; img.dataset.state = 'ok'; fig.classList.remove('loading', 'failed'); };
  img.onerror = () => {
    if (img.dataset.want !== src) return;
    const n = Number(img.dataset.tries) + 1; img.dataset.tries = String(n);
    if (n <= 2) setTimeout(() => { if (img.dataset.want === src) img.src = src + (src.includes('?') ? '&' : '?') + 'r=' + Date.now(); }, 600 * n);
    else { img.dataset.state = 'failed'; fig.classList.remove('loading'); fig.classList.add('failed'); }
  };
  img.alt = t('photo.alt');
  img.src = src;
}
window.__setPhotoTest = q => setPhoto(document.querySelector('#play-photo'), q);
document.addEventListener('click', e => {
  const b = e.target.closest('.photo-retry'); if (!b) return;
  const fig = b.closest('.photo'), img = fig.querySelector('img');
  img.dataset.tries = '0'; loadPhoto(fig, img, img.dataset.want);
});

// ---------------- Spielerdaten ----------------
function pid() { let p = store.get('pid'); if (!p) { p = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)); store.set('pid', p); } return p; }
function addRound(r) { const a = store.get('rounds', []); a.push(r); store.set('rounds', a.slice(-3000)); }
const getName = () => store.get('name', '');
function setName(n) { n = String(n || '').trim().slice(0, 16); if (n) { store.set('name', n); syncScore(); } return n; }
// Ein fertiges heutiges Tagesrätsel einreichen, sobald Server und Name da sind (nur einmal pro Tag)
async function syncScore() {
  const d = today(), ds = store.get('daily.' + d);
  if (!API || !getName() || !(ds?.answers.length >= 5) || store.get('sent.' + d)) return null;
  try { const b = await api('api/score', { date: d, pid: pid(), name: getName(), grid: gridOf(ds.answers), answers: ds.answers.map(a => ({ id: a.id, lo: a.lo, hi: a.hi, joker: !!a.joker })) }); store.set('sent.' + d, true); return b; } catch { return null; }
}
const sumPts = ans => ans.reduce((s, a) => s + a.pts, 0);

// ---------------- Abzeichen ----------------
const BADGES = ['first', 'streak3', 'streak7', 'streak30', 'thin', 'perfect', 's3000', 's4000', 'joker3', 'jokerMiss', 'allcats', ...(HAS_PHOTOS() ? ['photo5'] : []), 'r100', 'r500', 'mpwin', 'mp5', 'group', 'archive3', 'night', 'calib', 'monthwin'];
const BADGE_ICON = { first: '1', streak3: '3', streak7: '7', streak30: '30', thin: '│', perfect: '5/5', s3000: '3k', s4000: '4k', joker3: 'J', jokerMiss: '!', allcats: '6', photo5: '◉', r100: '100', r500: '500', mpwin: '★', mp5: '5×', group: '◎', archive3: 'A', night: '☾', calib: '≈', monthwin: '♛' };
function checkBadges() {
  const R = store.get('rounds', []), days = store.get('days', {}), got = store.get('badges', {}), st = streak();
  const n = R.length, hr = n ? R.filter(r => r.h).length / n : 0;
  const hitCats = new Set(R.filter(r => r.h).map(r => r.c));
  const dvals = Object.values(days);
  const cond = {
    first: dvals.length >= 1, streak3: st >= 3, streak7: st >= 7, streak30: st >= 30,
    thin: R.some(r => r.h && r.w < 0.02), perfect: dvals.some(d => d.hits === 5), s3000: dvals.some(d => d.s >= 3000), s4000: dvals.some(d => d.s >= 4000),
    joker3: store.get('jokerHits', 0) >= 3, jokerMiss: store.get('jokerMisses', 0) >= 1,
    allcats: CAT_ORDER.every(c => hitCats.has(c)), photo5: R.filter(r => r.c === 'foto' && r.h).length >= 5,
    r100: n >= 100, r500: n >= 500, mpwin: store.get('mpWins', 0) >= 1, mp5: store.get('mpGames', 0) >= 5,
    group: store.get('groups', []).length >= 1, archive3: store.get('archDone', []).length >= 3,
    night: store.get('nightOwl', false), calib: n >= 50 && hr >= 0.65 && hr <= 0.8, monthwin: store.get('monthWins', 0) >= 1,
  };
  const fresh = BADGES.filter(b => cond[b] && !got[b]);
  if (!fresh.length) return;
  for (const b of fresh) got[b] = Date.now();
  store.set('badges', got);
  fresh.forEach((b, i) => setTimeout(() => toast(`${t('b.unlocked')}: ${t(`b.${b}.t`)}`), i * 2600));
}
let toastT;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 2400);
}
const bump = (k, by = 1) => store.set(k, store.get(k, 0) + by);

// ---------------- Ansichten ----------------
let current = 'home';
const MPV = ['lobby', 'mpgame', 'mpfinal'];
function show(v) {
  if (current !== v && MPV.includes(current) && !MPV.includes(v) && v !== 'mp') mpLeave();
  if (current === 'group' && v !== 'group' && location.hash.startsWith('#gruppe-')) history.replaceState(null, '', location.pathname);
  const prevView = current;
  current = v;
  $$('.view').forEach(s => s.hidden = s.id !== 'v-' + v);
  $$('.navbtn[data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === v));
  if (v === 'home') renderHome();
  if (v === 'profile') renderProfile();
  if (v === 'archive') renderArchive();
  if (v === 'mp') renderMpEntry();
  if (v === 'leagues') renderLeagues();
  if (v === 'submit') renderSubmit();
  if (v === 'trainsetup') renderTrainSetup();
  if (v === 'zeit') renderZeit();
  if (v === 'qcreate') renderQuizCreate();
  if (prevView === 'quiz' && v !== 'quiz' && v !== 'play' && location.hash.startsWith('#quiz-')) history.replaceState(null, '', location.pathname);
  if (v === 'profile') renderPush();
  // Herausforderungs-Link aus der Adresse entfernen, sobald man die Herausforderung verlässt (nicht beim Start)
  const DV = ['duel', 'end', 'play'];
  if (DV.includes(prevView) && !DV.includes(v) && location.hash.startsWith('#duell-')) history.replaceState(null, '', location.pathname);
  window.scrollTo({ top: 0 });
}
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) show(g.dataset.go); });
$('#go-home').onclick = () => show('home');
$('#lang-btn').onclick = () => setLang(LANG === 'en' ? 'de' : 'en');

// ---------------- Server ----------------
let API = false, HEALTH = null;
checkServer.tries = 0;
async function checkServer() {
  if (!/^https?:$/.test(location.protocol)) return false;
  try {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 2500 + (checkServer.tries++ ? 45000 : 0));
    const r = await fetch('api/health', { cache: 'no-store', signal: ac.signal }); clearTimeout(tm);
    HEALTH = r.ok ? await r.json() : null;
    return HEALTH?.ok === true;
  } catch { return false; }
}
async function api(path, body) {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'http'), { code: j.error, status: r.status, index: j.index });
  return j;
}
const waitingText = n => n > 1 ? t('mp.waiting', { n }) : n === 1 ? t('mp.waiting1') : t('mp.waiting0');

// ---------------- Start ----------------
let demoTape;
function renderHome() {
  const d = today(), no = dayIndex(d) + 1;
  $('#daily-no').textContent = '#' + no;
  $('#daily-date').textContent = new Date().toLocaleDateString(LOCALE(), { weekday: 'long', day: 'numeric', month: 'long' });
  const ds = store.get('daily.' + d), done = ds && ds.answers.length >= 5;
  $('#daily-title').textContent = done ? t('daily.points', { n: nf(sumPts(ds.answers), 0) }) : ds?.answers.length ? t('daily.continue', { n: ds.answers.length + 1 }) : t('daily.fresh');
  $('#daily-sub').textContent = done ? t('daily.subDone', { grid: gridOf(ds.answers) }) : t('daily.sub');
  $('#daily-btn').textContent = done ? t('daily.result') : ds?.answers.length ? t('daily.resume') : t('daily.play');
  const plan = dailyPlan(d);
  $('#daily-theme').textContent = plan.kind === 'theme' ? t('daily.theme.' + plan.theme) : plan.keys?.includes('photo') ? t('daily.photo') : '';
  $('#daily-theme').hidden = !$('#daily-theme').textContent;
  $('#archive-btn').hidden = dayIndex(d) < 1;
  { const zs = store.get('zeit.' + d), zno = zeitNo(d);
    $('#zeit-card').hidden = d < ZEIT_START;
    $('#zeit-no').textContent = '#' + zno;
    $('#zeit-title').textContent = zs ? t('zs.points', { n: nf(zs.score, 0) }) : t('zs.fresh');
    $('#zeit-sub').textContent = zs ? zs.grid : t('zs.sub');
    $('#zeit-btn').textContent = zs ? t('zs.result') : t('zs.play'); }
  dailyQuestions(d).forEach(q => setTimeout(() => preloadPhoto(q.img), 1500));
  $('#daily-cats').innerHTML = dailyQuestions(d).map((q, i) => { const a = ds?.answers?.[i]; return `<li><span class="ci" style="background:${CATS[q.cat].color}">${catIcon(q.cat)}</span>${esc(catText(q.cat, CATS[q.cat].label))}${a ? `<small>${a.pts > 0 ? '+' : ''}${nf(a.pts, 0)}</small>` : ''}</li>`; }).join('');
  const st = streak(); $('#streak').textContent = st > 1 ? t('daily.streak', { n: st }) : '';
  if (!demoTape) {
    demoTape = new Tape($('#demo'));
    const q = { ...QUESTIONS.find(x => x.q.includes('Eiffelturm eröffnet')), min: 1700, max: 2000 };
    demoTape.setQuestion(q, 1880, 1895); demoTape.setLocked(true);
    const sc = (lo, hi) => scoreRange(q, lo, hi).pts;
    demoTape.setOthers([{ lo: 1850, hi: 1950, color: '#0057b8', name: t('home.demoMia', { pts: sc(1850, 1950) }) }, { lo: 1900, hi: 1910, color: '#e4002b', name: t('home.demoTom') }]);
    setTimeout(() => demoTape.showAnswer(q.a), 400);
    const cap = document.createElement('p'); cap.className = 'muted small';
    cap.textContent = t('home.demoCap', { q: qText(q), pts: sc(1880, 1895) });
    $('#demo').append(cap);
  }
  $('#home-waiting').textContent = API && HEALTH ? waitingText(HEALTH.waiting || 0) : '';
  $('#home-quick').hidden = !API;
  const groups = store.get('groups', []);
  $('#home-groups').hidden = !API || !groups.length;
  $('#home-groups-list').innerHTML = groups.map(g => `<li><a href="#gruppe-${esc(g.code)}" data-group="${esc(g.code)}">${esc(g.name)}</a><span class="muted">${esc(g.code)}</span></li>`).join('');
  if (API) loadBoard(d, $('#home-board-list'), $('#home-board'), 5);
  $('#quiz-band').hidden = !API;
  const mq = store.get('myQuizzes', []);
  $('#my-quizzes').innerHTML = mq.length ? `<li class="muted small">${esc(t('qz.mine'))}</li>` + mq.slice(0, 6).map(z => `<li><a href="#quiz-${esc(z.code)}" data-quiz="${esc(z.code)}">${esc(z.title)}</a><span class="muted">${z.own ? '★' : esc(z.score != null ? nf(z.score, 0) : '')}</span></li>`).join('') : '';
}
$('#daily-btn').onclick = () => startDaily();
$('#zeit-btn').onclick = () => show('zeit');
$('#archive-btn').onclick = () => show('archive');
$('#train-btn').onclick = () => show('trainsetup');
$('#end-train').onclick = () => show('trainsetup');
$('#home-quick').onclick = () => { if (getName()) mpConnect({ t: 'quick', name: getName(), pid: pid() }); else { show('mp'); $('#mp-err').textContent = t('mp.needName'); $('#mp-name').focus(); } };
document.addEventListener('click', e => { const a = e.target.closest('[data-group]'); if (a) { e.preventDefault(); openGroup(a.dataset.group); } });
document.addEventListener('click', e => { const a = e.target.closest('[data-quiz]'); if (a) { e.preventDefault(); openQuiz(a.dataset.quiz); } });

// ---------------- Solo-Spiel ----------------
const solo = { mode: null, qs: [], idx: 0, score: 0, q: null, joker: false, recent: [], trainHist: [] };
const playTape = new Tape($('#play-tape'), { onChange: () => updReadout() });
const playRead = readout($('#play-readout'), playTape);
const updReadout = () => solo.q && playRead(solo.q, playTape.lo, playTape.hi, solo.joker ? 2 : 1);

function startDaily(d = today()) {
  solo.mode = 'daily'; solo.date = d; solo.qs = dailyQuestions(d);
  solo.ds = store.get('daily.' + d) || { answers: [], joker: false };
  if (solo.ds.answers.length >= 5) return showEnd();
  solo.idx = solo.ds.answers.length; solo.score = sumPts(solo.ds.answers);
  solo.qs.forEach(q => preloadPhoto(q.img));
  show('play'); loadQ();
}
function startTraining() { solo.mode = 'train'; solo.score = 0; solo.trainHist = []; solo.idx = 0; show('play'); loadQ(); }
// Training: Fragen, die schon dran waren, werden dauerhaft gemerkt und erst wiederholt, wenn alle anderen durch sind
// Fragen, die heute oder in den nächsten 60 Tagen im Tagesrätsel oder Zeitstrahl kommen, gibt es im Training nicht
// (Fotos ausgenommen: davon gibt es wenige, sie kehren im Tagesrätsel ohnehin wieder)
const DAILY_AHEAD = 60;
let dailyBlock = { day: null, ids: new Set() };
function blockedForTraining() {
  const d = today(); if (dailyBlock.day === d) return dailyBlock.ids;
  const ids = new Set(), base = Date.parse(d + 'T12:00:00Z');
  for (let i = 0; i <= DAILY_AHEAD; i++) {
    const s = new Date(base + i * 864e5).toISOString().slice(0, 10);
    for (const q of dailyQuestions(s)) if (!q.img) ids.add(q.id);
    if (s >= ZEIT_START) for (const q of timelineEvents(s)) ids.add(q.id);
  }
  return (dailyBlock = { day: d, ids }).ids;
}
function pickTrainQ() {
  const off = new Set(store.get('trainOff', []));
  const block = blockedForTraining();
  let all = [...QUESTIONS, ...COMMUNITY].filter(q => !q.off && !off.has(q.img ? 'foto' : q.cat));
  if (all.some(q => !block.has(q.id))) all = all.filter(q => !block.has(q.id));
  if (!all.length) all = [...QUESTIONS, ...COMMUNITY].filter(q => !q.off);
  let seen = new Set(store.get('trainSeen', []));
  let pool = all.filter(q => !seen.has(q.id) && !solo.recent.includes(q.id));
  if (!pool.length) { store.set('trainSeen', []); seen = new Set(); pool = all.filter(q => !solo.recent.includes(q.id)); }
  return pool[Math.floor(Math.random() * pool.length)];
}
function nextTrainQ() {
  const q = solo.nextTrain && !store.get('trainSeen', []).includes(solo.nextTrain.id) ? solo.nextTrain : pickTrainQ();
  solo.recent = [...solo.recent, q.id].slice(-30);
  const seen = store.get('trainSeen', []); seen.push(q.id); store.set('trainSeen', seen.slice(-2000));
  solo.nextTrain = pickTrainQ();
  preloadPhoto(solo.nextTrain?.img);
  return q;
}
function loadQ() {
  const q = solo.q = solo.mode === 'daily' || solo.mode === 'quiz' ? solo.qs[solo.idx] : nextTrainQ();
  solo.joker = false;
  catChip($('#play-cat'), q); $('#play-q').textContent = qText(q); $('#play-q').dataset.qid = q.id; setPhoto($('#play-photo'), q);
  if (q.community) $('#play-cat').insertAdjacentText('beforeend', ' · ' + t('cm.by', { n: q.by || 'Anonym' }));
  if (q.quiz) { $('#play-cat').textContent = t('qz.label') + ' · ' + solo.quiz.title; $('#play-cat').style.background = '#111'; }
  $('#report-box').hidden = !!q.quiz;
  $('#report-box').open = false; $('#rp-msg').textContent = ''; $('#rp-note').value = '';
  playTape.setQuestion(q); updReadout();
  $('#play-score').textContent = nf(solo.score, 0);
  const jb = $('#joker-btn');
  jb.hidden = !(solo.mode === 'daily' && !solo.ds.joker);
  jb.setAttribute('aria-pressed', 'false');
  $('#play-controls').hidden = false; $('#play-result').hidden = true;
  $$('#play-readout .nud').forEach(b => b.disabled = false);
  renderDots();
}
function renderDots() {
  const box = $('#dots');
  if (solo.mode === 'daily' || solo.mode === 'quiz') box.innerHTML = solo.qs.map((_, i) => { const a = solo.ds.answers[i]; return `<i class="${a ? (a.hit ? 'hit' : 'miss') : i === solo.idx ? 'now' : ''}" title="${esc(t('play.question', { n: i + 1 }))}"></i>`; }).join('');
  box.setAttribute('aria-label', solo.mode === 'train' ? '' : `${(solo.ds?.answers.length || 0)} / ${solo.qs.length}`);
  if (solo.mode === 'daily' || solo.mode === 'quiz') return;
  box.innerHTML = solo.trainHist.slice(-8).map(h => `<i class="${h ? 'hit' : 'miss'}"></i>`).join('') + '<i class="now"></i>';
}
$('#joker-btn').onclick = () => { solo.joker = !solo.joker; $('#joker-btn').setAttribute('aria-pressed', String(solo.joker)); updReadout(); };
$('#lock-btn').onclick = () => lockSolo();
document.addEventListener('keydown', e => { if (e.key === 'Enter' && current === 'play' && !e.target.closest('button,input')) { if (!$('#play-result').hidden) $('#next-btn').click(); else lockSolo(); } });

function lockSolo() {
  if (!$('#play-result').hidden) return;
  const q = solo.q, lo = playTape.lo, hi = playTape.hi;
  const r = scoreRange(q, lo, hi);
  let pts = r.pts;
  if (solo.joker) { pts = r.hit ? r.pts * 2 : JOKER_MISS; bump(r.hit ? 'jokerHits' : 'jokerMisses'); }
  solo.score += pts;
  const h = new Date().getHours(); if (h < 4) store.set('nightOwl', true);
  if (solo.mode !== 'quiz') addRound({ c: q.cat, h: r.hit ? 1 : 0, w: +r.w.toFixed(4), p: r.pts, m: solo.mode === 'daily' ? 'd' : 't', t: Date.now() });
  if (solo.mode === 'quiz') { solo.ds.answers.push({ lo, hi, hit: r.hit, pts }); store.set('quiz.' + solo.quiz.code, solo.ds); }
  else if (solo.mode === 'daily') {
    solo.ds.answers.push({ id: q.id, lo, hi, hit: r.hit, pts, joker: solo.joker, w: r.w });
    if (solo.joker) solo.ds.joker = true;
    store.set('daily.' + solo.date, solo.ds);
    if (solo.ds.answers.length >= 5) {
      if (solo.date === today()) { const days = store.get('days', {}); days[solo.date] = { s: solo.score, g: gridOf(solo.ds.answers), hits: solo.ds.answers.filter(a => a.hit).length }; store.set('days', days); }
      else { const ad = store.get('archDone', []); if (!ad.includes(solo.date)) store.set('archDone', [...ad, solo.date]); }
    }
  } else solo.trainHist.push(r.hit);
  playTape.setLocked(true); playTape.showAnswer(q.a); playTape.el.classList.toggle('great', r.hit && r.w < 0.05);
  $$('#play-readout .nud').forEach(b => b.disabled = true);
  $('#play-controls').hidden = true;
  const res = $('#play-result'); res.hidden = false; res.className = 'result ' + (r.hit ? 'hit' : 'miss');
  const width = r.w < 0.03 ? t('res.thin') : r.w < 0.1 ? t('res.brave') : r.w < 0.25 ? t('res.solid') : t('res.careful');
  $('#res-verdict').textContent = r.hit ? t('res.hit', { w: width }) : (solo.joker ? t('res.jokerMiss') : t('res.miss'));
  countUp($('#res-pts'), pts, { prefix: '+' });
  $('#res-ans').textContent = t('res.answer', { a: withUnit(q, fmtAns(q)), lo: fmtVal(q, lo), hi: withUnit(q, fmtVal(q, hi)) });
  $('#res-fact').textContent = qFact(q);
  $('#play-score').textContent = nf(solo.score, 0);
  const last = (solo.mode === 'daily' && solo.ds.answers.length >= 5) || (solo.mode === 'quiz' && solo.ds.answers.length >= solo.qs.length);
  $('#next-btn').textContent = last ? t('play.toResult') : t('play.next');
  renderDots();
  $('#next-btn').focus({ preventScroll: true });
  checkBadges();
}
$('#next-btn').onclick = () => {
  if (solo.mode === 'quiz') { if (solo.ds.answers.length >= solo.qs.length) return finishQuiz(); solo.idx++; }
  if (solo.mode === 'daily') { if (solo.ds.answers.length >= 5) return showEnd(); solo.idx++; }
  loadQ();
};

// ---------------- Tages-Ergebnis ----------------
function gridOf(ans) { return ans.map(a => a.hit ? (a.w < 0.12 ? '🟩' : '🟨') : '🟥').join('') + (ans.some(a => a.joker) ? (ans.find(a => a.joker).hit ? ' 🔥' : ' 💥') : ''); }
// Serie: ein verpasster Tag pro Kalenderwoche wird überbrückt, zwei verpasste Tage hintereinander nicht
const weekKey = d => { const x = new Date(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return ymd(x); };
function streak() {
  const days = store.get('days', {}); let n = 0; const d = new Date(); const used = new Set();
  if (!days[today()]) d.setDate(d.getDate() - 1);
  for (let guard = 0; guard < 3000; guard++) {
    if (days[ymd(d)]) { n++; d.setDate(d.getDate() - 1); continue; }
    const prev = new Date(d); prev.setDate(prev.getDate() - 1);
    if (n > 0 || days[ymd(prev)]) {
      if (!used.has(weekKey(d)) && days[ymd(prev)]) { used.add(weekKey(d)); d.setDate(d.getDate() - 1); continue; }
    }
    break;
  }
  return n;
}
let cdTimer;
function showEnd() {
  const d = solo.date || today(), ds = store.get('daily.' + d);
  const total = sumPts(ds.answers), no = dayIndex(d) + 1, isToday = d === today();
  show('end');
  $('#end-no').textContent = '#' + no + (isToday ? '' : t('end.archive'));
  countUp($('#end-score'), total, { ms: 900 });
  $('#next-line').hidden = !isToday;
  $('#end-grid').textContent = gridOf(ds.answers);
  const hits = ds.answers.filter(a => a.hit).length;
  $('#end-verdict').textContent = total >= 3500 ? t('end.v1') : total >= 2500 ? t('end.v2') : total >= 1500 ? t('end.v3', { n: hits }) : hits >= 4 ? t('end.v4') : t('end.v5');
  $('#end-recap').innerHTML = ds.answers.map((a, i) => {
    const q = QUESTIONS.find(x => x.id === a.id); const l = toPos(q, a.lo) * 100, h = toPos(q, a.hi) * 100, tp = toPos(q, q.a) * 100;
    return `<li><span class="rq">${esc(qText(q))}</span><span class="rp" style="color:var(${a.hit ? '--green' : '--red'})">${a.pts > 0 ? '+' : ''}${nf(a.pts, 0)}${a.joker ? ' · ' + esc(t('play.joker')) : ''}</span>
      <div class="mini"><i style="left:${l}%;width:max(3px,${h - l}%)"></i><u style="left:${tp}%"></u></div>
      <span class="rd">${esc(t('end.you', { a: withUnit(q, fmtAns(q)), lo: fmtVal(q, a.lo), hi: withUnit(q, fmtVal(q, a.hi)) }))}<span class="qh" data-i="${i}"></span></span></li>`;
  }).join('');
  const url = /^https?:$/.test(location.protocol) ? '\n' + location.origin + location.pathname : '';
  solo.share = `${t('share.text', { no, s: nf(total, 0) })}\n${gridOf(ds.answers)}${url}`;
  $('#share-fallback').hidden = true; $('#share-msg').textContent = '';
  clearInterval(cdTimer);
  const tick = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s = Math.max(0, Math.floor((m - n) / 1000)); $('#countdown').textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`; if (current !== 'end') clearInterval(cdTimer); };
  tick(); cdTimer = setInterval(tick, 1000);
  renderDuel(d, ds);
  renderPush();
  $('#end-board').hidden = !API || !isToday;
  if (API && isToday) {
    $('#name-input').value = getName();
    $('#end-hist').innerHTML = ''; $('#rankline').textContent = '';
    if (getName()) submitScore(d); else loadBoard(d, $('#end-board-list'), null, 20);
  }
  checkBadges();
}
$('#share-btn').onclick = async () => {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text: solo.share }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(solo.share); $('#share-msg').textContent = t('end.copied'); }
  catch { const ta = $('#share-fallback'); ta.hidden = false; ta.value = solo.share; ta.select(); $('#share-msg').textContent = t('end.copyFail'); }
};
async function shareImage() {
  const d = solo.date || today(), ds = store.get('daily.' + d); if (!ds) return;
  try { await document.fonts.ready; } catch {}
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), Y = '#ffd400', R = '#e4002b';
  x.fillStyle = '#111'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff'; x.font = '800 92px "Barlow Condensed", sans-serif'; x.fillText('Spanne', 70, 150);
  x.fillStyle = '#aaa'; x.font = '600 40px Barlow, sans-serif'; x.fillText(`#${dayIndex(d) + 1} · ${fmtDate(d, { day: 'numeric', month: 'long', year: 'numeric' })}`, 72, 210);
  const total = sumPts(ds.answers);
  x.fillStyle = Y; x.font = '800 210px "Barlow Condensed", sans-serif'; x.fillText(nf(total, 0), 66, 420);
  x.fillStyle = '#fff'; x.font = '600 44px Barlow, sans-serif'; x.fillText(t('img.points'), 76, 480);
  ds.answers.forEach((a, i) => {
    const q = QUESTIONS.find(z => z.id === a.id); if (!q) return;
    const top = 550 + i * 128, L = 70, TW = W - 140;
    x.fillStyle = '#ddd'; x.font = '600 36px Barlow, sans-serif'; x.fillText(catText(q.cat, CATS[q.cat].label), L, top);
    x.textAlign = 'right'; x.fillStyle = a.hit ? '#3ccf91' : '#ff4d5e'; x.font = '800 46px "Barlow Condensed", sans-serif';
    x.fillText((a.pts > 0 ? '+' : '') + nf(a.pts, 0) + (a.joker ? ' J' : ''), W - 70, top); x.textAlign = 'left';
    const ty = top + 22, th = 54;
    x.fillStyle = '#6b5a00'; x.fillRect(L, ty, TW, th);
    for (let k = 0; k <= 20; k++) { x.fillStyle = '#111'; x.fillRect(L + k * TW / 20, ty, 3, k % 5 ? 14 : 26); }
    const p0 = toPos(q, a.lo), p1 = toPos(q, a.hi), pa = toPos(q, q.a);
    x.fillStyle = Y; x.fillRect(L + p0 * TW, ty, Math.max(6, (p1 - p0) * TW), th);
    x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(L + p0 * TW, ty - 4, Math.max(6, (p1 - p0) * TW), th + 8);
    x.fillStyle = R; x.fillRect(L + pa * TW - 4, ty - 14, 8, th + 28);
  });
  x.fillStyle = Y; x.font = '800 60px "Barlow Condensed", sans-serif'; x.fillText(t('img.cta'), 70, H - 110);
  x.fillStyle = '#aaa'; x.font = '600 36px Barlow, sans-serif'; x.fillText(location.host || 'spanne', 70, H - 60);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], `spanne-${dayIndex(d) + 1}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: solo.share }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  $('#share-msg').textContent = t('sh.imgSaved');
}
$('#share-img-btn').onclick = () => shareImage();

// ---------- Herausforderung ----------
const b64e = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));
function duelLink(d) {
  const ds = store.get('daily.' + d);
  return `${location.origin}${location.pathname}#duell-${b64e({ d, n: getName() || '?', a: ds.answers.map(a => [a.lo, a.hi, a.joker ? 1 : 0]) })}`;
}
function duelScore(duel) {
  const qs = dailyQuestions(duel.d);
  return duel.a.map((r, i) => { const q = qs[i], res = scoreRange(q, r[0], r[1]); return r[2] ? (res.hit ? res.pts * 2 : JOKER_MISS) : res.pts; });
}
function parseDuel(code) {
  try {
    const o = b64d(code);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o.d) || !Array.isArray(o.a) || o.a.length !== 5 || !o.a.every(r => Array.isArray(r) && r.slice(0, 2).every(Number.isFinite))) return null;
    if (dayIndex(o.d) < 0) return null;
    return { d: o.d, n: String(o.n || '?').slice(0, 16), a: o.a.map(r => [Number(r[0]), Number(r[1]), r[2] ? 1 : 0]) };
  } catch { return null; }
}
function openDuel(code) {
  const duel = parseDuel(code);
  if (!duel) { show('home'); toast(t('du.bad')); return; }
  if (duel.d > today()) duel.d = today();
  store.set('duel', duel);
  const ds = store.get('daily.' + duel.d);
  if (ds?.answers.length >= 5) { solo.date = duel.d; showEnd(); return; }
  show('duel');
  $('#duel-intro').textContent = t('du.intro', { n: duel.n, no: dayIndex(duel.d) + 1, s: nf(duelScore(duel).reduce((a, b) => a + b, 0), 0) });
}
$('#duel-play').onclick = () => { const duel = store.get('duel'); if (duel) startDaily(duel.d); };
function renderDuel(d, ds) {
  const box = $('#end-duel'), duel = store.get('duel');
  if (!duel || duel.d !== d) { box.hidden = true; return; }
  const theirs = duelScore(duel), mineT = sumPts(ds.answers), theirT = theirs.reduce((a, b) => a + b, 0);
  const qs = dailyQuestions(d);
  const verdict = mineT > theirT ? t('du.win') : mineT < theirT ? t('du.lose', { n: duel.n }) : t('du.tie');
  box.hidden = false;
  box.innerHTML = `<h3>${esc(t('du.vs', { n: duel.n }))}: ${nf(mineT, 0)} : ${nf(theirT, 0)}</h3><p class="duel-v ${mineT >= theirT ? 'win' : 'lose'}">${esc(verdict)}</p>
    <table class="duelt"><thead><tr><th></th><th>${esc(t('du.you'))}</th><th>${esc(duel.n)}</th></tr></thead><tbody>${qs.map((q, i) => {
      const m = ds.answers[i]?.pts ?? 0, o = theirs[i];
      return `<tr><td>${esc(qText(q))}</td><td class="${m > o ? 'w' : ''}">${nf(m, 0)}</td><td class="${o > m ? 'w' : ''}">${nf(o, 0)}</td></tr>`;
    }).join('')}</tbody></table>`;
}
$('#duel-btn').onclick = async () => {
  const d = solo.date || today(), ds = store.get('daily.' + d); if (!ds) return;
  const link = duelLink(d), text = t('sh.duelText', { s: nf(sumPts(ds.answers), 0), no: dayIndex(d) + 1 });
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url: link }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + '\n' + link); $('#share-msg').textContent = t('sh.duelCopied'); }
  catch { const ta = $('#share-fallback'); ta.hidden = false; ta.value = text + '\n' + link; ta.select(); }
};

// ---------- Push-Erinnerung ----------
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const urlB64 = b => { const p = '='.repeat((4 - b.length % 4) % 4), r = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(ch => ch.charCodeAt(0))); };
async function pushState() {
  if (!API || !location.protocol.startsWith('http')) return 'hidden';
  if (!pushSupported()) return isIOS() && !standalone() ? 'ios' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  try { const reg = await navigator.serviceWorker.getRegistration(); const sub = await reg?.pushManager.getSubscription(); return sub ? 'on' : 'off'; } catch { return 'off'; }
}
async function renderPush() {
  const st = await pushState();
  $$('[data-push]').forEach(p => {
    p.hidden = st === 'hidden';
    const msg = p.querySelector('.pmsg'), btn = p.querySelector('.ptoggle');
    msg.textContent = st === 'on' ? t('pu.active') : st === 'ios' ? t('pu.ios') : st === 'denied' ? t('pu.denied') : st === 'unsupported' ? t('pu.unsupported') : '';
    btn.hidden = !(st === 'on' || st === 'off');
    btn.textContent = st === 'on' ? t('pu.off') : t('pu.on');
    btn.className = 'btn ptoggle' + (st === 'off' ? ' primary' : '');
  });
}
async function togglePush() {
  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    const cur = await reg.pushManager.getSubscription();
    if (cur) { await api('api/push/unsubscribe', { endpoint: cur.endpoint }).catch(() => {}); await cur.unsubscribe(); }
    else {
      if (await Notification.requestPermission() !== 'granted') return renderPush();
      const { key } = await api('api/push/key');
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(key) });
      await api('api/push/subscribe', { sub: sub.toJSON(), pid: pid(), lang: LANG });
    }
  } catch { $$('[data-push] .pmsg').forEach(m => m.textContent = t('pu.error')); return; }
  renderPush();
}
$$('[data-push] .ptoggle').forEach(b => b.onclick = () => togglePush());

// ---------- Frage melden ----------
$('#report-form').addEventListener('submit', async e => {
  e.preventDefault();
  if (!API || !solo.q) { $('#rp-msg').textContent = t('rp.error'); return; }
  try { await api('api/report', { qid: solo.q.id, reason: $('#rp-reason').value, note: $('#rp-note').value, pid: pid(), lang: LANG }); $('#rp-msg').textContent = t('rp.thanks'); $('#rp-note').value = ''; }
  catch { $('#rp-msg').textContent = t('rp.error'); }
});

// ---------- Frage einreichen ----------
function renderSubmit() {
  $('#sb-offline').hidden = API; $('#sb-form').hidden = !API;
  $('#sb-cat').innerHTML = `<option value="" disabled selected>–</option>` + CAT_ALL.map(c => `<option value="${c}">${esc(catText(c, CATS[c].label))}</option>`).join('');
  $('#sb-name').value = getName(); $('#sb-msg').textContent = '';
}
$('#sb-form').addEventListener('submit', async e => {
  e.preventDefault();
  const q = $('#sb-q').value.trim(), a = $('#sb-a').value.trim();
  if (q.length < 10 || !a || !$('#sb-cat').value) { $('#sb-msg').textContent = t('sb.error'); return; }
  const name = setName($('#sb-name').value) || 'Anonym';
  try {
    await api('api/submit', { pid: pid(), name, cat: $('#sb-cat').value, q, a, unit: $('#sb-unit').value, fact: $('#sb-fact').value, source: $('#sb-source').value });
    $('#sb-msg').textContent = t('sb.thanks'); ['#sb-q', '#sb-a', '#sb-unit', '#sb-fact', '#sb-source'].forEach(id => $(id).value = '');
  } catch (err) { $('#sb-msg').textContent = err.status === 429 ? t('sb.limit') : t('sb.error'); }
});

$('#name-form').addEventListener('submit', e => { e.preventDefault(); if (setName($('#name-input').value)) submitScore(solo.date || today()); });
async function submitScore(date) {
  const ds = store.get('daily.' + date); if (!ds) return;
  try {
    const b = await api('api/score', { date, pid: pid(), name: getName() || 'Anonym', grid: gridOf(ds.answers), answers: ds.answers.map(a => ({ id: a.id, lo: a.lo, hi: a.hi, joker: !!a.joker })) });
    store.set('sent.' + date, true);
    renderBoard(b, $('#end-board-list'), sumPts(ds.answers));
  } catch {}
}
async function loadBoard(date, list, wrap, n) {
  try {
    const b = await api(`api/leaderboard?date=${date}&pid=${encodeURIComponent(pid())}`);
    if (wrap) wrap.hidden = !b.count;
    const ds = store.get('daily.' + date);
    renderBoard(b, list, ds?.answers.length >= 5 ? sumPts(ds.answers) : null, n);
  } catch {}
}
function renderBoard(b, list, mine, n = 20) {
  list.innerHTML = b.top.slice(0, n).map(e => `<li class="${e.me ? 'me' : ''}"><span>${esc(e.name)}</span><span class="g">${esc(e.grid || '')}</span><span class="s">${nf(e.score, 0)}</span></li>`).join('') || `<li><span class="muted">${esc(t('board.empty'))}</span></li>`;
  if (list.id === 'end-board-list' && mine != null && b.all?.length) {
    const rank = 1 + b.all.filter(s => s > mine).length;
    const better = Math.round(100 * b.all.filter(s => s < mine).length / Math.max(1, b.all.length - 1));
    $('#rankline').textContent = b.all.length > 1 ? t('end.rank', { r: rank, n: b.all.length }) + (better > 0 ? t('end.better', { p: better }) : '') : t('end.first');
    renderHist(b.all, mine);
    if (b.qn >= 3) $$('#end-recap .qh').forEach(el => { const v = b.qhit?.[el.dataset.i]; if (v != null) el.textContent = t('end.qhit', { p: nf(v * 100, 0) }); });
  }
}
function renderHist(all, mine) {
  const edges = [-Infinity, 0, 500, 1000, 1500, 2000, 2500, 3000, 3500, Infinity];
  const labels = ['< 0', '0', nf(500, 0), nf(1000, 0), nf(1500, 0), nf(2000, 0), nf(2500, 0), nf(3000, 0), nf(3500, 0) + '+'];
  const bins = labels.map((_, i) => all.filter(s => s >= edges[i] && s < edges[i + 1]).length);
  const max = Math.max(1, ...bins), my = edges.findIndex((e, i) => mine >= e && mine < edges[i + 1]);
  $('#end-hist').innerHTML = all.length < 2 ? '' : `<p class="muted small">${esc(t('end.hist'))}</p><div class="hist">${bins.map((n, i) =>
    `<div class="hb${i === my ? ' me' : ''}"><span class="hn">${n || ''}</span><i style="height:${Math.max(n ? 6 : 2, n / max * 100)}%"></i><span class="hl">${labels[i]}</span></div>`).join('')}</div>`;
}

// ---------------- Archiv ----------------
function renderArchive() {
  const n = dayIndex(today()), days = [];
  for (let k = 1; k <= n; k++) { const d = new Date(); d.setDate(d.getDate() - k); days.push(ymd(d)); }
  $('#archive-list').innerHTML = days.length ? days.map(d => {
    const ds = store.get('daily.' + d), done = ds?.answers.length >= 5;
    return `<li><button class="arch${done ? ' done' : ''}" data-d="${d}"><b>#${dayIndex(d) + 1}</b><span>${esc(fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' }))}</span><em>${done ? esc(t('arch.pts', { n: nf(sumPts(ds.answers), 0) })) : ds?.answers.length ? esc(t('arch.started')) : esc(t('arch.open'))}</em></button></li>`;
  }).join('') : `<li class="muted">${esc(t('arch.none'))}</li>`;
}
$('#archive-list').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) startDaily(b.dataset.d); });

// ---------------- Ligen ----------------
let lgPeriod = 'today';
function renderLeagues() {
  $('#lg-offline').hidden = API; $('#lg-online').hidden = !API;
  if (!API) return;
  $('#lg-name').value = getName();
  $$('#lg-tabs button').forEach(b => b.classList.toggle('on', b.dataset.p === lgPeriod));
  loadRanking();
  const groups = store.get('groups', []);
  $('#lg-groups').innerHTML = groups.length ? groups.map(g => `<li><a href="#gruppe-${esc(g.code)}" data-group="${esc(g.code)}">${esc(g.name)}</a><span class="muted">${esc(g.code)}</span></li>`).join('') : `<li class="muted">${esc(t('lg.noGroups'))}</li>`;
}
$$('#lg-tabs button').forEach(b => b.onclick = () => { lgPeriod = b.dataset.p; renderLeagues(); });
async function loadRanking() {
  const d = today(), list = $('#lg-list'), me = $('#lg-me'), per = $('#lg-period');
  list.innerHTML = ''; me.textContent = ''; per.textContent = '';
  $('#lg-lastmonth').hidden = true;
  try {
    if (lgPeriod === 'today') {
      const b = await api(`api/leaderboard?date=${d}&pid=${encodeURIComponent(pid())}`);
      per.textContent = fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' });
      renderBoard(b, list, null, 50);
      const mine = b.top.findIndex(e => e.me);
      me.textContent = mine >= 0 ? t('lg.you', { r: mine + 1, t: nf(b.top[mine].score, 0) }) : t('lg.notYet');
    } else {
      const b = await api(`api/ranking?period=${lgPeriod}&date=${d}&pid=${encodeURIComponent(pid())}`);
      per.textContent = t('lg.period', { from: fmtDate(b.from, { day: 'numeric', month: 'short' }), to: fmtDate(b.to, { day: 'numeric', month: 'short' }) });
      list.innerHTML = b.top.map(e => `<li class="${e.me ? 'me' : ''}"><span>${esc(e.name)}</span><span class="g">${esc(e.days === 1 ? t('lg.day1') : t('lg.days', { n: e.days }))}</span><span class="s">${nf(e.total, 0)}</span></li>`).join('') || `<li><span class="muted">${esc(t('board.empty'))}</span></li>`;
      me.textContent = b.me ? t('lg.you', { r: b.me.rank, t: nf(b.me.total, 0) }) : t('lg.notYet');
      const lm = $('#lg-lastmonth');
      lm.hidden = !(lgPeriod === 'month' && b.lastMonth);
      if (!lm.hidden) {
        lm.textContent = t('lg.lastMonth', { m: fmtDate(b.lastMonth.from, { month: 'long' }) }) + ': ' + b.lastMonth.top.map((e, i) => `${['🥇', '🥈', '🥉'][i]} ${e.name} (${nf(e.total, 0)})`).join('   ');
        if (b.lastMonth.top[0]?.me) { const k = 'monthWon.' + b.lastMonth.from; if (!store.get(k)) { store.set(k, true); bump('monthWins'); checkBadges(); } }
      }
    }
  } catch { list.innerHTML = `<li><span class="muted">${esc(t('lg.error'))}</span></li>`; }
}
function needName(input, errEl) { const n = setName(input.value); if (!n) { errEl.textContent = t('lg.needName'); input.focus(); } return n; }
function rememberGroup(code, name) { const gs = store.get('groups', []).filter(g => g.code !== code); gs.unshift({ code, name }); store.set('groups', gs.slice(0, 20)); checkBadges(); }
$('#lg-create-form').addEventListener('submit', async e => {
  e.preventDefault(); $('#lg-err').textContent = '';
  const n = needName($('#lg-name'), $('#lg-err')); if (!n) return;
  const gname = $('#lg-gname').value.trim(); if (!gname) { $('#lg-gname').focus(); return; }
  try { const r = await api('api/group', { action: 'create', name: gname, pid: pid(), pname: n }); rememberGroup(r.code, gname); $('#lg-gname').value = ''; openGroup(r.code); }
  catch { $('#lg-err').textContent = t('lg.error'); }
});
$('#lg-join-form').addEventListener('submit', async e => {
  e.preventDefault(); $('#lg-err').textContent = '';
  const n = needName($('#lg-name'), $('#lg-err')); if (!n) return;
  const code = $('#lg-code').value.trim().toUpperCase(); if (code.length !== 6) { $('#lg-code').focus(); return; }
  await joinGroup(code, n, $('#lg-err'));
});
async function joinGroup(code, n, errEl) {
  try { await api('api/group', { action: 'join', code, pid: pid(), pname: n }); await syncScore(); const v = await api(`api/group?code=${code}&date=${today()}&pid=${encodeURIComponent(pid())}`); rememberGroup(code, v.name); openGroup(code); }
  catch (e) { errEl.textContent = e.code === 'group' ? t('lg.notFound') : e.code === 'full' ? t('lg.full') : t('lg.error'); }
}

// ---------------- Gruppe ----------------
let grCode = null, grLeaveArm = false;
async function openGroup(code) {
  grCode = code; show('group');
  history.replaceState(null, '', '#gruppe-' + code);
  $('#gr-code').textContent = code; $('#gr-name').textContent = ''; $('#gr-table').innerHTML = ''; $('#gr-err').textContent = ''; $('#gr-invite-msg').textContent = '';
  $('#gr-name-in').value = getName();
  try {
    const v = await api(`api/group?code=${code}&date=${today()}&pid=${encodeURIComponent(pid())}`);
    $('#gr-name').textContent = v.name;
    if (v.isMember) rememberGroup(code, v.name);
    $('#gr-join').hidden = v.isMember;
    const ds = store.get('daily.' + today());
    $('#gr-today').hidden = !v.isMember || ds?.answers.length >= 5;
    $('#gr-period').textContent = t('lg.period', { from: fmtDate(v.from, { day: 'numeric', month: 'short' }), to: fmtDate(v.to, { day: 'numeric', month: 'short' }) });
    const wd = t('wd'), ti = v.days.indexOf(today());
    $('#gr-table').innerHTML = `<thead><tr><th>${esc(t('gr.member'))}</th>${wd.map((w, i) => `<th class="${i === ti ? 'now' : ''}">${w}</th>`).join('')}<th>${esc(t('gr.total'))}</th></tr></thead><tbody>${
      v.members.map((m, r) => `<tr class="${m.me ? 'me' : ''}"><td><b class="rk">${r + 1}</b> ${esc(m.name)}</td>${m.days.map((s, i) => `<td class="${i === ti ? 'now' : ''}">${s == null ? '<span class="muted">–</span>' : nf(s, 0)}</td>`).join('')}<td class="tot">${nf(m.total, 0)}</td></tr>`).join('')}</tbody>`;
    $('#gr-last').textContent = v.lastWinner ? t('gr.lastWinner', { n: v.lastWinner.name, t: nf(v.lastWinner.total, 0) }) : '';
    $('#gr-leave').hidden = !v.isMember;
  } catch (e) {
    $('#gr-name').textContent = e.code === 'group' ? t('lg.notFound') : t('lg.error');
    $('#gr-join').hidden = true; $('#gr-today').hidden = true; $('#gr-leave').hidden = true;
    if (e.code === 'group') store.set('groups', store.get('groups', []).filter(g => g.code !== code));
  }
}
$('#gr-join-btn').onclick = () => { const n = needName($('#gr-name-in'), $('#gr-err')); if (n) joinGroup(grCode, n, $('#gr-err')); };
$('#gr-play').onclick = () => startDaily();
$('#gr-invite').onclick = async () => {
  const link = `${location.origin}${location.pathname}#gruppe-${grCode}`;
  try { await navigator.clipboard.writeText(link); $('#gr-invite-msg').textContent = t('gr.copied'); } catch { $('#gr-invite-msg').textContent = link; }
};
$('#gr-leave').onclick = async () => {
  if (!grLeaveArm) { grLeaveArm = true; $('#gr-leave').textContent = t('gr.leaveConfirm'); setTimeout(() => { grLeaveArm = false; $('#gr-leave').textContent = t('gr.leave'); }, 4000); return; }
  grLeaveArm = false; $('#gr-leave').textContent = t('gr.leave');
  try { await api('api/group', { action: 'leave', code: grCode, pid: pid() }); } catch {}
  store.set('groups', store.get('groups', []).filter(g => g.code !== grCode));
  show('leagues');
};

// ---------------- Profil ----------------
const TYPES = { none: { w: [0.35, 0.65], hit: true }, scared: { w: [0.15, 0.85], hit: true }, bluff: { w: [0.44, 0.5], hit: false }, sniper: { w: [0.42, 0.54], hit: true }, oracle: { w: [0.46, 0.52], hit: true }, surveyor: { w: [0.32, 0.62], hit: true } };
function typeIcon(T) {
  const [a, b] = T.w;
  return `<svg viewBox="0 0 84 84" aria-hidden="true"><rect x="2" y="30" width="80" height="26" rx="4" fill="#111"/><rect x="5" y="33" width="74" height="20" rx="2" fill="#ffd400"/>
    ${[...Array(9)].map((_, i) => `<line x1="${10 + i * 8}" x2="${10 + i * 8}" y1="33" y2="${i % 2 ? 40 : 45}" stroke="#111" stroke-width="1.5"/>`).join('')}
    <rect x="${5 + a * 74}" y="22" width="5" height="40" rx="2" fill="#111"/><rect x="${5 + b * 74 - 5}" y="22" width="5" height="40" rx="2" fill="#111"/>
    <line x1="${5 + (T.hit ? (a + b) / 2 : b + 0.22) * 74}" x2="${5 + (T.hit ? (a + b) / 2 : b + 0.22) * 74}" y1="14" y2="66" stroke="#e4002b" stroke-width="4"/></svg>`;
}
function renderProfile() {
  const R = store.get('rounds', []), days = store.get('days', {});
  const n = R.length, hits = R.filter(r => r.h).length, hr = n ? hits / n : 0;
  const aw = n ? R.reduce((s, r) => s + r.w, 0) / n : 0, ap = n ? R.reduce((s, r) => s + (r.h ? r.p : 0), 0) / n : 0;
  let key = 'none';
  if (n >= 8) key = hr >= 0.85 ? (aw < 0.12 ? 'oracle' : 'scared') : hr < 0.5 ? 'bluff' : ap >= 450 ? 'sniper' : 'surveyor';
  const tip = n >= 8 ? t('pr.tip', { h: nf(hr * 100, 0), w: nf(aw * 100, 0) }) : '';
  $('#ptype').innerHTML = `${typeIcon(TYPES[key])}<div><h3>${esc(t(`type.${key}.t`))}</h3><p>${esc(t(`type.${key}.d`) + tip)}</p></div>`;
  const best = Math.max(0, ...Object.values(days).map(d => d.s));
  const stats = [[nf(n, 0), 'pr.s.rounds'], [n ? nf(hr * 100, 0) + ' %' : '–', 'pr.s.hit'], [n ? nf(aw * 100, 0) + ' %' : '–', 'pr.s.width'], [n ? nf(ap, 0) : '–', 'pr.s.pts'], [best ? nf(best, 0) : '–', 'pr.s.best'], [streak(), 'pr.s.streak2']];
  $('#pstats').innerHTML = stats.map(([v, l]) => `<div class="stat"><b>${v}</b><span>${esc(t(l))}</span></div>`).join('');
  const got = store.get('badges', {});
  $('#pbadge-count').textContent = t('pr.badgesCount', { n: BADGES.filter(b => got[b]).length, m: BADGES.length });
  $('#pbadges').innerHTML = BADGES.map(b => `<div class="badge${got[b] ? ' on' : ''}" title="${esc(t(`b.${b}.d`))}"><i>${esc(BADGE_ICON[b])}</i><b>${esc(t(`b.${b}.t`))}</b><span>${esc(t(`b.${b}.d`))}</span></div>`).join('');
  $('#pcats').innerHTML = ALL_CATS.map(c => {
    const rs = R.filter(r => r.c === c), h = rs.filter(r => r.h).length, p = rs.length ? h / rs.length : 0;
    return `<div class="cbar"><span>${esc(catText(c, CATS[c].label))}</span><span class="bar"><i style="width:${p * 100}%;background:${CATS[c].color}"></i></span><span class="v">${rs.length ? nf(p * 100, 0) + ' %' : '–'}</span></div>`;
  }).join('') + `<p class="muted small" style="margin-top:10px">${esc(t('pr.ideal'))}</p>`;
  const dk = Object.keys(days).sort().slice(-14);
  $('#pdays').innerHTML = dk.length ? `<div class="days">${dk.map(k => { const s = days[k].s; const a = Math.max(.15, Math.min(1, s / 4000)); return `<div class="day"><b style="background:color-mix(in srgb,var(--tape) ${a * 100}%,var(--line))">${nf(s, 0)}</b>${esc(fmtDate(k, { day: 'numeric', month: 'numeric' }))}</div>`; }).join('')}</div>` : `<p class="muted">${esc(t('pr.noDays'))}</p>`;
  drawScatter(R.slice(-150));
}
let scatterRO;
function drawScatter(R) {
  const s = $('#pfig');
  const draw = () => {
    const W = s.clientWidth, H = s.clientHeight; if (!W) return;
    const m = { l: 40, r: 24, t: 12, b: 30 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const X = w => m.l + Math.sqrt(Math.min(1, w)) * iw, Y = p => m.t + ih - p / 1000 * ih;
    let curve = ''; for (let i = 0; i <= 40; i++) { const w = (i / 40) ** 2; curve += `${i ? 'L' : 'M'}${X(w).toFixed(1)},${Y(1000 * (1 - w) ** 3).toFixed(1)}`; }
    const ticks = [0, .05, .2, .5, 1].map(w => `<line x1="${X(w)}" x2="${X(w)}" y1="${m.t}" y2="${m.t + ih}" stroke="var(--line)"/><text x="${X(w)}" y="${H - 8}" text-anchor="middle">${w * 100} %</text>`).join('');
    const yt = [0, 500, 1000].map(p => `<text x="${m.l - 6}" y="${Y(p) + 4}" text-anchor="end">${nf(p, 0)}</text>`).join('');
    const dots = R.map((r, i) => `<circle cx="${X(r.w).toFixed(1)}" cy="${(r.h ? Y(r.p) : Y(0) - 3 - (i % 4) * 3).toFixed(1)}" r="4.5" fill="${r.h ? 'var(--ink)' : 'var(--red)'}" fill-opacity=".75"/>`).join('');
    s.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${ticks}${yt}<path d="${curve}" fill="none" stroke="#e0b800" stroke-width="3"/>${dots}${R.length ? '' : `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">${esc(t('pr.noRounds'))}</text>`}</svg>`;
  };
  scatterRO?.disconnect(); scatterRO = new ResizeObserver(draw); scatterRO.observe(s); draw();
}
let resetArm = false;
$('#reset-profile').onclick = () => {
  if (!resetArm) { resetArm = true; $('#reset-msg').textContent = t('pr.resetConfirm'); setTimeout(() => { resetArm = false; $('#reset-msg').textContent = ''; }, 4000); return; }
  const keep = ['spanne.pid', 'spanne.name', 'spanne.lang', 'spanne.groups'];
  try { Object.keys(localStorage).filter(k => k.startsWith('spanne.') && !keep.includes(k)).forEach(k => localStorage.removeItem(k)); } catch {}
  resetArm = false; $('#reset-msg').textContent = t('pr.resetDone'); renderProfile();
};

// Alle Daten zur eigenen Spieler-Kennung auf dem Server löschen
let forgetArm = false;
$('#forget-btn').onclick = async () => {
  if (!forgetArm) { forgetArm = true; $('#reset-msg').textContent = t('pr.forgetConfirm'); setTimeout(() => { forgetArm = false; }, 5000); return; }
  forgetArm = false;
  try {
    try { const reg = await navigator.serviceWorker?.getRegistration(); const sub = await reg?.pushManager.getSubscription(); await sub?.unsubscribe(); } catch {}
    await api('api/forget', { pid: pid() });
    store.set('groups', []); Object.keys(localStorage).filter(k => k.startsWith('spanne.sent.')).forEach(k => localStorage.removeItem(k));
    $('#reset-msg').textContent = t('pr.forgetDone'); renderPush();
  } catch { $('#reset-msg').textContent = t('pr.forgetErr'); }
};

// ---------------- Training: Kategorien wählen ----------------
const TRAIN_CATS = () => [...CAT_ALL, 'foto'].filter(c => QUESTIONS.some(q => (q.img ? 'foto' : q.cat) === c));
function renderTrainSetup() {
  const off = new Set(store.get('trainOff', []));
  $('#tr-grid').innerHTML = TRAIN_CATS().map(c => {
    const n = QUESTIONS.filter(q => (q.img ? 'foto' : q.cat) === c && !q.off).length;
    return `<button class="tr-cat" data-c="${c}" aria-pressed="${!off.has(c)}"><span class="ci" style="background:${CATS[c].color}">${catIcon(c)}</span><b>${esc(catText(c, CATS[c].label))}</b><span class="n">${esc(t('tr.count', { n }))}</span></button>`;
  }).join('');
  $('#tr-err').textContent = '';
}
const saveTrainOff = () => store.set('trainOff', $$('#tr-grid .tr-cat').filter(b => b.getAttribute('aria-pressed') === 'false').map(b => b.dataset.c));
$('#tr-grid').addEventListener('click', e => { const b = e.target.closest('.tr-cat'); if (!b) return; b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); saveTrainOff(); $('#tr-err').textContent = ''; });
$('#tr-all').onclick = () => { $$('#tr-grid .tr-cat').forEach(b => b.setAttribute('aria-pressed', 'true')); saveTrainOff(); };
$('#tr-none').onclick = () => { $$('#tr-grid .tr-cat').forEach(b => b.setAttribute('aria-pressed', 'false')); saveTrainOff(); };
$('#tr-start').onclick = () => {
  if (!$$('#tr-grid .tr-cat').some(b => b.getAttribute('aria-pressed') === 'true')) { $('#tr-err').textContent = t('tr.empty'); return; }
  solo.nextTrain = null; startTraining();
};

// ---------------- Zeitstrahl ----------------
const zs = { date: null, events: [], order: [] };
function renderZeit() {
  const d = today(); zs.date = d; zs.events = timelineEvents(d);
  $('#zs-no').textContent = '#' + zeitNo(d);
  const saved = store.get('zeit.' + d);
  zs.order = saved?.order || zs.events.map(q => q.id);
  if (saved) return showZeitResult(saved, false);
  $('#zs-howto').hidden = false; $('#zs-controls').hidden = false; $('#zs-res').hidden = true; $('#zs-head').hidden = true;
  drawZeitList();
}
const zsById = id => zs.events.find(q => q.id === id);
function drawZeitList(marks) {
  $('#zs-list').innerHTML = zs.order.map((id, i) => {
    const q = zsById(id);
    const tail = marks ? `<span class="yr">${esc(fmtVal(q, q.a))}</span>` : `<span class="zs-btns"><button class="nud" data-mv="-1" aria-label="${esc(t('zs.up'))}"${i === 0 ? ' disabled' : ''}>↑</button><button class="nud" data-mv="1" aria-label="${esc(t('zs.down'))}"${i === zs.order.length - 1 ? ' disabled' : ''}>↓</button></span>`;
    return `<li class="zs-item${marks ? ' m' + marks[i] : ''}" data-id="${id}">${marks ? '<span></span>' : `<button class="zs-handle" aria-label="${esc(t('zs.drag'))}">⠿</button>`}<span class="zs-pos">${i + 1}</span><span class="zs-text">${esc(qText(q))}</span>${tail}</li>`;
  }).join('');
}
$('#zs-list').addEventListener('click', e => {
  const b = e.target.closest('[data-mv]'); if (!b) return;
  const id = Number(b.closest('.zs-item').dataset.id), i = zs.order.indexOf(id), j = i + Number(b.dataset.mv);
  if (j < 0 || j >= zs.order.length) return;
  [zs.order[i], zs.order[j]] = [zs.order[j], zs.order[i]]; drawZeitList();
  $(`#zs-list [data-id="${id}"] [data-mv="${b.dataset.mv}"]`)?.focus();
});
// Ziehen am Griff (Maus und Finger)
let zsDrag = null;
$('#zs-list').addEventListener('pointerdown', e => {
  const h = e.target.closest('.zs-handle'); if (!h) return;
  e.preventDefault(); const li = h.closest('.zs-item');
  zsDrag = { li, id: Number(li.dataset.id), y0: e.clientY }; li.classList.add('dragging'); h.setPointerCapture(e.pointerId);
});
$('#zs-list').addEventListener('pointermove', e => {
  if (!zsDrag) return;
  const { li } = zsDrag; li.style.transform = `translateY(${e.clientY - zsDrag.y0}px)`;
  const items = $$('#zs-list .zs-item').filter(x => x !== li);
  const mid = e.clientY; let idx = items.findIndex(x => { const r = x.getBoundingClientRect(); return mid < r.top + r.height / 2; });
  if (idx < 0) idx = items.length;
  const cur = zs.order.indexOf(zsDrag.id);
  if (idx !== cur) {
    zs.order.splice(cur, 1); zs.order.splice(idx, 0, zsDrag.id);
    const before = li.getBoundingClientRect().top; drawZeitList();
    zsDrag.li = $(`#zs-list [data-id="${zsDrag.id}"]`); zsDrag.li.classList.add('dragging');
    zsDrag.y0 += zsDrag.li.getBoundingClientRect().top - before; zsDrag.li.style.transform = `translateY(${e.clientY - zsDrag.y0}px)`;
  }
});
const zsEnd = () => { if (!zsDrag) return; zsDrag.li.style.transform = ''; zsDrag = null; drawZeitList(); };
$('#zs-list').addEventListener('pointerup', zsEnd); $('#zs-list').addEventListener('pointercancel', zsEnd);
$('#zs-lock').onclick = async () => {
  const r = timelineScore(zs.events, zs.order); if (!r) return;
  const res = { order: [...zs.order], score: r.score, marks: r.marks, grid: r.marks.map(m => ['🟥', '🟨', '🟩'][m]).join('') };
  store.set('zeit.' + zs.date, res);
  showZeitResult(res, true);
  if (!API && await checkServer()) { API = true; apiOn(); }
  syncZeit(zs.date);
};
// Zeitstrahl-Ergebnis an den Server schicken (auch nachträglich, z. B. wenn der Server beim Spielen noch schlief)
async function syncZeit(d) {
  const res = store.get('zeit.' + d); if (!API || !res) return;
  const onView = current === 'zeit' && zs.date === d;
  if (onView) $('#zs-board-wrap').hidden = false;
  try {
    const b = store.get('zeitSent.' + d) ? await api(`api/zeit?date=${d}&pid=${encodeURIComponent(pid())}`)
      : await api('api/zeit', { date: d, pid: pid(), name: getName() || 'Anonym', order: res.order });
    store.set('zeitSent.' + d, true);
    if (current === 'zeit' && zs.date === d) renderZeitBoard(b);
  } catch (e) { if (current === 'zeit' && zs.date === d) $('#zs-msg').textContent = t('zs.sendFail'); }
}
function showZeitResult(res, fresh) {
  zs.order = res.order;
  $('#zs-howto').hidden = true; $('#zs-controls').hidden = true; $('#zs-res').hidden = false; $('#zs-head').hidden = false;
  if (fresh) scrollTo({ top: 0, behavior: 'smooth' });
  drawZeitList(res.marks);
  if (fresh) countUp($('#zs-score'), res.score, { ms: 900 }); else $('#zs-score').textContent = nf(res.score, 0);
  $('#zs-grid').textContent = res.grid;
  const ok = res.marks.filter(m => m === 2).length;
  $('#zs-verdict').textContent = res.score === 1000 ? t('zs.v3') : res.score >= 860 ? t('zs.v2') : res.score >= 600 ? t('zs.v1') : t('zs.v0');
  $('#zs-msg').textContent = '';
  // Ereignisse auf dem Maßband
  const ev = [...zs.events].sort((a, b) => a.a - b.a), lo = ev[0].a, hi = ev.at(-1).a, span = Math.max(1, hi - lo);
  const pos = y => 4 + 92 * (y - lo) / span;
  $('#zs-tape').innerHTML = '<div class="bar"></div>' + ev.map((q, i) => `<div class="pt ${i % 2 ? 'dn' : 'up'}" style="left:${pos(q.a)}%" title="${esc(qText(q))}"><i></i><b>${zs.order.indexOf(q.id) + 1}</b></div>`).join('') +
    `<span class="lab" style="left:0">${esc(fmtVal(ev[0], lo))}</span><span class="lab r" style="right:0">${esc(fmtVal(ev.at(-1), hi))}</span>`;
  const tick = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s = Math.max(0, Math.floor((m - n) / 1000)); $('#zs-count').textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`; };
  tick(); clearInterval(zs.timer); zs.timer = setInterval(() => { if (current !== 'zeit') return clearInterval(zs.timer); tick(); }, 1000);
  $('#zs-board-wrap').hidden = !API;
  if (!fresh) syncZeit(zs.date);
  if (fresh) checkBadges();
}
function renderZeitBoard(b) {
  $('#zs-board').innerHTML = b.top.slice(0, 20).map(e => `<li class="${e.me ? 'me' : ''}"><span>${esc(e.name)}</span><span class="g">${esc(e.grid || '')}</span><span class="s">${nf(e.score, 0)}</span></li>`).join('') || `<li><span class="muted">${esc(t('board.empty'))}</span></li>`;
}
$('#zs-share').onclick = async () => {
  const res = store.get('zeit.' + zs.date); if (!res) return;
  const url = /^https?:$/.test(location.protocol) ? '\n' + location.origin + location.pathname : '';
  const text = `${t('zs.shareText', { no: zeitNo(zs.date), s: nf(res.score, 0) })}\n${res.grid}${url}`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); $('#zs-msg').textContent = t('end.copied'); } catch { $('#zs-msg').textContent = text; }
};

// ---------------- Eigenes Quiz ----------------
let qzState = {};
function rememberQuiz(code, title, extra = {}) {
  const l = store.get('myQuizzes', []).filter(z => z.code !== code);
  const old = store.get('myQuizzes', []).find(z => z.code === code) || {};
  l.unshift({ ...old, code, title, ...extra }); store.set('myQuizzes', l.slice(0, 30));
}
function qcRow(i, d = {}) {
  return `<div class="qcard" data-i="${i}"><div class="qhead"><b>${esc(t('qz.q', { n: i + 1 }))}</b>${i >= 3 ? `<button type="button" class="link small qc-del">${esc(t('qz.remove'))}</button>` : ''}</div>
    <input class="qc-q" maxlength="150" placeholder="${esc(t('qz.qPh'))}" aria-label="${esc(t('qz.q', { n: i + 1 }))}" value="${esc(d.q || '')}">
    <div class="three"><input class="qc-a" inputmode="decimal" maxlength="20" placeholder="${esc(t('qz.a'))}" aria-label="${esc(t('qz.a'))}" value="${esc(d.a || '')}"><input class="qc-u" maxlength="15" placeholder="${esc(t('qz.unitPh'))}" aria-label="${esc(t('qz.unit'))}" value="${esc(d.unit || '')}"></div>
    <label class="chk"><input type="checkbox" class="qc-y"${d.year ? ' checked' : ''}> ${esc(t('qz.year'))}</label>
    <input class="qc-n" maxlength="200" placeholder="${esc(t('qz.note'))}" aria-label="${esc(t('qz.note'))}" value="${esc(d.note || '')}"></div>`;
}
function qcRead() { return $$('#qc-list .qcard').map(c => ({ q: c.querySelector('.qc-q').value.trim(), a: c.querySelector('.qc-a').value.trim(), unit: c.querySelector('.qc-u').value.trim(), year: c.querySelector('.qc-y').checked, note: c.querySelector('.qc-n').value.trim() })); }
function qcRender(list) { $('#qc-list').innerHTML = list.map((d, i) => qcRow(i, d)).join(''); $('#qc-add').hidden = list.length >= 10; }
function renderQuizCreate() {
  $('#qc-offline').hidden = API; $('#qc-form').hidden = !API; $('#qc-done').hidden = true; $('#qc-err').textContent = '';
  $('#qc-name').value = getName();
  const draft = store.get('quizDraft');
  if (draft) { $('#qc-title').value = draft.title || ''; qcRender(draft.questions?.length >= 3 ? draft.questions : [{}, {}, {}]); }
  else { $('#qc-title').value = ''; qcRender([{}, {}, {}]); }
}
$('#qc-add').onclick = () => { const l = qcRead(); if (l.length < 10) { l.push({}); qcRender(l); $$('#qc-list .qc-q').at(-1).focus(); } };
$('#qc-list').addEventListener('click', e => { const b = e.target.closest('.qc-del'); if (!b) return; const l = qcRead(); l.splice(Number(b.closest('.qcard').dataset.i), 1); qcRender(l); });
$('#qc-form').addEventListener('input', () => store.set('quizDraft', { title: $('#qc-title').value, questions: qcRead() }));
$('#qc-form').addEventListener('submit', async e => {
  e.preventDefault(); const err = $('#qc-err'); err.textContent = '';
  const title = $('#qc-title').value.trim(); if (title.length < 2) { err.textContent = t('qz.err.title'); return; }
  const name = setName($('#qc-name').value); if (!name) { err.textContent = t('qz.err.name'); return; }
  const qs = qcRead().filter(x => x.q || x.a);
  for (let i = 0; i < qs.length; i++) if (qs[i].q.length < 5 || !Number.isFinite(Number(qs[i].a.replace(/\s/g, '').replace(',', '.'))) || qs[i].a === '') { err.textContent = t('qz.err.question', { n: i + 1 }); return; }
  if (qs.length < 3) { err.textContent = t('qz.err.few'); return; }
  try {
    const r = await api('api/quiz', { action: 'create', pid: pid(), name, title, questions: qs });
    store.set('quizDraft', null); rememberQuiz(r.code, title, { own: true });
    qzState = { code: r.code, title };
    $('#qc-form').hidden = true; $('#qc-done').hidden = false;
    $('#qc-link').textContent = quizLink(r.code);
  } catch (x) { err.textContent = x.status === 429 ? t('qz.err.limit') : x.code === 'question' ? t('qz.err.question', { n: (x.index ?? 0) + 1 }) : t('qz.err.other'); }
});
const quizLink = code => `${location.origin}${location.pathname}#quiz-${code}`;
async function shareQuiz(code, title, msgEl) {
  const link = quizLink(code), text = t('qz.shareText', { t: title });
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url: link }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + '\n' + link); msgEl.textContent = t('qz.copied'); } catch { msgEl.textContent = link; }
}
$('#qc-share').onclick = () => shareQuiz(qzState.code, qzState.title, $('#qc-msg'));
$('#qc-view').onclick = () => openQuiz(qzState.code);
$('#qz-share').onclick = () => shareQuiz(qzState.code, qzState.title, $('#qz-msg'));
async function openQuiz(code) {
  show('quiz'); history.replaceState(null, '', '#quiz-' + code);
  $('#qz-title').textContent = ''; $('#qz-by').textContent = ''; $('#qz-err').textContent = ''; $('#qz-msg').textContent = '';
  $('#qz-intro').hidden = true; $('#qz-own').hidden = true; $('#qz-res').hidden = true;
  try {
    const v = await api(`api/quiz?code=${code}&pid=${encodeURIComponent(pid())}`);
    renderQuiz(v);
  } catch { $('#qz-title').textContent = t('qz.notfound'); }
}
function renderQuiz(v) {
  qzState = v;
  $('#qz-title').textContent = v.title; $('#qz-by').textContent = t('qz.by', { n: v.by });
  const local = store.get('quiz.' + v.code);
  const done = v.played || v.mine;
  $('#qz-intro').hidden = done; $('#qz-own').hidden = !v.mine;
  $('#qz-intro-text').textContent = t('qz.introText', { k: v.questions.length });
  $('#qz-name').value = getName();
  $('#qz-play').textContent = local?.answers?.length && !v.played ? t('daily.resume') : t('qz.play');
  $('#qz-res').hidden = !done;
  if (!done) return;
  const me = v.results.find(r => r.me);
  $('#qz-score').textContent = me ? t('qz.yourScore', { s: nf(me.score, 0) }) : '';
  $('#qz-count').textContent = v.count === 1 ? t('qz.count1') : v.count ? t('qz.count', { n: v.count }) : '';
  $('#qz-board').innerHTML = v.results.map(r => `<li class="${r.me ? 'me' : ''}"><span>${esc(r.name)}</span><span class="g"></span><span class="s">${nf(r.score, 0)}</span></li>`).join('') || `<li><span class="muted">${esc(t('qz.nobody'))}</span></li>`;
  $('#qz-recap').innerHTML = v.questions.map((q, i) => {
    const a = me?.answers?.[i];
    const bar = a ? `<div class="mini"><i style="left:${toPos(q, a.lo) * 100}%;width:max(3px,${(toPos(q, a.hi) - toPos(q, a.lo)) * 100}%)"></i><u style="left:${toPos(q, q.a) * 100}%"></u></div>` : '';
    return `<li><span class="rq">${esc(q.q)}</span><span class="rp" style="color:var(${a?.hit ? '--green' : '--red'})">${a ? (a.pts > 0 ? '+' : '') + nf(a.pts, 0) : ''}</span>${bar}
      <span class="rd">${esc(t('res.answerShort', { a: withUnit(q, fmtAns(q)) }))}${q.fact ? ' · ' + esc(q.fact) : ''}</span></li>`;
  }).join('');
  if (me) rememberQuiz(v.code, v.title, { score: me.score });
  else if (v.mine) rememberQuiz(v.code, v.title, { own: true });
}
$('#qz-play').onclick = () => {
  const v = qzState; if (!v?.questions) return;
  const n = setName($('#qz-name').value); if (!n) { $('#qz-err').textContent = t('qz.err.name'); $('#qz-name').focus(); return; }
  solo.mode = 'quiz'; solo.quiz = v; solo.qs = v.questions;
  solo.ds = store.get('quiz.' + v.code) || { answers: [] };
  if (solo.ds.answers.length >= solo.qs.length) return finishQuiz();
  solo.idx = solo.ds.answers.length; solo.score = sumPts(solo.ds.answers);
  rememberQuiz(v.code, v.title);
  show('play'); loadQ();
};
async function finishQuiz() {
  const v = solo.quiz;
  try {
    const r = await api('api/quiz', { action: 'play', code: v.code, pid: pid(), name: getName() || 'Anonym', answers: solo.ds.answers.map(a => ({ lo: a.lo, hi: a.hi })) });
    show('quiz'); history.replaceState(null, '', '#quiz-' + v.code); renderQuiz(r);
  } catch { show('quiz'); renderQuiz({ ...v, played: false }); $('#qz-err').textContent = t('qz.err.other'); }
}

// ---------------- Mehrspieler ----------------
const mp = { ws: null, room: null, you: null, offset: 0, key: '', code: null, retries: 0, leaving: false, sendT: 0, pending: null, phaseDur: 1, counted: '' };
const mpTape = new Tape($('#mp-tape'), { onChange: (lo, hi) => { mpRead(); mpSendRange(lo, hi); }, onCommit: (lo, hi) => mpSendRange(lo, hi, true) });
const mpReadFn = readout($('#mp-readout'), mpTape);
const mpRead = () => mp.q && mpReadFn(mp.q, mpTape.lo, mpTape.hi, 1, mp.room?.phase === 'squeeze' ? t('read.squeeze') : '');

async function renderMpEntry() {
  $('#mp-offline').hidden = API; $('#mp-entry').hidden = !API;
  $('#mp-name').value = getName();
  if (API) { await checkServer(); $('#mp-waiting').textContent = waitingText(HEALTH?.waiting || 0); }
}
function mpName() { const n = setName($('#mp-name').value); if (!n) { $('#mp-err').textContent = t('mp.needName'); $('#mp-name').focus(); return null; } return n; }
$('#mp-quick').onclick = () => { const n = mpName(); if (n) mpConnect({ t: 'quick', name: n, pid: pid() }); };
$('#mp-create').onclick = () => { const n = mpName(); if (n) mpConnect({ t: 'create', name: n, pid: pid() }); };
$('#mp-join-form').addEventListener('submit', e => { e.preventDefault(); const n = mpName(); const c = $('#mp-code').value.trim().toUpperCase(); if (!n) return; if (!/^[A-Z]{4}$/.test(c)) { $('#mp-err').textContent = t('mp.codeLen'); return; } mpConnect({ t: 'join', code: c, name: n, pid: pid() }); });

function mpConnect(hello) {
  $('#mp-err').textContent = '';
  mp.leaving = false;
  if (mp.ws?.readyState === 1 && hello.t === 'quick') return mp.ws.send(JSON.stringify(hello));
  try { mp.ws?.close(); } catch {}
  const ws = mp.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${location.pathname.replace(/[^/]*$/, '')}ws`);
  ws.onopen = () => { ws.send(JSON.stringify(hello)); mp.retries = 0; $('#netstate').textContent = ''; };
  ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch { return; } if (m.t === 'error') { $('#mp-err').textContent = t('mp.err.' + m.code); mp.code = null; show('mp'); } else if (m.t === 'state') onState(m); };
  ws.onclose = () => {
    if (mp.ws !== ws || mp.leaving || !mp.code) return;
    if (mp.retries++ < 6) { $('#netstate').textContent = t('mp.lost'); setTimeout(() => mp.code && mpConnect({ t: 'join', code: mp.code, name: getName() || 'Anonym', pid: pid() }), 1200 * mp.retries); }
    else $('#netstate').textContent = t('mp.noConn');
  };
}
function mpSend(o) { if (mp.ws?.readyState === 1) mp.ws.send(JSON.stringify(o)); }
function mpSendRange(lo, hi, now) {
  mp.pending = { lo, hi };
  const go = () => { if (mp.pending) { mpSend({ t: 'range', ...mp.pending }); mp.pending = null; } };
  if (now || Date.now() - mp.sendT > 150) { mp.sendT = Date.now(); go(); } else { clearTimeout(mp.timerSend); mp.timerSend = setTimeout(() => { mp.sendT = Date.now(); go(); }, 160); }
}
function mpLeave() { mp.leaving = true; mpSend({ t: 'leave' }); try { mp.ws?.close(); } catch {} mp.ws = null; mp.room = null; mp.code = null; mp.key = ''; if (location.hash.startsWith('#raum-')) history.replaceState(null, '', location.pathname); }
$('#lobby-leave').onclick = () => { mpLeave(); show('mp'); };
$('#final-leave').onclick = () => show('home');

function onState(m) {
  const r = mp.room = m.room; mp.you = m.you; mp.code = r.code; mp.offset = r.now - Date.now();
  const me = r.players.find(p => p.id === m.you);
  const key = r.phase + ':' + r.round + ':' + r.code;
  const fresh = key !== mp.key; mp.key = key;
  if (fresh && r.deadline) mp.phaseDur = Math.max(1, r.deadline - r.now);
  if (!r.public && location.hash !== '#raum-' + r.code) history.replaceState(null, '', '#raum-' + r.code);
  if (r.public && location.hash.startsWith('#raum-')) history.replaceState(null, '', location.pathname);
  if (r.phase === 'lobby') { if (current !== 'lobby') show('lobby'); return renderLobby(r, me); }
  if (r.phase === 'final') { if (current !== 'mpfinal') show('mpfinal'); return renderFinal(r, me); }
  if (current !== 'mpgame') show('mpgame');
  renderMpGame(r, me, fresh);
}
function renderLobby(r) {
  const host = r.host === mp.you && !r.public;
  $('#lobby-private').hidden = r.public; $('#lobby-public').hidden = !r.public;
  $('#lobby-settings').hidden = r.public; $('#lobby-start').hidden = !host;
  $('#lobby-code').textContent = r.code;
  $('#lobby-players').innerHTML = r.players.map(p => `<li><i style="background:${esc(p.color)}"></i>${esc(p.name)}${p.id === mp.you ? ` <small>${esc(t('lb.you'))}</small>` : ''}${p.id === r.host && !r.public ? ` <small>${esc(t('lb.host'))}</small>` : ''}</li>`).join('');
  for (const [id, val] of [['#set-rounds', r.settings.rounds], ['#set-time', r.settings.tSet]]) $$(id + ' button').forEach(b => { b.classList.toggle('on', Number(b.dataset.v) === val); b.disabled = !host; });
  $('#lobby-wait').textContent = r.public ? '' : host ? (r.players.length < 2 ? t('lb.alone') : t('lb.count', { n: r.players.length })) : t('lb.waitHost');
  updQuickMsg();
}
function updQuickMsg() {
  const r = mp.room; if (!r?.public || r.phase !== 'lobby') return;
  $('#lobby-quick-msg').textContent = r.deadline ? t('lb.quickStart', { s: Math.max(0, Math.ceil((r.deadline - (Date.now() + mp.offset)) / 1000)) }) : t('lb.quickWait');
}
$$('#set-rounds button').forEach(b => b.onclick = () => mpSend({ t: 'settings', rounds: Number(b.dataset.v), tSet: mp.room.settings.tSet }));
$$('#set-time button').forEach(b => b.onclick = () => mpSend({ t: 'settings', tSet: Number(b.dataset.v), rounds: mp.room.settings.rounds }));
$('#lobby-start').onclick = () => mpSend({ t: 'start' });
$('#invite-btn').onclick = async () => {
  const link = `${location.origin}${location.pathname}#raum-${mp.room.code}`;
  try { await navigator.clipboard.writeText(link); $('#invite-msg').textContent = t('lb.copied'); } catch { $('#invite-msg').textContent = link; }
};

function renderMpGame(r, me, fresh) {
  const q = mp.q = r.q;
  $('#mp-round').textContent = t('g.round', { r: r.round + 1, n: r.total });
  $('#mp-phase').textContent = t('g.' + r.phase);
  $('#mp-myscore').textContent = nf(me?.score || 0, 0);
  catChip($('#mp-cat'), q); $('#mp-q').textContent = qText(q); setPhoto($('#mp-photo'), q);
  const others = r.players.filter(p => p.id !== mp.you && p.lo != null).map(p => ({ lo: p.lo, hi: p.hi, color: p.color, name: p.name }));
  if (fresh) {
    if (r.phase === 'set') { mpTape.setQuestion(q); mpSendRange(mpTape.lo, mpTape.hi, true); }
    else {
      if (mpTape.q?.id !== q.id) mpTape.setQuestion(q, me?.lo ?? undefined, me?.hi ?? undefined);
      if (me?.lo != null) mpTape.setRange(me.lo, me.hi);
    }
    if (r.phase === 'squeeze') { mpTape.setBounds(me?.sLo ?? null, me?.sHi ?? null); mpTape.setLocked(me?.sLo == null); }
    if (r.phase === 'result') { mpTape.setBounds(null); mpTape.setLocked(true); mpTape.showAnswer(q.a); }
  }
  if (r.phase !== 'set') mpTape.setOthers(others); else if (fresh) mpTape.setOthers([]);
  if (me?.locked && r.phase !== 'result') mpTape.setLocked(true);
  mpRead();
  $$('#mp-readout .nud').forEach(b => b.disabled = r.phase === 'result' || !!me?.locked || (r.phase === 'squeeze' && me?.sLo == null));
  const lockBtn = $('#mp-lock');
  lockBtn.hidden = r.phase === 'result';
  lockBtn.disabled = !!me?.locked || (r.phase === 'squeeze' && me?.sLo == null);
  lockBtn.textContent = me?.locked ? t('g.waitOthers') : r.phase === 'squeeze' ? t('g.lockSqueeze') : t('g.lockSet');
  $('#mp-result').hidden = r.phase !== 'result';
  let hint = '';
  if (r.phase === 'set') hint = t('g.hintSet');
  else if (r.phase === 'squeeze') hint = me?.sLo == null ? t('g.hintOut') : t('g.hintSqueeze');
  else {
    const best = r.players.filter(p => p.last?.bonus);
    hint = best.length ? t('g.best', { n: best.map(p => p.name).join(', ') }) : t('g.nobody');
    $('#mp-ans').textContent = t('res.answerShort', { a: withUnit(q, fmtAns(q)) });
    $('#mp-fact').textContent = qFact(q);
    if (fresh && me?.last && !me.last.none) addRound({ c: q.cat, h: me.last.hit ? 1 : 0, w: +(me.last.w || 0).toFixed(4), p: me.last.pts, m: 'm', t: Date.now() });
  }
  $('#mp-hint').textContent = hint;
  const sorted = [...r.players].sort((a, b) => b.score - a.score);
  $('#mp-scores').innerHTML = sorted.map(p => {
    let d;
    if (r.phase === 'result' && p.last) d = p.last.none ? `<span class="d miss">${esc(t('g.none'))}</span>` : p.last.hit ? `<span class="d hit">+${nf(p.last.pts + p.last.bonus, 0)}</span>` : `<span class="d miss">${esc(t('g.miss'))}</span>`;
    else d = `<span class="d">${esc(p.locked ? t('g.done') : p.online ? '' : t('g.offline'))}</span>`;
    return `<li><i style="background:${esc(p.color)}"></i><span class="n">${esc(p.name)}${p.id === mp.you ? ' ' + esc(t('lb.you')) : ''}</span>${d}<span class="t">${nf(p.score, 0)}</span></li>`;
  }).join('');
}
function timerLoop() {
  const r = mp.room, bar = $('#mp-timer');
  if (r && r.deadline && current === 'mpgame') { const left = Math.max(0, r.deadline - (Date.now() + mp.offset)); bar.style.transform = `scaleX(${left / mp.phaseDur})`; bar.style.background = left < 4000 ? 'var(--red)' : 'var(--ink)'; }
  if (current === 'lobby') updQuickMsg();
  requestAnimationFrame(timerLoop);
}
requestAnimationFrame(timerLoop);
$('#mp-lock').onclick = () => { if (mp.pending) mpSendRange(mpTape.lo, mpTape.hi, true); mpSend({ t: 'lock' }); };

function renderFinal(r) {
  const sorted = [...r.players].sort((a, b) => b.score - a.score);
  $('#final-title').textContent = sorted[0] ? t('f.wins', { n: sorted[0].name }) : t('f.title');
  $('#final-list').innerHTML = sorted.map((p, i) => `<li><span class="pl">${i + 1}.</span><i style="background:${esc(p.color)};width:24px;height:24px;border-radius:50%"></i><span>${esc(p.name)}${p.id === mp.you ? ' ' + esc(t('lb.you')) : ''}<small>${esc(t('f.hits', { h: p.hits, r: p.rounds }))}</small></span><span class="ps">${nf(p.score, 0)}</span></li>`).join('');
  const host = r.host === mp.you && !r.public;
  $('#final-again').hidden = !host; $('#final-lobby').hidden = !host; $('#final-quick').hidden = !r.public;
  $('#final-wait').textContent = host || r.public ? '' : t('f.waitHost');
  // Statistik für Abzeichen, nur einmal pro Partie
  const gameKey = r.code + ':' + r.total + ':' + sorted.map(p => p.id + p.score).join(',');
  if (mp.counted !== gameKey && r.players.length >= 2) {
    mp.counted = gameKey; bump('mpGames');
    if (sorted[0]?.id === mp.you && sorted[0].score > (sorted[1]?.score ?? -1)) bump('mpWins');
    checkBadges();
  }
}
$('#final-again').onclick = () => mpSend({ t: 'start' });
$('#final-lobby').onclick = () => mpSend({ t: 'lobby' });
$('#final-quick').onclick = () => mpSend({ t: 'quick', name: getName() || 'Anonym', pid: pid() });

// ---------------- Start ----------------
(async () => {
  if (LANG === 'en') { try { EN = (await import('./questions_en.js')).EN || {}; } catch { EN = {}; } }
  applyStatic();
  if (HAS_PHOTOS()) $('[data-i18n-html="rules.5"]').insertAdjacentText('beforeend', t('rules.5b'));
  $('#foot-count').textContent = t('foot.count', { n: QUESTIONS.length });
  show('home');
  API = await checkServer();
  if (API) apiOn();
  route();
  window.addEventListener('hashchange', route);
  // Kostenloser Server schläft nach Pausen und braucht zum Aufwachen oft über 30 Sekunden: im Hintergrund weiter versuchen
  if (!API && /^https?:$/.test(location.protocol)) for (let i = 0; i < 3 && !API; i++) if (await checkServer()) { API = true; apiOn(); if (current === 'home') renderHome(); }
})();
function apiOn() {
  if (apiOn.done) return; apiOn.done = true;
  {
    $('#forget-btn').hidden = false;
    $('#legal-links').hidden = false;
    if (HEALTH && HEALTH.impressum === false) $('#imprint-link').textContent = t('lg.notes');
    renderHome(); syncScore(); syncZeit(today());
    api('api/overrides').then(r => { for (const [id, e] of Object.entries(r.overrides || {})) { const q = QUESTIONS.find(x => x.id === Number(id)); if (q) Object.assign(q, e); } }).catch(() => {});
    api('api/community').then(r => { COMMUNITY = (r.questions || []).filter(q => q && q.q && Number.isFinite(q.a)); }).catch(() => {});
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
// Links wie #raum-ABCD oder #gruppe-ABC123 öffnen den Raum bzw. die Gruppe, auch wenn die Seite schon offen ist
function route() {
  const room = location.hash.match(/^#raum-([A-Za-z]{4})$/);
  const group = location.hash.match(/^#gruppe-([A-Za-z0-9]{6})$/);
  const duel = location.hash.match(/^#duell-([A-Za-z0-9_-]{10,2000})$/);
  if (duel) { openDuel(duel[1]); return; }
  const quiz = location.hash.match(/^#quiz-([A-Za-z0-9]{6})$/);
  if (quiz && API) { const code = quiz[1].toUpperCase(); if (!(current === 'quiz' && qzState.code === code)) openQuiz(code); return; }
  if (room) {
    const code = room[1].toUpperCase();
    if (mp.code === code) return;
    show('mp'); $('#mp-code').value = code;
    if (API && getName()) mpConnect({ t: 'join', code, name: getName(), pid: pid() });
  } else if (group && API) {
    const code = group[1].toUpperCase();
    if (current === 'group' && grCode === code) return;
    openGroup(code);
  }
}
