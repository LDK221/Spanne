// Automatische Tests für Spanne: startet einen eigenen Server und prüft Fragen, Schnittstellen, Live-Spiel und Website im Browser.
// Aufruf: npm test
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PORT = 3990 + Math.floor(Math.random() * 9);
const U = `http://localhost:${PORT}/`;
const TOKEN = 'test-admin-token';
let failed = 0, passed = 0;
async function step(name, fn) {
  try { await fn(); passed++; console.log('  ✓', name); }
  catch (e) { failed++; console.log('  ✗', name, '\n    ', e.message.split('\n').join('\n     ')); }
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const post = (p, b, h = {}) => fetch(U + p, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }).then(async r => [r.status, await r.json().catch(() => ({}))]);
const get = (p, h = {}) => fetch(U + p, { headers: h }).then(async r => [r.status, await r.json().catch(() => ({}))]);

(async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spanne-test-'));
  const env = { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, ADMIN_TOKEN: TOKEN, DATABASE_URL: '' };
  const srv = spawn(process.execPath, ['server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
  for (let i = 0; i < 50 && !log.includes('läuft'); i++) await new Promise(r => setTimeout(r, 100));
  const Q = await import(path.join(ROOT, 'public/questions.js'));
  const WS = require(path.join(ROOT, 'node_modules/ws'));

  console.log('Fragen');
  await step('alle Antworten liegen auf ihrer Skala', () => {
    for (const q of Q.QUESTIONS) {
      assert.ok(q.a >= q.min && q.a <= q.max, `Frage ${q.id} außerhalb: ${q.q}`);
      if (q.scale === 'log') assert.ok(q.min > 0, `Frage ${q.id} log mit min <= 0`);
      assert.ok(q.q && q.fact, `Frage ${q.id} ohne Text oder Fakt`);
    }
  });
  await step('Antworten liegen nicht gehäuft in der Mitte des Maßbands', () => {
    // Prozentfragen haben bewusst die feste Skala 0–100, ihre Antworten dürfen überall liegen
    const ps = Q.QUESTIONS.filter(q => q.unit !== '%').map(q => Q.toPos(q, q.a));
    const mid = ps.filter(p => p > 0.4 && p < 0.6).length / ps.length;
    assert.ok(mid < 0.4, `zu viele Antworten in der Mitte: ${Math.round(mid * 100)} %`);
    assert.ok(ps.every(p => p >= 0.1 && p <= 0.92), 'Antwort zu nah am Rand');
  });
  await step('Tagesrätsel #1 ist unverändert', () => assert.deepEqual(Q.dailyQuestions('2026-11-28').map(q => q.id), [51, 96, 117, 129, 146]));
  await step('Tagesrätsel #2 ist unverändert', () => assert.deepEqual(Q.dailyQuestions('2026-11-29').map(q => q.id), [10, 16, 92, 154, 133]));
  await step('nächste 90 Tage: je 5 verschiedene Fragen, Themen-Tage stimmen', () => {
    for (let d = 1; d <= 90; d++) {
      const ds = new Date(Date.parse('2026-11-28T12:00:00Z') + d * 864e5).toISOString().slice(0, 10);
      const qs = Q.dailyQuestions(ds);
      assert.equal(new Set(qs.map(q => q.id)).size, 5, ds);
      const plan = Q.dailyPlan(ds);
      if (plan.kind === 'theme') assert.ok(qs.every(q => q.theme === plan.theme), ds + ' Thema');
    }
  });
  await step('feste Tagesrätsel der ersten 60 Tage bleiben gleich', () => {
    const snap = JSON.parse(fs.readFileSync(path.join(__dirname, 'days.json'), 'utf8'));
    for (const [ds, ids] of Object.entries(snap)) if (ds < Q.MIX_START) assert.deepEqual(Q.dailyQuestions(ds).map(q => q.id), ids, 'Tagesrätsel verschoben: ' + ds);
  });
  await step('Tagesrätsel ab Mischstart: alle Wellen gemischt, keine Wiederholung, bis heute stabil', () => {
    const seen = new Set(), waves = new Set(); let n = 0;
    for (let i = 0; i < 120; i++) {
      const d = new Date(Date.parse(Q.MIX_START + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10);
      for (const q of Q.dailyQuestions(d)) { if (q.img) continue; assert.ok(!seen.has(q.id), 'Wiederholung ' + q.id + ' am ' + d); seen.add(q.id); n++; if (i < 30) waves.add(q.wave); assert.ok(!q.dup); }
    }
    assert.ok(waves.has(10) && waves.has(9) && waves.has(1), 'Wellen in den ersten 30 Tagen: ' + [...waves]);
    const fix = JSON.parse(fs.readFileSync(path.join(__dirname, 'days_mix.json'), 'utf8'));
    for (const [ds, ids] of Object.entries(fix)) if (ds <= today()) assert.deepEqual(Q.dailyQuestions(ds).map(q => q.id), ids, 'gespielter Tag verändert: ' + ds);
  });
  await step('Fotodateien vorhanden', () => { for (const q of Q.QUESTIONS.filter(q => q.img)) assert.ok(fs.existsSync(path.join(ROOT, 'public', q.img)), q.img); });
  await step('englische Texte für alle Grundfragen', async () => {
    const { EN } = await import(path.join(ROOT, 'public/questions_en.js'));
    for (const q of Q.QUESTIONS) if (!q.img && !q.q_en) assert.ok(EN[q.id]?.q, `EN fehlt für ${q.id}`);
  });

  console.log('Schnittstellen');
  const d = today(), qs = Q.dailyQuestions(d);
  const answers = w => qs.map(q => ({ id: q.id, lo: q.scale === 'lin' ? q.a - w : q.a / (1 + w), hi: q.scale === 'lin' ? q.a + w : q.a * (1 + w) }));
  await step('Ergebnis einreichen, Server rechnet nach', async () => {
    const [s, b] = await post('api/score', { date: d, pid: 'test-pid-anna', name: 'Anna', grid: 'x', answers: answers(1), score: 999999 });
    assert.equal(s, 200); assert.equal(b.count, 1); assert.ok(b.top[0].score > 2000 && b.top[0].score <= 5000, 'Punkte ' + b.top[0].score);
  });
  await step('neue Kategorien: Farbe, Symbol, Englisch, Prozent-Skala 0–100', () => {
    const app = fs.readFileSync(path.join(ROOT, 'public/app.js'), 'utf8'), i18n = fs.readFileSync(path.join(ROOT, 'public/i18n.js'), 'utf8');
    for (const c of Q.CAT_ALL) { assert.ok(Q.CATS[c]?.color, c); assert.ok(new RegExp('\\b' + c + ": '<").test(app), 'Symbol ' + c); assert.ok(new RegExp('\\b' + c + ": '").test(i18n.match(/CATS_EN = \{[^}]*\}/)[0]), 'EN ' + c); }
    for (const q of Q.QUESTIONS.filter(q => q.unit === '%')) { assert.equal(q.min, 0); assert.equal(q.max, 100); assert.ok(q.a >= 0 && q.a <= 100, q.q); }
    for (const q of Q.QUESTIONS) assert.ok(Q.CATS[q.cat], 'unbekannte Kategorie ' + q.cat);
  });
  await step('Zeitstrahl: 6 Ereignisse, verschiedene Jahre, keine Tagesfrage doppelt', () => {
    for (let i = 0; i < 120; i++) {
      const d = new Date(Date.UTC(2026, 11, 2 + i)).toISOString().slice(0, 10), ev = Q.timelineEvents(d);
      assert.equal(ev.length, 6, d); assert.ok(ev.every(q => q.unit === 'year'));
      const ys = ev.map(q => q.a).sort((a, b) => a - b); for (let k = 1; k < 6; k++) assert.ok(ys[k] - ys[k - 1] >= 3, d);
      const daily = new Set(Q.dailyQuestions(d).map(q => q.id)); assert.ok(ev.every(q => !daily.has(q.id)));
      assert.ok(Q.timelineScore(ev, ev.map(q => q.id)).score < 1000, 'Start ist schon gelöst');
    }
  });
  await step('Zeitstrahl: Server rechnet nach, Unsinn wird abgelehnt', async () => {
    const d = today(), ev = Q.timelineEvents(d), right = [...ev].sort((a, b) => a.a - b.a).map(q => q.id);
    let [st, b] = await post('api/zeit', { date: d, pid: 'p_zeittest1', name: 'Zeit', order: right });
    assert.equal(st, 200); assert.equal(b.top.find(e => e.me).score, 1000);
    [st] = await post('api/zeit', { date: d, pid: 'p_zeittest2', name: 'X', order: [right[0], right[0], ...right.slice(2)] }); assert.equal(st, 400);
    [st, b] = await post('api/zeit', { date: d, pid: 'p_zeittest3', name: 'Rück', order: [...right].reverse() }); assert.equal(b.top.find(e => e.me).score, 0);
  });
  await step('manipuliertes Ergebnis wird abgelehnt', async () => {
    const bad = answers(1); bad[0].id = 99999;
    const [s] = await post('api/score', { date: d, pid: 'test-pid-evil', name: 'X', answers: bad }); assert.equal(s, 400);
  });
  await step('Gruppe gründen, beitreten, Wochenliga', async () => {
    const [, g] = await post('api/group', { action: 'create', name: 'Testgruppe', pid: 'test-pid-anna', pname: 'Anna' });
    assert.match(g.code, /^[A-Z0-9]{6}$/);
    assert.equal((await post('api/group', { action: 'join', code: g.code, pid: 'test-pid-ben1', pname: 'Ben' }))[0], 200);
    const [, v] = await get(`api/group?code=${g.code}&date=${d}&pid=test-pid-ben1`);
    assert.equal(v.members.length, 2); assert.ok(v.isMember); assert.equal(v.members[0].name, 'Anna');
  });
  await step('Wochen- und Monatsrangliste', async () => {
    const [, w] = await get(`api/ranking?period=week&date=${d}&pid=test-pid-anna`); assert.equal(w.me.rank, 1);
    const [, m] = await get(`api/ranking?period=month&date=${d}`); assert.equal(m.count, 1);
  });
  await step('Frage melden und einreichen, Admin sieht beides', async () => {
    assert.equal((await post('api/report', { qid: 51, reason: 'answer', note: 'Test', pid: 'test-pid-ben1' }))[0], 200);
    assert.equal((await post('api/submit', { pid: 'test-pid-ben1', name: 'Ben', cat: 'gross', q: 'Wie hoch ist der Testturm?', a: '120', unit: 'm', fact: 'Test.' }))[0], 200);
    assert.equal((await get('api/admin/stats'))[0], 401);
    const [s, st] = await get('api/admin/stats', { 'x-admin-token': TOKEN }); assert.equal(s, 200);
    assert.equal(st.openReports, 1); assert.equal(st.newSubmissions, 1);
  });
  await step('Einreichung freigeben, erscheint als Community-Frage', async () => {
    const [, l] = await get('api/admin/submissions?status=new', { 'x-admin-token': TOKEN });
    const [s] = await post('api/admin/submission', { id: l.submissions[0].id, action: 'approve', data: { ...l.submissions[0].data, min: 1, max: 10000, scale: 'log' } }, { 'x-admin-token': TOKEN });
    assert.equal(s, 200);
    const [, c] = await get('api/community'); assert.equal(c.questions.length, 1);
  });
  await step('Impressum, Datenschutz und Admin-Seite erreichbar', async () => {
    for (const p of ['impressum', 'datenschutz', 'admin', 'sw.js', 'fonts.css', 'manifest.webmanifest']) assert.equal((await fetch(U + p)).status, 200, p);
    assert.ok(!(await (await fetch(U)).text()).includes('googleapis'), 'Google Fonts eingebunden');
  });
  await step('Privatmodus: Suchmaschinen ausgesperrt', async () => {
    const r = await fetch(U); assert.match(r.headers.get('x-robots-tag') || '', /noindex/);
    assert.match(await (await fetch(U + 'robots.txt')).text(), /Disallow: \//);
    assert.match(await (await fetch(U + 'impressum')).text(), /private, nicht-geschäftsmäßige Hobbyseite/);
  });
  await step('Push-Schlüssel und Erinnerungs-Auslöser', async () => {
    const [, k] = await get('api/push/key'); assert.ok(k.key.length > 60);
    const [s] = await get('api/cron/remind'); assert.equal(s, 200);
  });
  await step('Frage korrigieren (Admin) wirkt auf Wertung und Ausblenden', async () => {
    const q = Q.QUESTIONS.find(x => x.id === 5);
    assert.equal((await post('api/admin/override', { id: 5, a: q.a + 1, off: true }, { 'x-admin-token': TOKEN }))[0], 200);
    const [, o] = await get('api/overrides'); assert.equal(o.overrides[5].a, q.a + 1); assert.equal(o.overrides[5].off, true);
    assert.equal((await post('api/admin/override', { id: 5, a: q.max + 999 }, { 'x-admin-token': TOKEN }))[0], 400);
    assert.equal((await post('api/admin/override', { id: 5, clear: true }, { 'x-admin-token': TOKEN }))[0], 200);
    const [, o2] = await get('api/overrides'); assert.equal(o2.overrides[5], undefined);
  });
  await step('eigene Daten löschen', async () => {
    assert.equal((await post('api/forget', { pid: 'test-pid-ben1' }))[0], 200);
    const [, st] = await get('api/admin/stats', { 'x-admin-token': TOKEN }); assert.equal(st.openReports, 0);
  });

  console.log('Live-Spiel');
  await step('Raum erstellen, beitreten, Runde spielen', async () => {
    const client = () => new Promise(res => { const ws = new WS(`ws://localhost:${PORT}/ws`); ws.states = []; ws.on('message', m => { const x = JSON.parse(m); if (x.t === 'state') ws.states.push(x.room); }); ws.on('open', () => res(ws)); });
    const wait = (ws, f, ms = 4000) => new Promise((res, rej) => { const t0 = Date.now(); const i = setInterval(() => { const s = ws.states.at(-1); if (s && f(s)) { clearInterval(i); res(s); } else if (Date.now() - t0 > ms) { clearInterval(i); rej(new Error('Zeitüberschreitung')); } }, 30); });
    const a = await client(), b = await client();
    a.send(JSON.stringify({ t: 'create', name: 'A', pid: 'ws-pid-aaaa' }));
    const code = (await wait(a, s => s.code)).code;
    b.send(JSON.stringify({ t: 'join', code, name: 'B', pid: 'ws-pid-bbbb' }));
    await wait(a, s => s.players.length === 2);
    a.send(JSON.stringify({ t: 'start' }));
    const s1 = await wait(a, s => s.phase === 'set');
    for (const ws of [a, b]) { ws.send(JSON.stringify({ t: 'range', lo: s1.q.min, hi: s1.q.max })); ws.send(JSON.stringify({ t: 'lock' })); }
    await wait(a, s => s.phase === 'squeeze');
    for (const ws of [a, b]) ws.send(JSON.stringify({ t: 'lock' }));
    const r = await wait(a, s => s.phase === 'result');
    assert.ok(Number.isFinite(r.q.a), 'Antwort wird aufgedeckt');
    a.close(); b.close();
  });

  console.log('Browser');
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { console.log('  (Playwright nicht installiert, Browser-Tests übersprungen)'); }
  if (chromium) {
    const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
    const errs = [];
    const page = async (opts = {}) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, ...opts }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); return p; };
    await step('Startseite Deutsch und Englisch', async () => {
      const de = await page({ locale: 'de-DE' }); await de.goto(U); await de.waitForTimeout(800);
      assert.match(await de.textContent('h1'), /Wie sicher/);
      const en = await page({ locale: 'en-US' }); await en.goto(U); await en.waitForTimeout(800);
      assert.match(await en.textContent('h1'), /How sure/);
      assert.equal(await de.evaluate(() => document.documentElement.scrollWidth), 390, 'kein seitliches Scrollen');
    });
    let duelLink;
    await step('Tagesrätsel spielen, Herausforderung erstellen', async () => {
      const p = await page({ locale: 'de-DE' }); await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: U });
      await p.goto(U); await p.waitForTimeout(800); await p.click('#daily-btn');
      for (let i = 0; i < 5; i++) { await p.click('#lock-btn'); await p.click('#next-btn'); }
      await p.waitForTimeout(500);
      assert.ok(Number((await p.textContent('#end-score')).replace(/\D/g, '')) > 0);
      await p.fill('#name-input', 'Testi'); await p.click('#name-form .btn'); await p.waitForTimeout(500);
      assert.match(await p.textContent('#rankline'), /Platz/);
      await p.click('#duel-btn'); await p.waitForTimeout(300);
      duelLink = (await p.evaluate(() => navigator.clipboard.readText())).split('\n').pop();
      assert.match(duelLink, /#duell-/);
    });
    await step('Herausforderung annehmen und vergleichen', async () => {
      const p = await page({ locale: 'de-DE' }); await p.goto(duelLink); await p.waitForTimeout(900);
      assert.match(await p.textContent('#duel-intro'), /Testi/);
      await p.click('#duel-play');
      for (let i = 0; i < 5; i++) { await p.click('#lock-btn'); await p.click('#next-btn'); }
      await p.waitForTimeout(500);
      assert.match(await p.textContent('#end-duel h3'), /Du gegen Testi/);
    });
    await step('eigenes Quiz erstellen, per Link spielen, Rangliste', async () => {
      const a = await page({ locale: 'de-DE' }); await a.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: U });
      await a.goto(U); await a.waitForTimeout(800); await a.click('#quiz-band [data-go=qcreate]');
      await a.fill('#qc-title', 'Wie gut kennst du Oma?'); await a.fill('#qc-name', 'Enkel');
      const rows = [['In welchem Jahr hat Oma geheiratet?', '1965', '', true], ['Wie viele Enkel hat Oma?', '7', '', false], ['Wie viele Kilometer läuft Oma pro Woche?', '12,5', 'km', false]];
      for (let i = 0; i < 3; i++) { const c = `#qc-list .qcard[data-i="${i}"]`; await a.fill(c + ' .qc-q', rows[i][0]); await a.fill(c + ' .qc-a', rows[i][1]); await a.fill(c + ' .qc-u', rows[i][2]); if (rows[i][3]) await a.check(c + ' .qc-y'); }
      await a.click('#qc-form .btn.primary'); await a.waitForTimeout(600);
      const link = await a.textContent('#qc-link'); assert.match(link, /#quiz-[A-Z0-9]{6}$/);
      const b = await page({ locale: 'de-DE' }); await b.goto(link); await b.waitForTimeout(900);
      assert.equal(await b.textContent('#qz-title'), 'Wie gut kennst du Oma?');
      await b.fill('#qz-name', 'Cousine'); await b.click('#qz-play');
      for (let i = 0; i < 3; i++) { await b.click('#lock-btn'); await b.click('#next-btn'); }
      await b.waitForTimeout(700);
      assert.match(await b.textContent('#qz-board'), /Cousine/);
      assert.match(await b.textContent('#qz-recap'), /1965/);
      await a.click('#qc-view'); await a.waitForTimeout(600);
      assert.ok(!(await a.isHidden('#qz-own')), 'Ersteller sieht Hinweis'); assert.match(await a.textContent('#qz-board'), /Cousine/);
    });
    await step('Foto lädt nach Fehlern neu, sonst Knopf zum erneuten Laden', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', serviceWorkers: 'block' });
      const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
      let n = 0; await p.route('**/photos/**', r => (++n <= 2 ? r.abort() : r.continue()));
      const foto = Q.QUESTIONS.find(q => q.img);
      await p.goto(U); await p.waitForTimeout(700);
      await p.evaluate(src => { const f = document.querySelector('#play-photo'); f.hidden = false; document.querySelector('#v-play').hidden = false; }, foto.img);
      await p.evaluate(q => window.__setPhotoTest?.(q), foto);
      await p.unroute('**/photos/**');
      let fails = 0; await p.route('**/photos/**', r => { fails++; return r.abort(); });
      await p.evaluate(q => window.__setPhotoTest?.({ ...q, img: q.img.replace('.jpg', '-x.jpg') }), foto);
      await p.waitForTimeout(3000);
      assert.ok(await p.isVisible('#play-photo .photo-retry'), 'Knopf „Nochmal laden“ erscheint');
      assert.ok(fails >= 3, 'mehrere Ladeversuche');
      await ctx.close();
    });
    await step('Training wiederholt nach Neuladen keine Fragen', async () => {
      const p = await page({ locale: 'de-DE' }); await p.goto(U); await p.waitForTimeout(700);
      const seen = [];
      for (let round = 0; round < 2; round++) {
        await p.click('#train-btn'); await p.click('#tr-start');
        for (let i = 0; i < 25; i++) { seen.push(await p.textContent('#play-q') + ((await p.isVisible('#play-photo')) ? ' ' + String(await p.getAttribute('#play-photo img', 'src')).split('?')[0] : '')); await p.click('#lock-btn'); await p.click('#next-btn'); }
        await p.reload(); await p.waitForTimeout(700);
      }
      assert.equal(new Set(seen).size, seen.length, 'doppelte Fragen im Training');
    });
    await step('Training: nur gewählte Kategorien, Auswahl bleibt gespeichert', async () => {
      const p = await page({ locale: 'de-DE' }); await p.goto(U); await p.waitForTimeout(700);
      await p.click('#train-btn'); await p.click('#tr-none'); await p.click('#tr-start');
      assert.match(await p.textContent('#tr-err'), /mindestens/);
      await p.click('#tr-grid [data-c="wann"]'); await p.click('#tr-start');
      for (let i = 0; i < 6; i++) { assert.match(await p.textContent('#play-cat'), /Wann/); await p.click('#lock-btn'); await p.click('#next-btn'); }
      await p.reload(); await p.waitForTimeout(700); await p.click('#train-btn');
      assert.equal(await p.getAttribute('#tr-grid [data-c="wann"]', 'aria-pressed'), 'true');
      assert.equal(await p.getAttribute('#tr-grid [data-c="weit"]', 'aria-pressed'), 'false');
    });
    await step('Zeitstrahl: sortieren, festlegen, Ergebnis und Bestenliste', async () => {
      const p = await page({ locale: 'de-DE' }); await p.goto(U); await p.waitForTimeout(700);
      await p.click('#zeit-btn'); assert.equal(await p.locator('#zs-list .zs-item').count(), 6);
      await p.click('#zs-list .zs-item:nth-child(2) [data-mv="-1"]');
      await p.click('#zs-lock'); await p.waitForTimeout(1200);
      assert.equal((await p.textContent('#zs-grid')).length > 0, true);
      assert.equal(await p.locator('#zs-tape .pt').count(), 6);
      assert.match(await p.textContent('#zs-board'), /\d/);
      await p.click('#v-zeit [data-go="home"]'); assert.match(await p.textContent('#zeit-title'), /Punkte/);
      await p.reload(); await p.waitForTimeout(700); await p.click('#zeit-btn'); assert.equal(await p.isVisible('#zs-lock'), false);
    });
    await step('Zeitstrahl: fehlgeschlagenes Senden wird nachgereicht', async () => {
      const p = await page({ locale: 'de-DE' }); await p.goto(U); await p.waitForTimeout(700);
      await p.evaluate(() => localStorage.setItem('spanne.name', JSON.stringify('Nachzügler')));
      await p.route('**/api/zeit', r => r.request().method() === 'POST' ? r.abort() : r.continue());
      await p.click('#zeit-btn'); await p.click('#zs-lock'); await p.waitForTimeout(800);
      assert.match(await p.textContent('#zs-msg'), /nachgereicht/);
      await p.unroute('**/api/zeit'); await p.reload(); await p.waitForTimeout(1200);
      await p.click('#zeit-btn'); await p.waitForTimeout(1000);
      assert.match(await p.textContent('#zs-board'), /Nachzügler/);
    });
    await step('Admin-Seite mit Passwort', async () => {
      const p = await page(); await p.goto(U + 'admin'); await p.fill('#token', TOKEN); await p.click('#login-form button'); await p.waitForTimeout(800);
      assert.match(await p.textContent('#kpis'), /Spielende heute/);
    });
    await step('keine Fehler in der Browser-Konsole', () => assert.deepEqual(errs, []));
    await browser.close();
  }

  srv.kill(); fs.rmSync(dataDir, { recursive: true, force: true });
  console.log(`\n${passed} bestanden, ${failed} fehlgeschlagen`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
