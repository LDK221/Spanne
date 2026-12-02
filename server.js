// SPANNE – Server: liefert die Website aus, betreibt Live-Räume (WebSocket), Bestenlisten und Freundesgruppen.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { QUESTIONS, CAT_ORDER, scoreRange, shuffle, rng, dailyQuestions, timelineEvents, timelineScore } from './public/questions.js';
import { createStore } from './store.js';
import { createFeatures } from './features.js';
import { impressum, datenschutz, operator } from './legal.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PORT = Number(process.env.PORT) || 3000;

const T_SET = 20_000, T_SQUEEZE = 12_000, T_RESULT = 8_000, T_QUICK_START = 15_000;
const BONUS = 250;
const COLORS = ['#e4002b', '#0057b8', '#00875a', '#7a3cff', '#d35400', '#0b7285', '#c2185b', '#5d4037'];

const store = await createStore({ dataDir: DATA_DIR });
const features = createFeatures(store);

// ---------------- Hilfen ----------------
const cleanName = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Anonym';
const cleanGroupName = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24);
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isPid = s => typeof s === 'string' && s.length >= 8 && s.length <= 64;
function dateNear(s) { const d = Date.parse(s + 'T12:00:00Z'); return Math.abs(d - Date.now()) < 2 * 864e5; }
const iso = d => d.toISOString().slice(0, 10);
function addDays(date, n) { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
function weekOf(date) { const d = new Date(date + 'T12:00:00Z'); const back = (d.getUTCDay() + 6) % 7; const from = addDays(date, -back); return [from, addDays(from, 6)]; }
function monthOf(date) { const [y, m] = date.split('-').map(Number); const last = new Date(Date.UTC(y, m, 0)).getUTCDate(); return [`${date.slice(0, 7)}-01`, `${date.slice(0, 7)}-${String(last).padStart(2, '0')}`]; }
const GCODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newGroupCode = () => Array.from({ length: 6 }, () => GCODE[Math.floor(Math.random() * GCODE.length)]).join('');

function sumUp(rows) {
  const by = new Map();
  for (const r of rows) {
    const e = by.get(r.pid) || { pid: r.pid, name: r.name, total: 0, days: 0, byDate: {} };
    e.total += r.score; e.days++; e.byDate[r.date] = { score: r.score, grid: r.grid }; e.name = r.name;
    by.set(r.pid, e);
  }
  return [...by.values()].sort((a, b) => b.total - a.total || b.days - a.days);
}

// ---------------- API ----------------
async function leaderboard(date, pid) {
  const list = (await store.dayScores(date)).sort((a, b) => b.score - a.score || a.t - b.t);
  const withH = list.filter(e => Array.isArray(e.h));
  const qhit = [0, 1, 2, 3, 4].map(i => withH.length ? withH.filter(e => e.h[i]).length / withH.length : null);
  return {
    date, count: list.length, qhit, qn: withH.length, all: list.map(e => e.score),
    top: list.slice(0, 50).map(e => ({ name: e.name, score: e.score, grid: e.grid, me: e.pid === pid })),
  };
}

async function ranking(period, ref, pid) {
  const [from, to] = period === 'month' ? monthOf(ref) : weekOf(ref);
  const all = sumUp(await store.rangeScores(from, to));
  const idx = all.findIndex(e => e.pid === pid);
  let lastMonth = null;
  if (period === 'month') {
    const [lf, lt] = monthOf(addDays(from, -1));
    const top = sumUp(await store.rangeScores(lf, lt)).slice(0, 3);
    if (top.length) lastMonth = { from: lf, top: top.map(e => ({ name: e.name, total: e.total, me: e.pid === pid })) };
  }
  return {
    period, from, to, count: all.length, lastMonth,
    top: all.slice(0, 50).map(e => ({ name: e.name, total: e.total, days: e.days, me: e.pid === pid })),
    me: idx >= 0 ? { rank: idx + 1, total: all[idx].total, days: all[idx].days } : null,
  };
}

async function groupView(code, date, pid) {
  const g = await store.getGroup(code);
  if (!g) return null;
  const mem = await store.members(code);
  const pids = mem.map(m => m.pid);
  const [from, to] = weekOf(date);
  const [lf, lt] = weekOf(addDays(from, -7));
  const week = sumUp(await store.rangeScores(from, to, pids));
  const last = sumUp(await store.rangeScores(lf, lt, pids));
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const rows = mem.map(m => {
    const w = week.find(e => e.pid === m.pid);
    return {
      name: w?.name || m.name, me: m.pid === pid,
      total: w?.total || 0, played: w?.days || 0,
      today: w?.byDate[date] || null,
      days: days.map(d => w?.byDate[d]?.score ?? null),
    };
  }).sort((a, b) => b.total - a.total || b.played - a.played);
  return {
    code: g.code, name: g.name, from, to, days, members: rows, isMember: pids.includes(pid),
    lastWinner: last[0] ? { name: last[0].name, total: last[0].total } : null,
  };
}

async function readBody(req, max = 4000) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', c => { body += c; if (body.length > max) { reject(new Error('too big')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

async function postScore(b) {
  const { date, pid, name, grid, answers } = b;
  if (!isDate(date) || !dateNear(date)) return [400, { error: 'date' }];
  if (!isPid(pid)) return [400, { error: 'pid' }];
  if (!Array.isArray(answers) || answers.length !== 5) return [400, { error: 'answers' }];
  // Der Server rechnet die Punkte aus den Spannen selbst nach
  const qs = dailyQuestions(date); let total = 0, jokers = 0; const h = [];
  for (let i = 0; i < 5; i++) {
    const a = answers[i] || {}, lo = Number(a.lo), hi = Number(a.hi);
    if (a.id !== qs[i].id || !Number.isFinite(lo) || !Number.isFinite(hi) || lo > hi) return [400, { error: 'answers' }];
    const r = scoreRange(qs[i], lo, hi);
    if (a.joker) jokers++;
    total += a.joker ? (r.hit ? r.pts * 2 : -300) : r.pts;
    h.push(r.hit ? 1 : 0);
  }
  if (jokers > 1) return [400, { error: 'joker' }];
  const nm = cleanName(name);
  await store.setName(pid, nm);
  await store.addScore({ date, pid, name: nm, score: total, grid: String(grid || '').slice(0, 40), h });
  return [200, await leaderboard(date, pid)];
}

async function postGroup(b) {
  const { action, pid } = b;
  if (!isPid(pid)) return [400, { error: 'pid' }];
  if (b.pname) await store.setName(pid, cleanName(b.pname));
  if (action === 'create') {
    const name = cleanGroupName(b.name); if (!name) return [400, { error: 'name' }];
    let code; do { code = newGroupCode(); } while (await store.getGroup(code));
    await store.createGroup(code, name, pid); await store.addMember(code, pid);
    return [200, { code }];
  }
  const code = String(b.code || '').toUpperCase().trim();
  const g = await store.getGroup(code); if (!g) return [404, { error: 'group' }];
  if (action === 'join') {
    if ((await store.members(code)).length >= 50) return [400, { error: 'full' }];
    await store.addMember(code, pid); return [200, { code }];
  }
  if (action === 'leave') { await store.removeMember(code, pid); return [200, { ok: true }]; }
  return [400, { error: 'action' }];
}

// ---------------- HTTP ----------------
// Kopf mit Link-Vorschau (WhatsApp, iMessage …) und Icons für „Zum Home-Bildschirm“
function HEAD(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const base = `${proto}://${host}`;
  const t = 'Spanne – das Schätzspiel', d = 'Tipp keinen Wert, sondern einen Bereich. Je enger, desto mehr Punkte. Daneben gibt es null. Jeden Tag 5 neue Fragen.';
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${operator().private ? '<meta name="robots" content="noindex, nofollow">' : ''}
<meta property="og:type" content="website"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}">
<meta property="og:image" content="${base}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${base}/og.png">
<link rel="apple-touch-icon" href="/icon-180.png"><link rel="manifest" href="/manifest.webmanifest">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Spanne">
</head><body>`;
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

function sendJson(res, code, obj) { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); }

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (operator().private) res.setHeader('x-robots-tag', 'noindex, nofollow');
  if (url.pathname === '/robots.txt') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end(operator().private ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n'); }
  let p0 = null;
  const P = url.pathname, Q = k => url.searchParams.get(k);
  try {
    if (P === '/api/health') return sendJson(res, 200, { ok: true, rooms: rooms.size, waiting: quickWaiting(), store: store.kind, impressum: operator().complete });
    if (P === '/api/leaderboard' && req.method === 'GET') {
      if (!isDate(Q('date'))) return sendJson(res, 400, { error: 'date' });
      return sendJson(res, 200, await leaderboard(Q('date'), Q('pid')));
    }
    if (P === '/api/ranking' && req.method === 'GET') {
      if (!isDate(Q('date'))) return sendJson(res, 400, { error: 'date' });
      return sendJson(res, 200, await ranking(Q('period') === 'month' ? 'month' : 'week', Q('date'), Q('pid')));
    }
    if (P === '/api/group' && req.method === 'GET') {
      if (!isDate(Q('date'))) return sendJson(res, 400, { error: 'date' });
      const v = await groupView(String(Q('code') || '').toUpperCase(), Q('date'), Q('pid'));
      return v ? sendJson(res, 200, v) : sendJson(res, 404, { error: 'group' });
    }
    // Tagesmodus Zeitstrahl: eigene Bestenliste (gespeichert unter dem Datum mit vorangestelltem Z)
    if (P === '/api/zeit' && req.method === 'GET') {
      if (!isDate(Q('date'))) return sendJson(res, 400, { error: 'date' });
      return sendJson(res, 200, await leaderboard('Z' + Q('date'), Q('pid')));
    }
    if (P === '/api/zeit' && req.method === 'POST') {
      const b = await readBody(req);
      if (!isDate(b.date) || !dateNear(b.date)) return sendJson(res, 400, { error: 'date' });
      if (!isPid(b.pid) || !Array.isArray(b.order)) return sendJson(res, 400, { error: 'input' });
      const r = timelineScore(timelineEvents(b.date), b.order.map(Number));
      if (!r) return sendJson(res, 400, { error: 'order' });
      const nm = cleanName(b.name); await store.setName(b.pid, nm);
      const grid = r.marks.map(m => ['🟥', '🟨', '🟩'][m]).join('');
      await store.addScore({ date: 'Z' + b.date, pid: b.pid, name: nm, score: r.score, grid, h: r.marks });
      return sendJson(res, 200, await leaderboard('Z' + b.date, b.pid));
    }
    if (P === '/api/score' && req.method === 'POST') { const [c, o] = await postScore(await readBody(req)); return sendJson(res, c, o); }
    if (P === '/api/group' && req.method === 'POST') { const [c, o] = await postGroup(await readBody(req)); return sendJson(res, c, o); }
    if (P.startsWith('/api/')) {
      const done = await features.handle(req, res, url, { readBody, sendJson, live: () => ({ rooms: rooms.size, waiting: quickWaiting() }) });
      if (done === false) return sendJson(res, 404, { error: 'not found' });
      return;
    }
    if (P === '/admin' || P === '/admin/') { p0 = '/admin.html'; }
    if (/^\/(impressum|imprint)\/?$/.test(P)) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(impressum()); }
    if (/^\/(datenschutz|privacy)\/?$/.test(P)) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(datenschutz()); }
  } catch (e) { console.error(e); return sendJson(res, 500, { error: 'server' }); }

  // statische Dateien
  let p; try { p = p0 || decodeURIComponent(P); } catch { res.writeHead(400); return res.end(); }
  if (p === '/' || !path.extname(p)) p = '/index.html';
  if (p === '/sw.js') res.setHeader('service-worker-allowed', '/');
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Nicht gefunden'); }
    const img = /\.(png|jpe?g|webp)$/.test(file);
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': img ? 'public, max-age=604800' : 'no-cache' });
    // index.html ist ohne Grundgerüst geschrieben (damit es auch als Claude-Artifact läuft) – hier ergänzen
    if (file.endsWith('index.html') && !/^\s*<!doctype/i.test(buf.toString('utf8', 0, 30))) return res.end(HEAD(req) + buf + '</body></html>');
    res.end(buf);
  });
});

// ---------------- Räume ----------------
const rooms = new Map();
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
function newCode() { let c; do { c = Array.from({ length: 4 }, () => ALPH[Math.floor(Math.random() * ALPH.length)]).join(''); } while (rooms.has(c)); return c; }

function pickQuestions(n) {
  const r = rng(Math.floor(Math.random() * 2e9) + 1);
  const ALL = [...QUESTIONS.filter(q => !q.off), ...features.community()];
  const cats = shuffle([...new Set(ALL.map(q => q.cat))], r);
  const byCat = Object.fromEntries(cats.map(c => [c, shuffle(ALL.filter(q => q.cat === c), r)]));
  const out = []; let i = 0;
  while (out.length < n) { const c = cats[i % cats.length]; const q = byCat[c][Math.floor(i / cats.length) % byCat[c].length]; if (!out.includes(q)) out.push(q); i++; }
  return out;
}

function publicQ(q, reveal) { const { a, fact, ...rest } = q; return reveal ? q : rest; }

function view(room, me) {
  const q = room.qs[room.round];
  const showRanges = room.phase !== 'set';
  return {
    t: 'state', you: me.id,
    room: {
      code: room.code, host: room.host, phase: room.phase, round: room.round, total: room.total, public: !!room.public,
      deadline: room.deadline, now: Date.now(), settings: room.settings,
      q: q && room.phase !== 'lobby' ? publicQ(q, room.phase === 'result' || room.phase === 'final') : null,
      players: [...room.players.values()].map(p => ({
        id: p.id, name: p.name, color: p.color, score: p.score, online: p.online, locked: p.locked,
        lo: showRanges || p.id === me.id ? p.lo : null, hi: showRanges || p.id === me.id ? p.hi : null,
        has: p.lo != null, sLo: p.sLo, sHi: p.sHi,
        last: room.phase === 'result' || room.phase === 'final' ? p.last : null,
        hits: p.hits, rounds: p.rounds,
      })),
    },
  };
}

function broadcast(room) { for (const p of room.players.values()) if (p.ws && p.ws.readyState === 1) p.ws.send(JSON.stringify(view(room, p))); }

function setPhase(room, phase, ms) {
  clearTimeout(room.timer);
  room.phase = phase;
  room.deadline = ms ? Date.now() + ms : null;
  if (ms) room.timer = setTimeout(() => advance(room), ms);
  broadcast(room);
}

function startGame(room) {
  room.total = room.settings.rounds; room.round = 0; room.qs = pickQuestions(room.total);
  for (const [id, p] of room.players) { if (!p.online) room.players.delete(id); else { p.score = 0; p.hits = 0; p.rounds = 0; } }
  startRound(room);
}

function startRound(room) {
  for (const p of room.players.values()) { p.lo = p.hi = p.sLo = p.sHi = null; p.locked = false; p.last = null; }
  setPhase(room, 'set', room.settings.tSet);
}

function resolve(room) {
  const q = room.qs[room.round];
  const res = [];
  for (const p of room.players.values()) {
    if (p.lo == null) { p.last = { hit: false, pts: 0, w: null, bonus: 0, none: true }; continue; }
    const r = scoreRange(q, p.lo, p.hi);
    p.last = { ...r, bonus: 0 };
    if (r.hit && r.pts > 0) res.push(p); // Bonus nur für echte Treffer mit Punkten
  }
  if (res.length) {
    const best = Math.min(...res.map(p => p.last.w));
    for (const p of res) if (p.last.w - best < 1e-9) p.last.bonus = BONUS;
  }
  for (const p of room.players.values()) { p.rounds++; if (p.last.hit) p.hits++; p.score += p.last.pts + p.last.bonus; }
}

function advance(room) {
  if (room.phase === 'lobby') { if (room.public && onlineCount(room) >= 2) startGame(room); return; }
  if (room.phase === 'set') {
    for (const p of room.players.values()) { p.locked = false; p.sLo = p.lo; p.sHi = p.hi; }
    setPhase(room, 'squeeze', T_SQUEEZE);
  } else if (room.phase === 'squeeze') {
    resolve(room); setPhase(room, 'result', T_RESULT);
  } else if (room.phase === 'result') {
    if (room.round + 1 >= room.total) setPhase(room, 'final', 0);
    else { room.round++; startRound(room); }
  }
}

const onlineCount = room => [...room.players.values()].filter(p => p.online).length;
function maybeAllLocked(room) {
  const active = [...room.players.values()].filter(p => p.online);
  if (active.length && active.every(p => p.locked)) advance(room);
}
// Öffentliche Räume starten von selbst, sobald zwei Leute da sind
function quickCheck(room) {
  if (!room.public || room.phase !== 'lobby') return;
  const n = onlineCount(room);
  if (n >= 2 && !room.deadline) setPhase(room, 'lobby', n >= 8 ? 3000 : T_QUICK_START);
  else if (n < 2 && room.deadline) setPhase(room, 'lobby', 0);
  else if (n >= 8 && room.deadline - Date.now() > 3000) setPhase(room, 'lobby', 3000);
}
function quickWaiting() { let n = 0; for (const r of rooms.values()) if (r.public && r.phase === 'lobby') n += onlineCount(r); return n; }
function findQuickRoom() {
  let best = null;
  for (const r of rooms.values()) if (r.public && r.phase === 'lobby' && r.players.size < 8 && (!best || r.players.size > best.players.size)) best = r;
  return best;
}

function touch(room) { room.lastActive = Date.now(); }
const err = (ws, code) => ws.send(JSON.stringify({ t: 'error', code }));

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 2048 });

wss.on('connection', ws => {
  let room = null, me = null;
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;

    if (m.t === 'create' || m.t === 'join' || m.t === 'quick') {
      const pid = typeof m.pid === 'string' ? m.pid.slice(0, 64) : Math.random().toString(36).slice(2);
      if (room && me && room.players.get(me.id) === me) { room.players.delete(me.id); leaveCleanup(room); }
      if (m.t === 'create' || (m.t === 'quick' && !(room = findQuickRoom()))) {
        const code = newCode();
        room = { code, host: pid, phase: 'lobby', round: 0, total: 7, qs: [], players: new Map(), timer: null, deadline: null, settings: { rounds: 7, tSet: T_SET }, lastActive: Date.now(), public: m.t === 'quick' };
        rooms.set(code, room);
      } else if (m.t === 'join') {
        room = rooms.get(String(m.code || '').toUpperCase().trim());
        if (!room) return err(ws, 'noroom');
        if (!room.players.has(pid)) {
          if (room.players.size >= 8) { room = null; return err(ws, 'full'); }
          if (room.phase !== 'lobby' && room.phase !== 'final') { room = null; return err(ws, 'running'); }
        }
      }
      me = room.players.get(pid);
      if (me) { if (me.ws && me.ws !== ws) try { me.ws.close(); } catch {} me.ws = ws; me.online = true; me.name = cleanName(m.name); }
      else {
        const used = new Set([...room.players.values()].map(p => p.color));
        me = { id: pid, name: cleanName(m.name), color: COLORS.find(c => !used.has(c)) || COLORS[0], ws, online: true, score: 0, hits: 0, rounds: 0, lo: null, hi: null, sLo: null, sHi: null, locked: false, last: null };
        room.players.set(pid, me);
      }
      if (!room.players.has(room.host) || !room.players.get(room.host).online) room.host = pid;
      touch(room); broadcast(room); quickCheck(room);
      return;
    }
    if (!room || !me) return;
    touch(room);
    const isHost = room.host === me.id && !room.public;

    if (m.t === 'settings' && isHost && room.phase === 'lobby') {
      const r = Number(m.rounds); if ([5, 7, 10].includes(r)) room.settings.rounds = r;
      const ts = Number(m.tSet); if ([15000, 20000, 30000].includes(ts)) room.settings.tSet = ts;
      broadcast(room);
    } else if (m.t === 'start' && isHost && (room.phase === 'lobby' || room.phase === 'final')) {
      startGame(room);
    } else if (m.t === 'range' && (room.phase === 'set' || room.phase === 'squeeze') && !me.locked) {
      const q = room.qs[room.round];
      let lo = Number(m.lo), hi = Number(m.hi);
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) return;
      if (lo > hi) [lo, hi] = [hi, lo];
      lo = Math.max(q.min, lo); hi = Math.min(q.max, hi);
      if (room.phase === 'squeeze') {
        if (me.sLo == null) return; // wer im ersten Durchgang nichts gesetzt hat, darf nicht mehr einsteigen
        lo = Math.max(lo, me.sLo); hi = Math.min(hi, me.sHi); if (lo > hi) lo = hi;
      }
      me.lo = lo; me.hi = hi;
      broadcast(room);
    } else if (m.t === 'lock' && (room.phase === 'set' || room.phase === 'squeeze')) {
      if (me.lo == null && room.phase === 'set') return;
      me.locked = true; broadcast(room); maybeAllLocked(room);
    } else if (m.t === 'lobby' && isHost && room.phase === 'final') {
      for (const p of room.players.values()) { p.score = 0; p.hits = 0; p.rounds = 0; p.last = null; }
      setPhase(room, 'lobby', 0);
    } else if (m.t === 'leave') {
      room.players.delete(me.id); leaveCleanup(room); me = null; room = null;
    }
  });
  ws.on('close', () => {
    if (!room || !me || me.ws !== ws) return;
    me.online = false; me.ws = null;
    if (room.phase === 'lobby' || room.phase === 'final') room.players.delete(me.id);
    leaveCleanup(room);
  });
});

function leaveCleanup(room) {
  const online = [...room.players.values()].filter(p => p.online);
  if (!online.length) { clearTimeout(room.timer); rooms.delete(room.code); return; }
  if (!online.some(p => p.id === room.host)) room.host = online[0].id;
  broadcast(room);
  quickCheck(room);
  if (room.phase === 'set' || room.phase === 'squeeze') maybeAllLocked(room);
}

setInterval(() => { for (const [c, r] of rooms) if (Date.now() - r.lastActive > 30 * 60_000) { clearTimeout(r.timer); rooms.delete(c); } }, 60_000);

server.listen(PORT, () => console.log(`SPANNE läuft auf http://localhost:${PORT}`));
