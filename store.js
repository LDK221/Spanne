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
  };
}

// ---------------- Datei ----------------
function fileStore(dataDir) {
  const file = path.join(dataDir, 'store.json');
  let db = { scores: {}, players: {}, groups: {}, members: {} };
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
  };
}
