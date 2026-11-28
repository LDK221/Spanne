// Speicher für Bestenlisten und Gruppen.
// Mit DATABASE_URL (z. B. von Neon oder Supabase) wird Postgres genutzt und alles bleibt dauerhaft erhalten.
// Ohne DATABASE_URL landet alles in data/store.json (geht beim kostenlosen Render-Tarif bei jedem Neustart verloren).
import fs from 'node:fs';
import path from 'node:path';

export async function createStore({ dataDir }) {
  const url = process.env.DATABASE_URL;
  if (url) {
    try { return await pgStore(url); }
    catch (e) { console.error('Datenbank nicht erreichbar, nutze Datei-Speicher:', e.message); }
  }
  return fileStore(dataDir);
}

// ---------------- Postgres ----------------
async function pgStore(url) {
  const { default: pg } = await import('pg');
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || url.includes('host=/');
  const pool = new pg.Pool({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false }, max: 5 });
  await pool.query(`
    create table if not exists scores (date text not null, pid text not null, name text, score int not null, grid text, h jsonb, t bigint, primary key (date, pid));
    create index if not exists scores_date on scores (date);
    create table if not exists players (pid text primary key, name text, t bigint);
    create table if not exists groups (code text primary key, name text not null, owner text, t bigint);
    create table if not exists members (code text not null, pid text not null, t bigint, primary key (code, pid));
    create index if not exists members_pid on members (pid);
    create table if not exists reports (id serial primary key, qid int, reason text, note text, pid text, lang text, done boolean default false, t bigint);
    create table if not exists submissions (id serial primary key, pid text, name text, data jsonb, status text default 'new', t bigint);
    create table if not exists push (endpoint text primary key, pid text, sub jsonb, lang text, t bigint);
    create table if not exists kv (k text primary key, v text);
    create table if not exists quizzes (code text primary key, title text, pid text, name text, data jsonb, t bigint);
    create table if not exists quiz_results (code text not null, pid text not null, name text, score int, answers jsonb, t bigint, primary key (code, pid));
  `);
  const q = (sql, args) => pool.query(sql, args).then(r => r.rows);
  console.log('Speicher: Postgres (dauerhaft)');
  return {
    kind: 'postgres',
    async setName(pid, name) { await q('insert into players (pid, name, t) values ($1, $2, $3) on conflict (pid) do update set name = excluded.name, t = excluded.t', [pid, name, Date.now()]); },
    async addScore(e) {
      const r = await q('insert into scores (date, pid, name, score, grid, h, t) values ($1,$2,$3,$4,$5,$6,$7) on conflict do nothing returning pid', [e.date, e.pid, e.name, e.score, e.grid, JSON.stringify(e.h), Date.now()]);
      return r.length > 0;
    },
    async dayScores(date) {
      return q('select s.pid, coalesce(p.name, s.name) as name, s.score, s.grid, s.h, s.t from scores s left join players p on p.pid = s.pid where s.date = $1', [date]);
    },
    async rangeScores(from, to, pids) {
      if (pids) return q('select s.date, s.pid, coalesce(p.name, s.name) as name, s.score, s.grid from scores s left join players p on p.pid = s.pid where s.date between $1 and $2 and s.pid = any($3)', [from, to, pids]);
      return q('select s.date, s.pid, coalesce(p.name, s.name) as name, s.score from scores s left join players p on p.pid = s.pid where s.date between $1 and $2', [from, to]);
    },
    async createGroup(code, name, owner) { await q('insert into groups (code, name, owner, t) values ($1,$2,$3,$4)', [code, name, owner, Date.now()]); },
    async getGroup(code) { return (await q('select code, name, owner, t from groups where code = $1', [code]))[0] || null; },
    async addMember(code, pid) { await q('insert into members (code, pid, t) values ($1,$2,$3) on conflict do nothing', [code, pid, Date.now()]); },
    async removeMember(code, pid) { await q('delete from members where code = $1 and pid = $2', [code, pid]); },
    async members(code) { return q('select m.pid, coalesce(p.name, \'Anonym\') as name, m.t from members m left join players p on p.pid = m.pid where m.code = $1 order by m.t', [code]); },
    async countGroups() { return Number((await q('select count(*) as n from groups'))[0].n); },
    async addReport(r) { await q('insert into reports (qid, reason, note, pid, lang, t) values ($1,$2,$3,$4,$5,$6)', [r.qid, r.reason, r.note, r.pid, r.lang, Date.now()]); },
    async reports(open = true) { return q('select id, qid, reason, note, lang, done, t from reports' + (open ? ' where not done' : '') + ' order by t desc limit 200'); },
    async reportDone(id) { await q('update reports set done = true where id = $1', [id]); },
    async addSubmission(pid, name, data) { await q('insert into submissions (pid, name, data, t) values ($1,$2,$3,$4)', [pid, name, JSON.stringify(data), Date.now()]); },
    async submissions(status) { return q('select id, name, data, status, t from submissions' + (status ? ' where status = $1' : '') + ' order by t desc limit 300', status ? [status] : []); },
    async setSubmission(id, status, data) { await q('update submissions set status = $2, data = coalesce($3, data) where id = $1', [id, status, data ? JSON.stringify(data) : null]); },
    async countSubmissions(pid, since) { return Number((await q('select count(*) as n from submissions where pid = $1 and t > $2', [pid, since]))[0].n); },
    async savePush(sub, pid, lang) { await q('insert into push (endpoint, pid, sub, lang, t) values ($1,$2,$3,$4,$5) on conflict (endpoint) do update set pid = excluded.pid, sub = excluded.sub, lang = excluded.lang', [sub.endpoint, pid, JSON.stringify(sub), lang, Date.now()]); },
    async removePush(endpoint) { await q('delete from push where endpoint = $1', [endpoint]); },
    async allPush() { return q('select endpoint, pid, sub, lang from push'); },
    async createQuiz(code, title, pid, name, data) { await q('insert into quizzes (code, title, pid, name, data, t) values ($1,$2,$3,$4,$5,$6)', [code, title, pid, name, JSON.stringify(data), Date.now()]); },
    async getQuiz(code) { return (await q('select code, title, pid, name, data, t from quizzes where code = $1', [code]))[0] || null; },
    async addQuizResult(code, pid, name, score, answers) { return (await q('insert into quiz_results (code, pid, name, score, answers, t) values ($1,$2,$3,$4,$5,$6) on conflict do nothing returning pid', [code, pid, name, score, JSON.stringify(answers), Date.now()])).length > 0; },
    async quizResults(code) { return q('select pid, name, score, answers, t from quiz_results where code = $1 order by score desc, t asc', [code]); },
    async countQuizzes(pid, since) { return Number((await q('select count(*) as n from quizzes where pid = $1 and t > $2', [pid, since]))[0].n); },
    async forget(pid) {
      await q('delete from quiz_results where pid = $1', [pid]); await q('delete from quiz_results where code in (select code from quizzes where pid = $1)', [pid]); await q('delete from quizzes where pid = $1', [pid]);
      await q('delete from scores where pid = $1', [pid]); await q('delete from players where pid = $1', [pid]);
      await q('delete from members where pid = $1', [pid]); await q('delete from push where pid = $1', [pid]);
      await q('delete from reports where pid = $1', [pid]);
      await q("delete from submissions where pid = $1 and status <> 'ok'", [pid]); await q("update submissions set pid = null, name = 'Anonym' where pid = $1", [pid]);
    },
    async getKV(k) { return (await q('select v from kv where k = $1', [k]))[0]?.v ?? null; },
    async setKV(k, v) { await q('insert into kv (k, v) values ($1,$2) on conflict (k) do update set v = excluded.v', [k, v]); },
  };
}

// ---------------- Datei ----------------
function fileStore(dataDir) {
  const file = path.join(dataDir, 'store.json');
  let db = { scores: {}, players: {}, groups: {}, members: {}, reports: [], submissions: [], push: {}, kv: {}, quizzes: {}, quizResults: {} };
  try { db = { ...db, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch {}
  // alte Bestenliste (scores.json aus Version 1) übernehmen
  try {
    const old = JSON.parse(fs.readFileSync(path.join(dataDir, 'scores.json'), 'utf8'));
    for (const [d, m] of Object.entries(old)) for (const [pid, e] of Object.entries(m)) (db.scores[d] ||= {})[pid] ||= e;
  } catch {}
  let timer = null;
  const save = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        const keep = Object.keys(db.scores).sort().slice(-400);
        db.scores = Object.fromEntries(keep.map(k => [k, db.scores[k]]));
        fs.mkdirSync(dataDir, { recursive: true });
        fs.writeFileSync(file + '.tmp', JSON.stringify(db)); fs.renameSync(file + '.tmp', file);
      } catch (e) { console.error('Speichern fehlgeschlagen', e.message); }
    }, 800);
  };
  const nameOf = (pid, fallback) => db.players[pid]?.name || fallback || 'Anonym';
  console.log('Speicher: Datei', file, '(nicht dauerhaft auf Render Free)');
  return {
    kind: 'file',
    async setName(pid, name) { db.players[pid] = { name, t: Date.now() }; save(); },
    async addScore(e) {
      const day = (db.scores[e.date] ||= {});
      if (day[e.pid]) return false;
      day[e.pid] = { name: e.name, score: e.score, grid: e.grid, h: e.h, t: Date.now() }; save(); return true;
    },
    async dayScores(date) { return Object.entries(db.scores[date] || {}).map(([pid, e]) => ({ pid, ...e, name: nameOf(pid, e.name) })); },
    async rangeScores(from, to, pids) {
      const set = pids && new Set(pids), out = [];
      for (const [date, m] of Object.entries(db.scores)) if (date >= from && date <= to)
        for (const [pid, e] of Object.entries(m)) if (!set || set.has(pid)) out.push({ date, pid, name: nameOf(pid, e.name), score: e.score, grid: e.grid });
      return out;
    },
    async createGroup(code, name, owner) { db.groups[code] = { code, name, owner, t: Date.now() }; save(); },
    async getGroup(code) { return db.groups[code] || null; },
    async addMember(code, pid) { (db.members[code] ||= {})[pid] ||= Date.now(); save(); },
    async removeMember(code, pid) { if (db.members[code]) delete db.members[code][pid]; save(); },
    async members(code) { return Object.entries(db.members[code] || {}).sort((a, b) => a[1] - b[1]).map(([pid, t]) => ({ pid, name: nameOf(pid), t })); },
    async countGroups() { return Object.keys(db.groups).length; },
    async addReport(r) { db.reports.push({ id: db.reports.length + 1, ...r, done: false, t: Date.now() }); db.reports = db.reports.slice(-1000); save(); },
    async reports(open = true) { return db.reports.filter(r => !open || !r.done).slice(-200).reverse().map(({ pid, ...r }) => r); },
    async reportDone(id) { const r = db.reports.find(x => x.id === id); if (r) r.done = true; save(); },
    async addSubmission(pid, name, data) { db.submissions.push({ id: db.submissions.length + 1, pid, name, data, status: 'new', t: Date.now() }); save(); },
    async submissions(status) { return db.submissions.filter(x => !status || x.status === status).slice(-300).reverse().map(({ pid, ...x }) => x); },
    async setSubmission(id, status, data) { const x = db.submissions.find(s => s.id === id); if (x) { x.status = status; if (data) x.data = data; } save(); },
    async countSubmissions(pid, since) { return db.submissions.filter(x => x.pid === pid && x.t > since).length; },
    async savePush(sub, pid, lang) { db.push[sub.endpoint] = { endpoint: sub.endpoint, pid, sub, lang, t: Date.now() }; save(); },
    async removePush(endpoint) { delete db.push[endpoint]; save(); },
    async allPush() { return Object.values(db.push); },
    async createQuiz(code, title, pid, name, data) { db.quizzes[code] = { code, title, pid, name, data, t: Date.now() }; save(); },
    async getQuiz(code) { return db.quizzes[code] || null; },
    async addQuizResult(code, pid, name, score, answers) { const r = (db.quizResults[code] ||= {}); if (r[pid]) return false; r[pid] = { pid, name, score, answers, t: Date.now() }; save(); return true; },
    async quizResults(code) { return Object.values(db.quizResults[code] || {}).sort((a, b) => b.score - a.score || a.t - b.t); },
    async countQuizzes(pid, since) { return Object.values(db.quizzes).filter(x => x.pid === pid && x.t > since).length; },
    async forget(pid) {
      for (const r of Object.values(db.quizResults)) delete r[pid];
      for (const [c, x] of Object.entries(db.quizzes)) if (x.pid === pid) { delete db.quizzes[c]; delete db.quizResults[c]; }
      for (const d of Object.values(db.scores)) delete d[pid];
      delete db.players[pid];
      for (const m of Object.values(db.members)) delete m[pid];
      for (const [e, s] of Object.entries(db.push)) if (s.pid === pid) delete db.push[e];
      db.reports = db.reports.filter(r => r.pid !== pid);
      db.submissions = db.submissions.filter(x => x.pid !== pid || x.status === 'ok').map(x => x.pid === pid ? { ...x, pid: null, name: 'Anonym' } : x);
      save();
    },
    async getKV(k) { return db.kv[k] ?? null; },
    async setKV(k, v) { db.kv[k] = v; save(); },
  };
}
