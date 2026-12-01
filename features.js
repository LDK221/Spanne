// Zusatzfunktionen: Fragen melden, Fragen einreichen, Community-Fragen, Admin-Bereich, Push-Erinnerungen.
import webpush from 'web-push';
import { QUESTIONS, CAT_ORDER2 as CAT_ORDER, dailyQuestions, scoreRange } from './public/questions.js';

const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const cut = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f<>]/g, '').trim().slice(0, n);
const isPid = s => typeof s === 'string' && s.length >= 8 && s.length <= 64;
const berlin = (opts) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', ...opts }).format(new Date());
const berlinDate = () => berlin({ year: 'numeric', month: '2-digit', day: '2-digit' });
const berlinHour = () => Number(berlin({ hour: '2-digit', hourCycle: 'h23' }));
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

// Korrekturen an Fragen (Antwort, Skala, Fakt, ausblenden), gespeichert in der Datenbank und beim Start angewandt
const ORIGINAL = new Map();
export function applyOverrides(list, ov) {
  for (const q of list) {
    if (!ORIGINAL.has(q.id)) ORIGINAL.set(q.id, { a: q.a, min: q.min, max: q.max, fact: q.fact, off: false });
    Object.assign(q, ORIGINAL.get(q.id), ov[q.id] || {});
  }
}

export function createFeatures(store) {
  let overrides = {};
  (async () => { try { overrides = JSON.parse((await store.getKV('overrides')) || '{}'); applyOverrides(QUESTIONS, overrides); } catch (e) { console.error('Korrekturen', e.message); } })();
  // ---------- Community-Fragen (für Training und Live-Spiel) ----------
  let community = [];
  async function loadCommunity() {
    try {
      community = (await store.submissions('ok')).map(x => ({ ...x.data, id: 100000 + x.id, community: true, by: x.name })).filter(q => CAT_ORDER.includes(q.cat));
    } catch (e) { console.error('Community-Fragen', e.message); }
  }
  loadCommunity();

  // ---------- Push ----------
  let vapid = null;
  async function ensureVapid() {
    if (vapid) return vapid;
    let v = await store.getKV('vapid');
    if (!v) { v = JSON.stringify(webpush.generateVAPIDKeys()); await store.setKV('vapid', v); }
    vapid = JSON.parse(v);
    return vapid;
  }
  async function sendReminders(origin, force = false) {
    const day = berlinDate();
    if (!force && berlinHour() < 18) return { skipped: 'zu früh' };
    if (!force && (await store.getKV('reminded')) === day) return { skipped: 'heute schon gesendet' };
    if (!force) await store.setKV('reminded', day);
    const v = await ensureVapid();
    webpush.setVapidDetails((await store.getKV('origin')) || origin || 'https://spanne.onrender.com', v.publicKey, v.privateKey);
    const played = new Set([...(await store.dayScores(day)), ...(await store.dayScores(addDays(day, -1)))].filter(e => e.t > Date.now() - 20 * 3600e3).map(e => e.pid));
    const subs = await store.allPush();
    let sent = 0, gone = 0;
    for (const s of subs) {
      if (played.has(s.pid)) continue;
      const en = s.lang === 'en';
      const payload = JSON.stringify({ title: 'Spanne', body: en ? 'Today’s puzzle is waiting. Keep your streak alive!' : 'Dein Tagesrätsel wartet. Halte deine Serie am Leben!', url: '/' });
      try { await webpush.sendNotification(typeof s.sub === 'string' ? JSON.parse(s.sub) : s.sub, payload, { TTL: 6 * 3600 }); sent++; }
      catch (e) { if (e.statusCode === 404 || e.statusCode === 410) { await store.removePush(s.endpoint); gone++; } }
    }
    return { sent, gone, subs: subs.length };
  }

  // ---------- Admin-Statistik ----------
  async function adminStats(extra) {
    const today = berlinDate(), from = addDays(today, -29);
    const rows = await store.rangeScores(from, today);
    const perDay = {};
    for (const r of rows) perDay[r.date] = (perDay[r.date] || 0) + 1;
    const days = Array.from({ length: 14 }, (_, i) => addDays(today, -13 + i)).map(d => ({ date: d, players: perDay[d] || 0 }));
    // Schwierigkeit: Trefferquote je Frage der letzten 30 Tage
    const qstat = new Map();
    for (let d = from; d <= today; d = addDays(d, 1)) {
      const list = (await store.dayScores(d)).filter(e => Array.isArray(e.h));
      if (!list.length) continue;
      dailyQuestions(d).forEach((q, i) => {
        const s = qstat.get(q.id) || { id: q.id, q: q.q, cat: q.cat, date: d, n: 0, hits: 0 };
        s.n += list.length; s.hits += list.filter(e => e.h[i]).length; qstat.set(q.id, s);
      });
    }
    const questions = [...qstat.values()].map(s => ({ ...s, rate: s.n ? s.hits / s.n : 0 })).sort((a, b) => a.rate - b.rate);
    const todayList = await store.dayScores(today);
    return {
      today, players: todayList.length, avg: todayList.length ? Math.round(todayList.reduce((a, e) => a + e.score, 0) / todayList.length) : 0,
      days, questions, groups: await store.countGroups(), pushSubs: (await store.allPush()).length,
      openReports: (await store.reports(true)).length, impressum: !!(process.env.IMPRESSUM_NAME && process.env.IMPRESSUM_ANSCHRIFT && process.env.IMPRESSUM_EMAIL), contact: !!process.env.IMPRESSUM_EMAIL, newSubmissions: (await store.submissions('new')).length, store: store.kind, ...extra,
    };
  }

  // ---------- Eigenes Quiz ----------
  const QC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const newQuizCode = () => Array.from({ length: 6 }, () => QC[Math.floor(Math.random() * QC.length)]).join('');
  // Skala zufällig verschoben, damit die Lage der Antwort auf dem Maßband nichts verrät
  function quizScale(a, year) {
    const r = Math.random();
    if (year) { const span = 150; const min = Math.round(a - 30 - r * 90); return { min, max: min + span, scale: 'lin', unit: 'year', cat: 'wann' }; }
    if (a > 0) { const e = Math.floor(Math.log10(a)), lo = e - 1 - Math.floor(r * 2.999); return { min: 10 ** lo, max: 10 ** (lo + 4), scale: 'log', cat: 'viele' }; }
    const span = Math.max(100, Math.abs(a) * 4); const min = Math.round(a - span * (0.2 + r * 0.6)); return { min, max: min + span, scale: 'lin', cat: 'viele' };
  }
  function quizView(z, results, pid) {
    const qs = z.data.questions.map((q, i) => ({ id: 900001 + i, quiz: true, ...q }));
    return {
      code: z.code, title: z.title, by: z.name, mine: z.pid === pid, questions: qs,
      played: results.some(r => r.pid === pid), count: results.length,
      results: results.slice(0, 100).map(r => ({ name: r.name, score: r.score, me: r.pid === pid, answers: r.pid === pid ? r.answers : undefined })),
    };
  }

  // ---------- Anfragen ----------
  const reportLimit = new Map();
  return {
    community: () => community,
    async handle(req, res, url, { readBody, sendJson, live }) {
      const P = url.pathname;
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const origin = host ? `${req.headers['x-forwarded-proto'] || 'https'}://${host}` : null;

      if (P === '/api/report' && req.method === 'POST') {
        const b = await readBody(req);
        if (!isPid(b.pid)) return sendJson(res, 400, { error: 'pid' });
        const now = Date.now(), list = (reportLimit.get(b.pid) || []).filter(t => t > now - 3600e3);
        if (list.length >= 20) return sendJson(res, 429, { error: 'limit' });
        reportLimit.set(b.pid, [...list, now]);
        const qid = Number(b.qid);
        if (!QUESTIONS.some(q => q.id === qid) && !community.some(q => q.id === qid)) return sendJson(res, 400, { error: 'qid' });
        await store.addReport({ qid, reason: cut(b.reason, 30), note: cut(b.note, 500), pid: b.pid, lang: b.lang === 'en' ? 'en' : 'de' });
        return sendJson(res, 200, { ok: true });
      }
      if (P === '/api/submit' && req.method === 'POST') {
        const b = await readBody(req);
        if (!isPid(b.pid)) return sendJson(res, 400, { error: 'pid' });
        if (await store.countSubmissions(b.pid, Date.now() - 864e5) >= 5) return sendJson(res, 429, { error: 'limit' });
        const a = Number(String(b.a).replace(',', '.'));
        const data = { cat: CAT_ORDER.includes(b.cat) ? b.cat : 'viele', q: cut(b.q, 200), a, unit: cut(b.unit, 20), fact: cut(b.fact, 400), source: cut(b.source, 300) };
        if (data.q.length < 10 || !Number.isFinite(a)) return sendJson(res, 400, { error: 'input' });
        await store.addSubmission(b.pid, cut(b.name, 16) || 'Anonym', data);
        return sendJson(res, 200, { ok: true });
      }
      // Alle Daten zu einer Spieler-Kennung löschen (Art. 17 DSGVO)
      if (P === '/api/forget' && req.method === 'POST') {
        const b = await readBody(req);
        if (!isPid(b.pid)) return sendJson(res, 400, { error: 'pid' });
        await store.forget(b.pid); await loadCommunity();
        return sendJson(res, 200, { ok: true });
      }
      if (P === '/api/quiz' && req.method === 'GET') {
        const z = await store.getQuiz(String(url.searchParams.get('code') || '').toUpperCase());
        if (!z) return sendJson(res, 404, { error: 'quiz' });
        return sendJson(res, 200, quizView(z, await store.quizResults(z.code), url.searchParams.get('pid')));
      }
      if (P === '/api/quiz' && req.method === 'POST') {
        const b = await readBody(req, 20000);
        if (!isPid(b.pid)) return sendJson(res, 400, { error: 'pid' });
        const name = cut(b.name, 16) || 'Anonym';
        if (b.action === 'create') {
          if (await store.countQuizzes(b.pid, Date.now() - 864e5) >= 10) return sendJson(res, 429, { error: 'limit' });
          const title = cut(b.title, 60); if (title.length < 2) return sendJson(res, 400, { error: 'title' });
          const list = Array.isArray(b.questions) ? b.questions.slice(0, 10) : [];
          const questions = [];
          for (const x of list) {
            const q = cut(x.q, 150), raw = String(x.a ?? '').trim().replace(/\s/g, '').replace(',', '.'), a = Number(raw), year = !!x.year;
            if (q.length < 5 || raw === '' || !Number.isFinite(a) || Math.abs(a) > 1e12 || (year && (a % 1 !== 0 || a < -5000 || a > 3000))) return sendJson(res, 400, { error: 'question', index: questions.length });
            const dec = year ? 0 : Math.min(3, (raw.split('.')[1] || '').length);
            questions.push({ q, a, dec, unit: year ? 'year' : cut(x.unit, 15), fact: cut(x.note, 200), ...quizScale(a, year), ...(year ? { unit: 'year' } : {}) });
          }
          if (questions.length < 3) return sendJson(res, 400, { error: 'few' });
          let code; do { code = newQuizCode(); } while (await store.getQuiz(code));
          await store.createQuiz(code, title, b.pid, name, { questions });
          return sendJson(res, 200, { code });
        }
        if (b.action === 'play') {
          const z = await store.getQuiz(String(b.code || '').toUpperCase());
          if (!z) return sendJson(res, 404, { error: 'quiz' });
          const qs = z.data.questions, ans = Array.isArray(b.answers) ? b.answers : [];
          if (ans.length !== qs.length) return sendJson(res, 400, { error: 'answers' });
          let score = 0; const saved = [];
          for (let i = 0; i < qs.length; i++) {
            const lo = Number(ans[i]?.lo), hi = Number(ans[i]?.hi);
            if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo > hi) return sendJson(res, 400, { error: 'answers' });
            const r = scoreRange(qs[i], lo, hi); score += r.pts; saved.push({ lo, hi, pts: r.pts, hit: r.hit });
          }
          if (z.pid !== b.pid) await store.addQuizResult(z.code, b.pid, name, score, saved);
          return sendJson(res, 200, quizView(z, await store.quizResults(z.code), b.pid));
        }
        return sendJson(res, 400, { error: 'action' });
      }
      if (P === '/api/overrides' && req.method === 'GET') return sendJson(res, 200, { overrides });
      if (P === '/api/community' && req.method === 'GET') return sendJson(res, 200, { questions: community });

      if (P === '/api/push/key') { const v = await ensureVapid(); return sendJson(res, 200, { key: v.publicKey }); }
      if (P === '/api/push/subscribe' && req.method === 'POST') {
        const b = await readBody(req, 6000);
        if (!isPid(b.pid) || !b.sub?.endpoint || !/^https:\/\//.test(b.sub.endpoint)) return sendJson(res, 400, { error: 'sub' });
        await store.savePush({ endpoint: b.sub.endpoint, keys: b.sub.keys, expirationTime: b.sub.expirationTime ?? null }, b.pid, b.lang === 'en' ? 'en' : 'de');
        if (origin && !(await store.getKV('origin'))) await store.setKV('origin', origin);
        return sendJson(res, 200, { ok: true });
      }
      if (P === '/api/push/unsubscribe' && req.method === 'POST') {
        const b = await readBody(req, 6000);
        if (b.endpoint) await store.removePush(String(b.endpoint));
        return sendJson(res, 200, { ok: true });
      }
      // Täglicher Auslöser (z. B. GitHub Actions). Sendet höchstens einmal pro Tag und erst ab 18 Uhr.
      if (P === '/api/cron/remind') return sendJson(res, 200, await sendReminders(origin));

      // ---------- Admin ----------
      if (P.startsWith('/api/admin/')) {
        if (ADMIN_TOKEN.length < 8) return sendJson(res, 503, { error: 'no-token' });
        if (req.headers['x-admin-token'] !== ADMIN_TOKEN) return sendJson(res, 401, { error: 'token' });
        if (P === '/api/admin/stats') return sendJson(res, 200, await adminStats(live()));
        if (P === '/api/admin/reports') {
          const list = await store.reports(true);
          const all = [...QUESTIONS, ...community];
          return sendJson(res, 200, { reports: list.map(r => { const q = all.find(x => x.id === r.qid); return { ...r, q: q?.q, a: q?.a, unit: q?.unit, fact: q?.fact }; }) });
        }
        if (P === '/api/admin/report-done' && req.method === 'POST') { const b = await readBody(req); await store.reportDone(Number(b.id)); return sendJson(res, 200, { ok: true }); }
        if (P === '/api/admin/submissions') return sendJson(res, 200, { submissions: await store.submissions(url.searchParams.get('status') || 'new') });
        if (P === '/api/admin/submission' && req.method === 'POST') {
          const b = await readBody(req);
          const id = Number(b.id);
          if (b.action === 'reject') { await store.setSubmission(id, 'no'); await loadCommunity(); return sendJson(res, 200, { ok: true }); }
          if (b.action === 'approve') {
            const d = b.data || {};
            const q = { cat: CAT_ORDER.includes(d.cat) ? d.cat : 'viele', q: cut(d.q, 200), a: Number(d.a), min: Number(d.min), max: Number(d.max), scale: d.scale === 'lin' ? 'lin' : 'log', unit: d.cat === 'wann' ? 'year' : cut(d.unit, 20), fact: cut(d.fact, 400), dec: Math.max(0, Math.min(3, Number(d.dec) || 0)), source: cut(d.source, 300) };
            if (q.cat === 'wann') q.scale = 'lin';
            if (![q.a, q.min, q.max].every(Number.isFinite) || q.min >= q.max || q.a < q.min || q.a > q.max || (q.scale === 'log' && q.min <= 0) || q.q.length < 10) return sendJson(res, 400, { error: 'werte' });
            await store.setSubmission(id, 'ok', q); await loadCommunity();
            return sendJson(res, 200, { ok: true });
          }
          return sendJson(res, 400, { error: 'action' });
        }
        if (P === '/api/admin/override' && req.method === 'POST') {
          const b = await readBody(req);
          const id = Number(b.id), q = QUESTIONS.find(x => x.id === id);
          if (!q) return sendJson(res, 404, { error: 'qid' });
          if (b.clear) { delete overrides[id]; }
          else {
            const o = ORIGINAL.get(id) || q, num = v => (v === '' || v == null ? undefined : Number(String(v).replace(',', '.')));
            const a = num(b.a) ?? o.a, min = num(b.min) ?? o.min, max = num(b.max) ?? o.max;
            if (![a, min, max].every(Number.isFinite) || min >= max || a < min || a > max || (q.scale === 'log' && min <= 0)) return sendJson(res, 400, { error: 'werte' });
            const e = {};
            if (a !== o.a) e.a = a; if (min !== o.min) e.min = min; if (max !== o.max) e.max = max;
            const fact = cut(b.fact, 400); if (fact && fact !== o.fact) e.fact = fact;
            if (b.off) e.off = true;
            if (Object.keys(e).length) overrides[id] = e; else delete overrides[id];
          }
          await store.setKV('overrides', JSON.stringify(overrides)); applyOverrides(QUESTIONS, overrides);
          return sendJson(res, 200, { ok: true, override: overrides[id] || null });
        }
        if (P === '/api/admin/question' && req.method === 'GET') {
          const id = Number(url.searchParams.get('id')), q = QUESTIONS.find(x => x.id === id);
          if (!q) return sendJson(res, 404, { error: 'qid' });
          return sendJson(res, 200, { id, q: q.q, a: q.a, min: q.min, max: q.max, scale: q.scale, unit: q.unit, fact: q.fact, off: !!q.off, original: ORIGINAL.get(id), override: overrides[id] || null });
        }
        if (P === '/api/admin/overrides') return sendJson(res, 200, { list: Object.entries(overrides).map(([id, e]) => ({ id: Number(id), q: QUESTIONS.find(x => x.id === Number(id))?.q, ...e })) });
        if (P === '/api/admin/push-test' && req.method === 'POST') return sendJson(res, 200, await sendReminders(origin, true));
        return sendJson(res, 404, { error: 'not found' });
      }
      return false;
    },
  };
}
