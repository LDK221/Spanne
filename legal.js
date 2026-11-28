// Impressum und Datenschutzerklärung. Die Angaben zur verantwortlichen Person kommen aus Umgebungsvariablen
// (IMPRESSUM_NAME, IMPRESSUM_ANSCHRIFT, IMPRESSUM_EMAIL), damit sie nicht im öffentlichen Code stehen.
// Hinweis: Diese Texte sind ein sorgfältiger Entwurf, aber keine Rechtsberatung.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function operator() {
  const name = (process.env.IMPRESSUM_NAME || '').trim();
  const addr = (process.env.IMPRESSUM_ANSCHRIFT || '').trim().split(/\s*(?:\||\\n|\n)\s*/).filter(Boolean);
  const email = (process.env.IMPRESSUM_EMAIL || '').trim();
  const complete = !!(name && addr.length && email);
  // Privatmodus: ohne Name und Anschrift ist Spanne eine private Hobbyseite, die Suchmaschinen nicht aufnehmen sollen
  return { name, addr, email, complete, private: !complete };
}

function page(title, body, lang = 'de') {
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Spanne</title><meta name="robots" content="noindex"><link rel="stylesheet" href="/fonts.css">
<style>:root{color-scheme:light dark;--bg:light-dark(#fff,#111);--ink:light-dark(#111,#f3f3f0);--muted:light-dark(#5b5b55,#a9a9a2);--line:light-dark(#e4e4de,#2b2b28)}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Barlow,system-ui,sans-serif}
main{max-width:760px;margin:0 auto;padding:24px max(5vw,16px) 64px}
h1,h2{font-family:"Barlow Condensed",sans-serif;line-height:1.1}h1{font-size:44px;margin:16px 0}h2{font-size:26px;margin:28px 0 6px}
a{color:inherit}.top{display:inline-block;font:800 24px "Barlow Condensed",sans-serif;text-decoration:none;background:#ffd400;color:#111;padding:2px 12px;border-radius:8px}
.note{border-left:6px solid #ffd400;padding:8px 14px;background:light-dark(#f6f6f2,#1a1a18);border-radius:8px}.muted{color:var(--muted)}</style></head>
<body><main><a class="top" href="/">← Spanne</a>${body}</main></body></html>`;
}

function contactBlock(o) {
  if (!o.complete) return o.email ? `<p>Kontakt per E-Mail: <a href="mailto:${esc(o.email)}">${esc(o.email)}</a></p>` : `<p>Fragen und Fehler kannst du direkt im Spiel über „Fehler in dieser Frage melden“ mitteilen.</p>`;
  return `<p>${esc(o.name)}<br>${o.addr.map(esc).join('<br>')}</p><p>E-Mail: <a href="mailto:${esc(o.email)}">${esc(o.email)}</a></p>`;
}

export function impressum() {
  const o = operator();
  const head = o.private
    ? `<h1>Hinweise</h1><p>Spanne ist eine <b>private, nicht-geschäftsmäßige Hobbyseite</b> für Freunde und Bekannte. Sie ist kostenlos, enthält keine Werbung und erzielt keine Einnahmen.</p><h2>Kontakt</h2>${contactBlock(o)}`
    : `<h1>Impressum</h1><h2>Angaben gemäß § 5 DDG</h2>${contactBlock(o)}<h2>Verantwortlich für den Inhalt</h2><p>${esc(o.name)}, Anschrift wie oben.</p>`;
  return page(o.private ? 'Hinweise' : 'Impressum', `${head}
<h2>Haftung für Inhalte</h2><p>Die Fragen und Fakten in Spanne wurden sorgfältig zusammengestellt. Für die Richtigkeit, Vollständigkeit und Aktualität kann trotzdem keine Gewähr übernommen werden. Fehler kannst du direkt im Spiel über „Fehler in dieser Frage melden“ mitteilen.</p>
<h2>Bildnachweise</h2><p>Die Fotos der Foto-Fragen stammen aus den Beständen der Library of Congress (Prints &amp; Photographs Division) und sind gemeinfrei bzw. ohne bekannte Nutzungsbeschränkungen. Die Schriften Barlow und Barlow Condensed stehen unter der SIL Open Font License.</p>
<p class="muted"><a href="/datenschutz">Datenschutzerklärung</a></p>`);
}

export function datenschutz() {
  const o = operator();
  return page('Datenschutz', `<h1>Datenschutzerklärung</h1>
<p class="muted">Stand: November 2026</p>
<h2>1. Verantwortlich</h2>${o.private ? '<p>Verantwortlich ist der private Betreiber dieser Hobbyseite.</p>' : ''}${contactBlock(o)}
<h2>2. Das Wichtigste in Kürze</h2>
<p>Spanne funktioniert ohne Anmeldung, ohne Cookies, ohne Werbung und ohne Analyse- oder Tracking-Werkzeuge. Schriften und Bilder werden vom eigenen Server ausgeliefert, es werden keine Inhalte von Google oder anderen Drittanbietern nachgeladen.</p>
<h2>3. Hosting und Server-Protokolle</h2>
<p>Die Website wird bei Render (Render Services, Inc., San Francisco, USA) betrieben. Beim Aufruf verarbeitet der Hoster technisch notwendige Daten wie IP-Adresse, Zeitpunkt, aufgerufene Adresse und Browser-Kennung, um die Seite auszuliefern und vor Missbrauch zu schützen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse am sicheren Betrieb). Dabei können Daten in die USA übermittelt werden; dies erfolgt auf Grundlage der von Render angebotenen Garantien (EU-Standardvertragsklauseln bzw. EU-US Data Privacy Framework, soweit anwendbar).</p>
<h2>4. Datenbank</h2>
<p>Spielergebnisse, Gruppen und die unten genannten Daten werden in einer Datenbank beim Anbieter Neon (Neon, Inc., USA) gespeichert. Auch hier gelten die vom Anbieter gebotenen Garantien für Übermittlungen in Drittländer.</p>
<h2>5. Welche Daten Spanne speichert</h2>
<ul>
<li><b>Zufällige Spieler-Kennung:</b> Beim ersten Besuch erzeugt dein Browser eine zufällige Kennung. Sie enthält keine Angaben über dich und dient nur dazu, deine Ergebnisse zuzuordnen.</li>
<li><b>Selbst gewählter Name:</b> Nur wenn du ihn eingibst, z. B. für die Bestenliste, eine Gruppe oder ein Live-Spiel. Er ist für andere Spielende sichtbar. Du kannst einen Spitznamen verwenden.</li>
<li><b>Tagesergebnisse:</b> Punktzahl und die gesetzten Spannen der fünf Tagesfragen, damit der Server die Punkte nachrechnen und Ranglisten erstellen kann.</li>
<li><b>Gruppen:</b> Name der Gruppe und welche Spieler-Kennungen Mitglied sind.</li>
<li><b>Meldungen und eingereichte Fragen:</b> Inhalt der Meldung bzw. Frage, deine Spieler-Kennung und dein Name.</li>
<li><b>Push-Erinnerung:</b> Nur wenn du sie einschaltest: die Zustelladresse des Push-Dienstes deines Browsers (Apple, Google oder Mozilla) und deine Spracheinstellung.</li>
<li><b>Live-Spiel:</b> Name und Spannen werden nur während des Spiels im Arbeitsspeicher des Servers gehalten und nicht dauerhaft gespeichert.</li>
</ul>
<p>Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung des Spiels, das du nutzt) und für Push-Erinnerungen Art. 6 Abs. 1 lit. a DSGVO (Einwilligung, jederzeit im Profil widerrufbar).</p>
<h2>6. Speicherung auf deinem Gerät</h2>
<p>Dein Spielstand, dein Profil, deine Abzeichen, dein Name und deine Spracheinstellung werden im lokalen Speicher deines Browsers abgelegt. Das ist für die Funktion des Spiels erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Du kannst diese Daten im Profil unter „Profil zurücksetzen“ oder über die Einstellungen deines Browsers löschen.</p>
<h2>7. Push-Nachrichten</h2>
<p>Die abendliche Erinnerung wird über den Push-Dienst deines Browsers bzw. Betriebssystems zugestellt (z. B. Apple Push Notification Service, Google Firebase Cloud Messaging, Mozilla Push). Die Nachricht enthält nur einen allgemeinen Erinnerungstext.</p>
<h2>8. Speicherdauer und Löschung</h2>
<p>Daten werden gespeichert, solange du Spanne nutzt. Im Profil kannst du unter „Meine Daten auf dem Server löschen“ jederzeit alle zu deiner Spieler-Kennung gespeicherten Daten selbst löschen (Ergebnisse, Name, Gruppenmitgliedschaften, Push-Abo, Meldungen und nicht freigegebene Einreichungen). Bei freigegebenen Community-Fragen bleibt die Frage erhalten, wird aber von deiner Kennung getrennt.</p>
<h2>9. Deine Rechte</h2>
<p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch (Art. 15 bis 21 DSGVO) sowie das Recht, eine erteilte Einwilligung jederzeit zu widerrufen. Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren. Für Anfragen nutze bitte die oben genannte E-Mail-Adresse.</p>
<h2>10. Bilder und Schriften</h2>
<p>Alle Fotos und Schriften liegen auf dem eigenen Server. Beim Anzeigen werden keine Daten an deren ursprüngliche Quellen übertragen.</p>
<p class="muted"><a href="/impressum">Impressum</a></p>`);
}
