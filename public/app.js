import { QUESTIONS, CATS, CAT_ORDER, dailyQuestions, dayIndex, toPos, fromPos, roundVal, scoreRange, potential } from './questions.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('spanne.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('spanne.' + k, JSON.stringify(v)); } catch {} },
};
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const JOKER_MISS = -300;

// ---------------- Formatierung ----------------
function countUp(el, to, { prefix = '', ms = 700 } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = v => (prefix && v > 0 ? prefix : '') + Number(Math.round(v)).toLocaleString('de-DE');
  if (reduce || !to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const nf = (v, dec) => Number(v).toLocaleString('de-DE', { maximumFractionDigits: dec, minimumFractionDigits: 0 });
function fmtVal(q, v) {
  if (q.unit === 'year') { v = Math.round(v); return v < 0 ? `${-v} v. Chr.` : String(v); }
  const mag = Math.floor(Math.log10(Math.abs(v) || 1));
  return nf(v, Math.max(0, Math.min(6, Math.max(2 - mag, 0))));
}
const fmtAns = q => q.unit === 'year' ? fmtVal(q, q.a) : nf(q.a, q.dec);
const unitOf = q => q.unit === 'year' ? '' : q.unit;
const withUnit = (q, s) => unitOf(q) ? `${s} ${unitOf(q)}` : s;
function compact(v) {
  if (v >= 1e9) return nf(v / 1e9, 1) + ' Mrd';
  if (v >= 1e6) return nf(v / 1e6, 1) + ' Mio';
  if (v >= 1e4) return nf(v / 1e3, 0) + ' Tsd';
  return nf(v, 3);
}
function stepVal(q, v, dir) {
  if (q.scale === 'lin') return v + dir;
  let mag = Math.floor(Math.log10(v) + 1e-9);
  let step = Math.pow(10, mag - 2);
  if (dir < 0 && Math.abs(v - Math.pow(10, mag)) < step / 2) step /= 10;
  step = Math.max(step, Math.pow(10, -q.dec));
  return roundVal(q, v + dir * step);
}

// ---------------- Maßband ----------------
class Tape {
  constructor(host, { onChange, onCommit } = {}) {
    this.host = host; this.onChange = onChange || (() => {}); this.onCommit = onCommit || (() => {});
    host.innerHTML = `<div class="tape"><div class="others"></div><div class="track"><svg aria-hidden="true"></svg>
      <div class="forbid fl"></div><div class="forbid fr"></div><div class="shade l"></div><div class="shade r"></div><div class="win"></div>
      <div class="jaw" data-k="lo" role="slider" tabindex="0" aria-label="Untere Grenze"></div>
      <div class="jaw" data-k="hi" role="slider" tabindex="0" aria-label="Obere Grenze"></div>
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
    this.el.classList.remove('locked'); this.track.querySelector('.needle').hidden = true;
    this.renderOthers(); this.drawTicks(); this.render();
  }
  setRange(lo, hi) { this.lo = lo; this.hi = hi; this.render(); }
  setBounds(lo, hi) { this.bounds = lo == null ? null : [lo, hi]; this.render(); }
  setLocked(b) { this.locked = b; this.el.classList.toggle('locked', b); this.drag = null; }
  setOthers(list) { this.others = list; this.renderOthers(); this.render(); }
  showAnswer(a) {
    const n = this.track.querySelector('.needle');
    n.style.left = (toPos(this.q, a) * 100) + '%'; n.querySelector('span').textContent = fmtVal(this.q, a);
    n.hidden = false; n.classList.remove('drop'); void n.offsetWidth; n.classList.add('drop');
    const p = toPos(this.q, a); n.querySelector('span').style.transform = `translateX(${p < .08 ? '-10%' : p > .92 ? '-90%' : '-50%'})`;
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
    let v = this.clampVal(stepVal(this.q, this[k], dir));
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
    this.jaws.lo.setAttribute('aria-valuetext', withUnit(q, fmtVal(q, this.lo)));
    this.jaws.hi.setAttribute('aria-valuetext', withUnit(q, fmtVal(q, this.hi)));
    const t = this.track;
    t.querySelector('.win').style.cssText = `left:${pl}%;width:${ph - pl}%`;
    t.querySelector('.shade.l').style.width = pl + '%';
    t.querySelector('.shade.r').style.width = (100 - ph) + '%';
    const fl = t.querySelector('.fl'), fr = t.querySelector('.fr');
    if (this.bounds) {
      const b0 = toPos(q, this.bounds[0]) * 100, b1 = toPos(q, this.bounds[1]) * 100;
      fl.style.cssText = `left:0;width:${b0}%`; fr.style.cssText = `left:${b1}%;right:0`;
    } else { fl.style.cssText = 'width:0'; fr.style.cssText = 'width:0'; }
  }
  renderOthers() {
    const box = this.el.querySelector('.others');
    const rows = this.others.length;
    const top = rows ? 22 + rows * 22 + 34 : 34;
    this.el.style.setProperty('--top', top + 'px');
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
      for (let v = Math.ceil(q.min / step) * step; v <= q.max; v += step) { tick(toPos(q, v), 28, 2); label(toPos(q, v), v < 0 ? `${-v} v.` : String(v)); }
    } else {
      const k0 = Math.floor(Math.log10(q.min)), k1 = Math.ceil(Math.log10(q.max));
      const decPx = W / (Math.log10(q.max) - Math.log10(q.min));
      const every = decPx < 46 ? 2 : 1;
      for (let k = k0; k <= k1; k++) {
        for (let m = 1; m < 10; m++) {
          const v = m * Math.pow(10, k); if (v < q.min * 0.999 || v > q.max * 1.001) continue;
          const p = toPos(q, v);
          if (m === 1) { tick(p, 28, 2); if ((k - k0) % every === 0) label(p, compact(v)); }
          else if (decPx > 50) { tick(p, m === 5 ? 20 : 12, 1); if (decPx > 190 && (m === 2 || m === 5)) label(p, compact(v)); }
        }
      }
    }
    this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this.svg.innerHTML = parts.join('');
  }
}

// Ablesung mit Feinjustierung unter dem Maßband
function readout(host, tape) {
  host.innerHTML = `<div class="rv"><button class="nud" data-n="lo,-1" aria-label="Untere Grenze kleiner">−</button><span class="val lo"></span><button class="nud" data-n="lo,1" aria-label="Untere Grenze größer">+</button></div>
    <div class="mid"><div class="pot"></div><div class="unit"></div></div>
    <div class="rv right"><button class="nud" data-n="hi,-1" aria-label="Obere Grenze kleiner">−</button><span class="val hi"></span><button class="nud" data-n="hi,1" aria-label="Obere Grenze größer">+</button></div>`;
  let hold = null;
  host.querySelectorAll('.nud').forEach(b => {
    const [k, d] = b.dataset.n.split(',');
    const fire = () => tape.nudge(k, Number(d));
    b.addEventListener('pointerdown', e => { e.preventDefault(); fire(); let n = 0; hold = setInterval(() => { fire(); if (++n > 12) { fire(); fire(); } }, 110); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => clearInterval(hold)));
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(); } });
  });
  return (q, lo, hi, mult = 1, note = '') => {
    host.querySelector('.lo').textContent = fmtVal(q, lo);
    host.querySelector('.hi').textContent = fmtVal(q, hi);
    host.querySelector('.pot').textContent = `bei Treffer +${nf(potential(q, lo, hi) * mult, 0)}`;
    host.querySelector('.unit').textContent = note || (unitOf(q) ? `in ${unitOf(q)}` : 'Jahr') + (q.scale === 'log' ? ' · logarithmisch' : '');
  };
}
const catChip = (el, q) => { el.textContent = CATS[q.cat].label; el.style.background = CATS[q.cat].color; };

// ---------------- Profil ----------------
function pid() { let p = store.get('pid'); if (!p) { p = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)); store.set('pid', p); } return p; }
function addRound(r) { const a = store.get('rounds', []); a.push(r); store.set('rounds', a.slice(-2000)); }

// ---------------- Ansichten ----------------
let current = 'home';
function show(v) {
  if (current !== v && ['lobby', 'mpgame', 'mpfinal'].includes(current) && !['lobby', 'mpgame', 'mpfinal', 'mp'].includes(v)) mpLeave();
  current = v;
  $$('.view').forEach(s => s.hidden = s.id !== 'v-' + v);
  $$('.navbtn').forEach(b => b.classList.toggle('on', b.dataset.go === v));
  if (v === 'home') renderHome();
  if (v === 'profile') renderProfile();
  if (v === 'archive') renderArchive();
  if (v === 'mp') renderMpEntry();
  window.scrollTo({ top: 0 });
}
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) show(g.dataset.go); });
$('#go-home').onclick = () => show('home');

// ---------------- Server-Erkennung ----------------
let API = false;
async function checkServer() {
  if (!/^https?:$/.test(location.protocol)) return false;
  try {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 2500);
    const r = await fetch('api/health', { cache: 'no-store', signal: ac.signal }); clearTimeout(t);
    return r.ok && (await r.json()).ok === true;
  } catch { return false; }
}

// ---------------- Start ----------------
let demoTape;
function renderHome() {
  const d = today(), no = dayIndex(d) + 1;
  $('#daily-no').textContent = '#' + no;
  $('#daily-date').textContent = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const ds = store.get('daily.' + d);
  const done = ds && ds.answers.length >= 5;
  $('#daily-title').textContent = done ? `${nf(ds.answers.reduce((s, a) => s + a.pts, 0), 0)} Punkte` : ds?.answers.length ? `Weiter bei Frage ${ds.answers.length + 1}` : '5 Fragen, ein Joker';
  $('#daily-sub').textContent = done ? `${gridOf(ds.answers)} · Morgen gibt es ein neues Rätsel.` : 'Jeden Tag die gleichen Fragen für alle. Dauert etwa drei Minuten.';
  $('#daily-btn').textContent = done ? 'Ergebnis ansehen' : ds?.answers.length ? 'Weiterspielen' : 'Jetzt spielen';
  $('#archive-btn').hidden = dayIndex(d) < 1;
  const st = streak(); $('#streak').textContent = st > 1 ? `${st} Tage in Folge` : '';
  if (!demoTape) {
    demoTape = new Tape($('#demo'));
    const q = QUESTIONS.find(x => x.q.includes('Eiffelturm eröffnet'));
    demoTape.setQuestion(q, 1880, 1895); demoTape.setLocked(true);
    const sc = (lo, hi) => scoreRange(q, lo, hi).pts;
    demoTape.setOthers([{ lo: 1850, hi: 1950, color: '#0057b8', name: `Mia: sehr vorsichtig, +${sc(1850, 1950)}` }, { lo: 1900, hi: 1910, color: '#e4002b', name: 'Tom: zu mutig, daneben' }]);
    setTimeout(() => demoTape.showAnswer(q.a), 400);
    const cap = document.createElement('p'); cap.className = 'muted small';
    cap.textContent = `Beispiel: „Wann wurde der Eiffelturm eröffnet?“ Deine Spanne 1880–1895 trifft 1889 und bringt +${sc(1880, 1895)} Punkte.`;
    $('#demo').append(cap);
  }
  if (API) loadBoard(d, $('#home-board-list'), $('#home-board'), 5);
}
$('#daily-btn').onclick = () => startDaily();
$('#archive-btn').onclick = () => show('archive');
$('#train-btn').onclick = () => startTraining();
$('#end-train').onclick = () => startTraining();

// ---------------- Solo-Spiel ----------------
const solo = { mode: null, qs: [], idx: 0, score: 0, q: null, joker: false, recent: [], trainHist: [] };
const playTape = new Tape($('#play-tape'), { onChange: () => updReadout() });
const playRead = readout($('#play-readout'), playTape);
const updReadout = () => solo.q && playRead(solo.q, playTape.lo, playTape.hi, solo.joker ? 2 : 1);

function startDaily(d = today()) {
  solo.mode = 'daily'; solo.date = d; solo.qs = dailyQuestions(d);
  solo.ds = store.get('daily.' + d) || { answers: [], joker: false };
  if (solo.ds.answers.length >= 5) return showEnd();
  solo.idx = solo.ds.answers.length; solo.score = solo.ds.answers.reduce((s, a) => s + a.pts, 0);
  show('play'); loadQ();
}
function startTraining() {
  solo.mode = 'train'; solo.score = 0; solo.trainHist = []; solo.idx = 0;
  show('play'); loadQ();
}
function nextTrainQ() {
  const pool = QUESTIONS.filter(q => !solo.recent.includes(q.id));
  const q = pool[Math.floor(Math.random() * pool.length)];
  solo.recent = [...solo.recent, q.id].slice(-60);
  return q;
}
function loadQ() {
  const q = solo.q = solo.mode === 'daily' ? solo.qs[solo.idx] : nextTrainQ();
  solo.joker = false;
  catChip($('#play-cat'), q); $('#play-q').textContent = q.q;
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
  if (solo.mode === 'daily') {
    box.innerHTML = solo.qs.map((_, i) => { const a = solo.ds.answers[i]; return `<i class="${a ? (a.hit ? 'hit' : 'miss') : i === solo.idx ? 'now' : ''}" title="Frage ${i + 1}"></i>`; }).join('');
  } else {
    box.innerHTML = solo.trainHist.slice(-8).map(h => `<i class="${h ? 'hit' : 'miss'}"></i>`).join('') + '<i class="now"></i>';
  }
}
$('#joker-btn').onclick = () => { solo.joker = !solo.joker; $('#joker-btn').setAttribute('aria-pressed', String(solo.joker)); updReadout(); };
$('#lock-btn').onclick = () => lockSolo();
document.addEventListener('keydown', e => { if (e.key === 'Enter' && current === 'play' && !e.target.closest('button,input')) { if (!$('#play-result').hidden) $('#next-btn').click(); else lockSolo(); } });

function lockSolo() {
  const q = solo.q, lo = playTape.lo, hi = playTape.hi;
  const r = scoreRange(q, lo, hi);
  let pts = r.pts;
  if (solo.joker) pts = r.hit ? r.pts * 2 : JOKER_MISS;
  solo.score += pts;
  addRound({ c: q.cat, h: r.hit ? 1 : 0, w: +r.w.toFixed(4), p: r.pts, m: solo.mode === 'daily' ? 'd' : 't', t: Date.now() });
  if (solo.mode === 'daily') {
    solo.ds.answers.push({ id: q.id, lo, hi, hit: r.hit, pts, joker: solo.joker, w: r.w });
    if (solo.joker) solo.ds.joker = true;
    store.set('daily.' + solo.date, solo.ds);
    if (solo.ds.answers.length >= 5 && solo.date === today()) { const days = store.get('days', {}); days[solo.date] = { s: solo.score, g: gridOf(solo.ds.answers) }; store.set('days', days); }
  } else solo.trainHist.push(r.hit);
  playTape.setLocked(true); playTape.showAnswer(q.a);
  $$('#play-readout .nud').forEach(b => b.disabled = true);
  $('#play-controls').hidden = true;
  const res = $('#play-result'); res.hidden = false; res.className = 'result ' + (r.hit ? 'hit' : 'miss');
  const width = r.w < 0.03 ? 'Hauchdünn!' : r.w < 0.1 ? 'Mutig!' : r.w < 0.25 ? 'Solide.' : 'Sehr vorsichtig.';
  $('#res-verdict').textContent = r.hit ? `Treffer. ${width}` : (solo.joker ? 'Daneben, und der Joker ist weg.' : 'Daneben.');
  countUp($('#res-pts'), pts, { prefix: '+' });
  $('#res-ans').textContent = `Richtig: ${withUnit(q, fmtAns(q))} · Deine Spanne: ${fmtVal(q, lo)} bis ${withUnit(q, fmtVal(q, hi))}`;
  $('#res-fact').textContent = q.fact;
  $('#play-score').textContent = nf(solo.score, 0);
  const last = solo.mode === 'daily' && solo.ds.answers.length >= 5;
  $('#next-btn').textContent = last ? 'Zum Ergebnis' : 'Nächste Frage';
  renderDots();
  $('#next-btn').focus({ preventScroll: true });
}
$('#next-btn').onclick = () => {
  if (solo.mode === 'daily') { if (solo.ds.answers.length >= 5) return showEnd(); solo.idx++; }
  loadQ();
};

// ---------------- Tages-Ergebnis ----------------
function gridOf(ans) { return ans.map(a => a.hit ? (a.w < 0.12 ? '🟩' : '🟨') : '🟥').join('') + (ans.some(a => a.joker) ? (ans.find(a => a.joker).hit ? ' 🔥' : ' 💥') : ''); }
function streak() {
  const days = store.get('days', {}); let n = 0; const d = new Date();
  if (!days[today()]) d.setDate(d.getDate() - 1);
  for (;;) { const k = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; if (!days[k]) break; n++; d.setDate(d.getDate() - 1); }
  return n;
}
let cdTimer;
function showEnd() {
  const d = solo.date || today(), ds = store.get('daily.' + d);
  const total = ds.answers.reduce((s, a) => s + a.pts, 0), no = dayIndex(d) + 1, isToday = d === today();
  show('end');
  $('#end-no').textContent = '#' + no + (isToday ? '' : ' · Archiv');
  countUp($('#end-score'), total, { ms: 900 });
  $('#next-line').hidden = !isToday;
  $('#end-grid').textContent = gridOf(ds.answers);
  const hits = ds.answers.filter(a => a.hit).length;
  $('#end-verdict').textContent = total >= 3500 ? 'Messerscharf. Das schafft kaum jemand.' : total >= 2500 ? 'Stark kalibriert.' : total >= 1500 ? `${hits} von 5 getroffen. Ordentlich.` : hits >= 4 ? 'Viel getroffen, aber zu vorsichtig. Trau dich enger.' : 'Heute war das Maßband gegen dich. Morgen neues Glück.';
  $('#end-recap').innerHTML = ds.answers.map((a, i) => {
    const q = QUESTIONS.find(x => x.id === a.id); const l = toPos(q, a.lo) * 100, h = toPos(q, a.hi) * 100, t = toPos(q, q.a) * 100;
    return `<li><span class="rq">${esc(q.q)}</span><span class="rp" style="color:var(${a.hit ? '--green' : '--red'})">${a.pts > 0 ? '+' : ''}${nf(a.pts, 0)}${a.joker ? ' · Joker' : ''}</span>
      <div class="mini"><i style="left:${l}%;width:max(3px,${h - l}%)"></i><u style="left:${t}%"></u></div>
      <span class="rd">Richtig: ${esc(withUnit(q, fmtAns(q)))} · Du: ${esc(fmtVal(q, a.lo))} bis ${esc(withUnit(q, fmtVal(q, a.hi)))}<span class="qh" data-i="${i}"></span></span></li>`;
  }).join('');
  const url = /^https?:$/.test(location.protocol) ? '\n' + location.origin + location.pathname : '';
  solo.share = `SPANNE #${no} · ${nf(total, 0)} Punkte\n${gridOf(ds.answers)}${url}`;
  $('#share-fallback').hidden = true; $('#share-msg').textContent = '';
  clearInterval(cdTimer);
  const tick = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s = Math.max(0, Math.floor((m - n) / 1000)); $('#countdown').textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`; if (current !== 'end') clearInterval(cdTimer); };
  tick(); cdTimer = setInterval(tick, 1000);
  $('#end-board').hidden = !API || !isToday;
  if (API && isToday) {
    $('#name-input').value = store.get('name', '');
    $('#end-hist').innerHTML = ''; $('#rankline').textContent = '';
    if (store.get('name')) submitScore(d, total, gridOf(ds.answers)); else loadBoard(d, $('#end-board-list'), null, 20);
  }
}
$('#share-btn').onclick = async () => {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text: solo.share }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(solo.share); $('#share-msg').textContent = 'Kopiert. Jetzt in den Gruppenchat damit.'; }
  catch { const t = $('#share-fallback'); t.hidden = false; t.value = solo.share; t.select(); $('#share-msg').textContent = 'Kopieren ging nicht automatisch. Markiere den Text und kopiere ihn.'; }
};
$('#name-form').addEventListener('submit', e => {
  e.preventDefault();
  const n = $('#name-input').value.trim().slice(0, 16); if (!n) return;
  store.set('name', n);
  const d = solo.date || today(), ds = store.get('daily.' + d);
  submitScore(d, ds.answers.reduce((s, a) => s + a.pts, 0), gridOf(ds.answers));
});
async function submitScore(date, score, grid) {
  try {
    const r = await fetch('api/score', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ date, pid: pid(), name: store.get('name', 'Anonym'), score, grid, answers: (store.get('daily.' + date)?.answers || []).map(a => ({ id: a.id, lo: a.lo, hi: a.hi, joker: !!a.joker })) }) });
    if (r.ok) renderBoard(await r.json(), $('#end-board-list'), score);
  } catch {}
}
async function loadBoard(date, list, wrap, n) {
  try {
    const r = await fetch('api/leaderboard?date=' + date, { cache: 'no-store' }); if (!r.ok) return;
    const b = await r.json();
    if (wrap) wrap.hidden = !b.count;
    const ds = store.get('daily.' + date);
    renderBoard(b, list, ds?.answers.length >= 5 ? ds.answers.reduce((s, a) => s + a.pts, 0) : null, n);
  } catch {}
}
function renderBoard(b, list, mine, n = 20) {
  const name = store.get('name', '');
  list.innerHTML = b.top.slice(0, n).map(e => `<li class="${e.name === name && e.score === mine ? 'me' : ''}"><span>${esc(e.name)}</span><span class="g">${esc(e.grid)}</span><span class="s">${nf(e.score, 0)}</span></li>`).join('') || '<li><span class="muted">Noch niemand. Sei die erste Person.</span></li>';
  if (list.id === 'end-board-list' && mine != null && b.all?.length) {
    const rank = 1 + b.all.filter(s => s > mine).length;
    const better = Math.round(100 * b.all.filter(s => s < mine).length / Math.max(1, b.all.length - 1));
    $('#rankline').textContent = b.all.length > 1 ? `Platz ${rank} von ${b.all.length}.` + (better > 0 ? ` Du bist besser als ${better} % der Spielenden.` : '') : 'Du bist die erste Person heute.';
    renderHist(b.all, mine);
    if (b.qn >= 3) $$('#end-recap .qh').forEach(el => { const v = b.qhit?.[el.dataset.i]; if (v != null) el.textContent = ` · ${nf(v * 100, 0)} % aller Spielenden haben getroffen`; });
  }
}

// Verteilung aller Tagesergebnisse
function renderHist(all, mine) {
  const edges = [-Infinity, 0, 500, 1000, 1500, 2000, 2500, 3000, 3500, Infinity];
  const labels = ['< 0', '0', '500', '1.000', '1.500', '2.000', '2.500', '3.000', '3.500+'];
  const bins = labels.map((_, i) => all.filter(s => s >= edges[i] && s < edges[i + 1]).length);
  const max = Math.max(1, ...bins), my = edges.findIndex((e, i) => mine >= e && mine < edges[i + 1]);
  $('#end-hist').innerHTML = all.length < 2 ? '' : `<p class="muted small">So haben heute alle gespielt</p><div class="hist">${bins.map((n, i) =>
    `<div class="hb${i === my ? ' me' : ''}"><span class="hn">${n || ''}</span><i style="height:${Math.max(n ? 6 : 2, n / max * 100)}%"></i><span class="hl">${labels[i]}</span></div>`).join('')}</div>`;
}

// ---------------- Archiv ----------------
function renderArchive() {
  const n = dayIndex(today());
  const days = [];
  for (let k = 1; k <= n; k++) { const d = new Date(); d.setDate(d.getDate() - k); days.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`); }
  $('#archive-list').innerHTML = days.length ? days.map(d => {
    const ds = store.get('daily.' + d), done = ds?.answers.length >= 5;
    const label = new Date(d + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
    return `<li><button class="arch${done ? ' done' : ''}" data-d="${d}"><b>#${dayIndex(d) + 1}</b><span>${label}</span><em>${done ? nf(ds.answers.reduce((s, a) => s + a.pts, 0), 0) + ' Pkt' : ds?.answers.length ? 'angefangen' : 'offen'}</em></button></li>`;
  }).join('') : '<li class="muted">Noch keine früheren Rätsel. Ab morgen findest du hier jedes vergangene Tagesrätsel.</li>';
}
$('#archive-list').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) startDaily(b.dataset.d); });

// ---------------- Profil ----------------
const TYPES = {
  none: { t: 'Noch unvermessen', d: 'Spiel mindestens 8 Runden, dann zeigt dir Spanne, wie gut du deine eigene Unsicherheit einschätzt.', w: [0.35, 0.65], hit: true },
  scared: { t: 'Der Angsthase', d: 'Du triffst fast immer, aber deine Spannen sind so breit, dass du viele Punkte verschenkst. Trau dich enger.', w: [0.15, 0.85], hit: true },
  bluff: { t: 'Der Hochstapler', d: 'Du spielst, als wüsstest du alles, und liegst dadurch oft daneben. Ein bisschen mehr Demut bringt mehr Punkte.', w: [0.44, 0.5], hit: false },
  sniper: { t: 'Der Scharfschütze', d: 'Eng und trotzdem meistens drin. Du kennst die Grenzen deines Wissens erstaunlich gut.', w: [0.42, 0.54], hit: true },
  oracle: { t: 'Das Orakel', d: 'Fast immer getroffen, und das mit engen Spannen. Entweder weißt du viel, oder du hast die Antworten auswendig gelernt.', w: [0.46, 0.52], hit: true },
  surveyor: { t: 'Die Vermesserin', d: 'Ausgewogen zwischen Mut und Vorsicht. Wenn du etwas enger setzt, wo du dir sicher bist, wird mehr daraus.', w: [0.32, 0.62], hit: true },
};
function typeIcon(t) {
  const [a, b] = t.w; const W = 84;
  return `<svg viewBox="0 0 ${W} ${W}" aria-hidden="true"><rect x="2" y="30" width="80" height="26" rx="4" fill="#111"/><rect x="5" y="33" width="74" height="20" rx="2" fill="#ffd400"/>
    ${[...Array(9)].map((_, i) => `<line x1="${10 + i * 8}" x2="${10 + i * 8}" y1="33" y2="${i % 2 ? 40 : 45}" stroke="#111" stroke-width="1.5"/>`).join('')}
    <rect x="${5 + a * 74}" y="22" width="5" height="40" rx="2" fill="#111"/><rect x="${5 + b * 74 - 5}" y="22" width="5" height="40" rx="2" fill="#111"/>
    <line x1="${5 + (t.hit ? (a + b) / 2 : b + 0.22) * 74}" x2="${5 + (t.hit ? (a + b) / 2 : b + 0.22) * 74}" y1="14" y2="66" stroke="#e4002b" stroke-width="4"/></svg>`;
}
function renderProfile() {
  const R = store.get('rounds', []), days = store.get('days', {});
  const n = R.length, hits = R.filter(r => r.h).length, hr = n ? hits / n : 0;
  const aw = n ? R.reduce((s, r) => s + r.w, 0) / n : 0, ap = n ? R.reduce((s, r) => s + (r.h ? r.p : 0), 0) / n : 0;
  let key = 'none';
  if (n >= 8) key = hr >= 0.85 ? (aw < 0.12 ? 'oracle' : 'scared') : hr < 0.5 ? 'bluff' : ap >= 450 ? 'sniper' : 'surveyor';
  const T = TYPES[key];
  let tip = '';
  if (n >= 8) tip = ` Deine Trefferquote liegt bei ${nf(hr * 100, 0)} %, die Spannen sind im Schnitt ${nf(aw * 100, 0)} % des Maßbands breit.`;
  $('#ptype').innerHTML = `${typeIcon(T)}<div><h3>${T.t}</h3><p>${T.d}${tip}</p></div>`;
  const best = Math.max(0, ...Object.values(days).map(d => d.s));
  const stats = [[n, 'Runden gespielt'], [n ? nf(hr * 100, 0) + ' %' : '–', 'Trefferquote'], [n ? nf(aw * 100, 0) + ' %' : '–', 'Ø Breite der Spanne'], [n ? nf(ap, 0) : '–', 'Ø Punkte pro Runde'], [best ? nf(best, 0) : '–', 'Bestes Tagesrätsel'], [streak(), 'Tage in Folge']];
  $('#pstats').innerHTML = stats.map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('');
  $('#pcats').innerHTML = CAT_ORDER.map(c => {
    const rs = R.filter(r => r.c === c), h = rs.filter(r => r.h).length, p = rs.length ? h / rs.length : 0;
    return `<div class="cbar"><span>${CATS[c].label}</span><span class="bar"><i style="width:${p * 100}%;background:${CATS[c].color}"></i></span><span class="v">${rs.length ? nf(p * 100, 0) + ' %' : '–'}</span></div>`;
  }).join('') + '<p class="muted small" style="margin-top:10px">Ideal sind etwa 65 bis 80 %. Darüber setzt du zu breit, darunter zu eng.</p>';
  const dk = Object.keys(days).sort().slice(-14);
  $('#pdays').innerHTML = dk.length ? `<div class="days">${dk.map(k => { const s = days[k].s; const a = Math.max(.15, Math.min(1, s / 4000)); return `<div class="day"><b style="background:color-mix(in srgb,var(--tape) ${a * 100}%,var(--line))">${nf(s, 0)}</b>${k.slice(8)}.${k.slice(5, 7)}.</div>`; }).join('')}</div>` : '<p class="muted">Noch kein Tagesrätsel beendet.</p>';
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
    s.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${ticks}${yt}<path d="${curve}" fill="none" stroke="#e0b800" stroke-width="3"/>${dots}${R.length ? '' : `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">Noch keine Runden</text>`}</svg>`;
  };
  scatterRO?.disconnect(); scatterRO = new ResizeObserver(draw); scatterRO.observe(s); draw();
}
let resetArm = false;
$('#reset-profile').onclick = () => {
  if (!resetArm) { resetArm = true; $('#reset-msg').textContent = 'Wirklich? Klick nochmal, um alle Runden und Tagesrätsel zu löschen.'; setTimeout(() => { resetArm = false; $('#reset-msg').textContent = ''; }, 4000); return; }
  try { Object.keys(localStorage).filter(k => k.startsWith('spanne.') && k !== 'spanne.pid' && k !== 'spanne.name').forEach(k => localStorage.removeItem(k)); } catch {}
  resetArm = false; $('#reset-msg').textContent = 'Profil gelöscht.'; renderProfile();
};

// ---------------- Mehrspieler ----------------
const mp = { ws: null, room: null, you: null, offset: 0, key: '', code: null, retries: 0, leaving: false, sendT: 0, pending: null, phaseDur: 1 };
const mpTape = new Tape($('#mp-tape'), { onChange: (lo, hi) => { mpRead(); mpSendRange(lo, hi); }, onCommit: (lo, hi) => mpSendRange(lo, hi, true) });
const mpReadFn = readout($('#mp-readout'), mpTape);
const mpRead = () => mp.q && mpReadFn(mp.q, mpTape.lo, mpTape.hi, 1, mp.room?.phase === 'squeeze' ? 'nur noch enger möglich' : '');

function renderMpEntry() {
  $('#mp-offline').hidden = API; $('#mp-entry').hidden = !API;
  $('#mp-name').value = store.get('name', '');
}
function mpName() { const n = $('#mp-name').value.trim().slice(0, 16); if (!n) { $('#mp-err').textContent = 'Bitte gib zuerst einen Namen ein.'; $('#mp-name').focus(); return null; } store.set('name', n); return n; }
$('#mp-create').onclick = () => { const n = mpName(); if (n) mpConnect({ t: 'create', name: n, pid: pid() }); };
$('#mp-join-form').addEventListener('submit', e => { e.preventDefault(); const n = mpName(); const c = $('#mp-code').value.trim().toUpperCase(); if (!n) return; if (!/^[A-Z]{4}$/.test(c)) { $('#mp-err').textContent = 'Der Code hat vier Buchstaben.'; return; } mpConnect({ t: 'join', code: c, name: n, pid: pid() }); });

function mpConnect(hello) {
  $('#mp-err').textContent = '';
  mp.leaving = false;
  try { mp.ws?.close(); } catch {}
  const ws = mp.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${location.pathname.replace(/[^/]*$/, '')}ws`);
  ws.onopen = () => { ws.send(JSON.stringify(hello)); mp.retries = 0; $('#netstate').textContent = ''; };
  ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch { return; } if (m.t === 'error') { $('#mp-err').textContent = m.msg; mp.code = null; show('mp'); } else if (m.t === 'state') onState(m); };
  ws.onclose = () => {
    if (mp.ws !== ws || mp.leaving || !mp.code) return;
    if (mp.retries++ < 6) { $('#netstate').textContent = 'Verbindung verloren, verbinde neu …'; setTimeout(() => mp.code && mpConnect({ t: 'join', code: mp.code, name: store.get('name', 'Anonym'), pid: pid() }), 1200 * mp.retries); }
    else { $('#netstate').textContent = 'Keine Verbindung zum Server.'; }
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
  const key = r.phase + ':' + r.round;
  const fresh = key !== mp.key; mp.key = key;
  if (fresh && r.deadline) mp.phaseDur = Math.max(1, r.deadline - r.now);
  if (location.hash !== '#raum-' + r.code) history.replaceState(null, '', '#raum-' + r.code);
  if (r.phase === 'lobby') { if (current !== 'lobby') show('lobby'); return renderLobby(r, me); }
  if (r.phase === 'final') { if (current !== 'mpfinal') show('mpfinal'); return renderFinal(r, me); }
  if (current !== 'mpgame') show('mpgame');
  renderMpGame(r, me, fresh);
}
function renderLobby(r, me) {
  const host = r.host === mp.you;
  $('#lobby-code').textContent = r.code;
  $('#lobby-players').innerHTML = r.players.map(p => `<li><i style="background:${esc(p.color)}"></i>${esc(p.name)}${p.id === mp.you ? ' <small>(du)</small>' : ''}${p.id === r.host ? ' <small>Host</small>' : ''}</li>`).join('');
  for (const [id, val] of [['#set-rounds', r.settings.rounds], ['#set-time', r.settings.tSet]]) $$(id + ' button').forEach(b => { b.classList.toggle('on', Number(b.dataset.v) === val); b.disabled = !host; });
  $('#lobby-start').hidden = !host;
  $('#lobby-wait').textContent = host ? (r.players.length < 2 ? 'Allein geht es auch, aber zu zweit macht es mehr Spaß.' : `${r.players.length} im Raum`) : 'Warte, bis der Host das Spiel startet …';
}
$$('#set-rounds button').forEach(b => b.onclick = () => mpSend({ t: 'settings', rounds: Number(b.dataset.v), tSet: mp.room.settings.tSet }));
$$('#set-time button').forEach(b => b.onclick = () => mpSend({ t: 'settings', tSet: Number(b.dataset.v), rounds: mp.room.settings.rounds }));
$('#lobby-start').onclick = () => mpSend({ t: 'start' });
$('#invite-btn').onclick = async () => {
  const link = `${location.origin}${location.pathname}#raum-${mp.room.code}`;
  try { await navigator.clipboard.writeText(link); $('#invite-msg').textContent = 'Link kopiert.'; } catch { $('#invite-msg').textContent = link; }
};

function renderMpGame(r, me, fresh) {
  const q = mp.q = r.q;
  $('#mp-round').textContent = `Runde ${r.round + 1} von ${r.total}`;
  $('#mp-phase').textContent = { set: 'Geheim setzen', squeeze: 'Squeeze', result: 'Auflösung' }[r.phase];
  $('#mp-myscore').textContent = nf(me?.score || 0, 0);
  catChip($('#mp-cat'), q); $('#mp-q').textContent = q.q;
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
  lockBtn.textContent = me?.locked ? 'Warte auf die anderen …' : r.phase === 'squeeze' ? 'So bleibt es' : 'Fertig, aufdecken';
  const res = $('#mp-result'); res.hidden = r.phase !== 'result';
  let hint = '';
  if (r.phase === 'set') hint = 'Niemand sieht deine Spanne. Leg sie fest, bevor die Zeit abläuft.';
  else if (r.phase === 'squeeze') hint = me?.sLo == null ? 'Du hast im ersten Schritt nichts gesetzt und bist diese Runde raus.' : 'Alle Spannen sind offen. Du darfst deine jetzt nur noch enger machen.';
  else {
    const best = r.players.filter(p => p.last?.bonus);
    hint = best.length ? `Engster Treffer: ${best.map(p => p.name).join(', ')} (+250 Bonus)` : 'Niemand hat getroffen.';
    $('#mp-ans').textContent = `Richtig: ${withUnit(q, fmtAns(q))}`;
    $('#mp-fact').textContent = q.fact;
  }
  $('#mp-hint').textContent = hint;
  const sorted = [...r.players].sort((a, b) => b.score - a.score);
  $('#mp-scores').innerHTML = sorted.map(p => {
    let d = '';
    if (r.phase === 'result' && p.last) d = p.last.none ? '<span class="d miss">nichts gesetzt</span>' : p.last.hit ? `<span class="d hit">+${nf(p.last.pts + p.last.bonus, 0)}</span>` : '<span class="d miss">daneben</span>';
    else d = `<span class="d">${p.locked ? 'fertig' : p.online ? '' : 'offline'}</span>`;
    return `<li><i style="background:${esc(p.color)}"></i><span class="n">${esc(p.name)}${p.id === mp.you ? ' (du)' : ''}</span>${d}<span class="t">${nf(p.score, 0)}</span></li>`;
  }).join('');
}
function timerLoop() {
  const r = mp.room, bar = $('#mp-timer');
  if (r && r.deadline && current === 'mpgame') { const left = Math.max(0, r.deadline - (Date.now() + mp.offset)); bar.style.transform = `scaleX(${left / mp.phaseDur})`; bar.style.background = left < 4000 ? 'var(--red)' : 'var(--ink)'; }
  requestAnimationFrame(timerLoop);
}
requestAnimationFrame(timerLoop);
$('#mp-lock').onclick = () => { if (mp.pending) mpSendRange(mpTape.lo, mpTape.hi, true); mpSend({ t: 'lock' }); };

function renderFinal(r, me) {
  const sorted = [...r.players].sort((a, b) => b.score - a.score);
  $('#final-title').textContent = sorted[0] ? `${sorted[0].name} gewinnt` : 'Endstand';
  $('#final-list').innerHTML = sorted.map((p, i) => `<li><span class="pl">${i + 1}.</span><i style="background:${esc(p.color)};width:24px;height:24px;border-radius:50%"></i><span>${esc(p.name)}${p.id === mp.you ? ' (du)' : ''}<small>${p.hits} von ${p.rounds} getroffen</small></span><span class="ps">${nf(p.score, 0)}</span></li>`).join('');
  const host = r.host === mp.you;
  $('#final-again').hidden = !host; $('#final-lobby').hidden = !host;
  $('#final-wait').textContent = host ? '' : 'Der Host entscheidet, ob es weitergeht.';
}
$('#final-again').onclick = () => mpSend({ t: 'start' });
$('#final-lobby').onclick = () => mpSend({ t: 'lobby' });

// ---------------- Start ----------------
$('#qcount').textContent = QUESTIONS.length;
(async () => {
  show('home');
  API = await checkServer();
  if (API) renderHome();
  const h = location.hash.match(/^#raum-([A-Za-z]{4})$/);
  if (h) {
    show('mp'); $('#mp-code').value = h[1].toUpperCase();
    if (API && store.get('name')) mpConnect({ t: 'join', code: h[1].toUpperCase(), name: store.get('name'), pid: pid() });
  }
})();
