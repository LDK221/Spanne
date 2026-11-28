// Zusatzfunktionen: Fragen melden, Fragen einreichen, Community-Fragen, Admin-Bereich, Push-Erinnerungen.
import webpush from 'web-push';
import { QUESTIONS, CAT_ORDER, dailyQuestions } from './public/questions.js';

const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const cut = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f<>]/g, '').trim().slice(0, n);
const isPid = s => typeof s === 'string' && s.length >= 8 && s.length <= 64;
const berlin = (opts) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', ...opts }).format(new Date());
const berlinDate = () => berlin({ year: 'numeric', month: '2-digit', day: '2-digit' });
const berlinHour = () => Number(berlin({ hour: '2-digit', hourCycle: 'h23' }));
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

export function createFeatures(store) {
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
        if (P === '/api/admin/push-test' && req.method === 'POST') return sendJson(res, 200, await sendReminders(origin, true));
        return sendJson(res, 404, { error: 'not found' });
      }
      return false;
    },
  };
}
