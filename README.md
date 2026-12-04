# SPANNE

Das Schätzspiel, bei dem du auf dein eigenes Wissen wettest.

Du gibst keine Zahl ab, sondern einen **Bereich**. Liegt die richtige Antwort darin, gibt es Punkte, und zwar umso mehr, je enger der Bereich ist: `1000 × (1 − Breite)³`. Liegt sie daneben, gibt es 0 Punkte.

## Modi und Funktionen

- **Tagesrätsel**: 5 Fragen pro Tag, für alle gleich, mit einem Joker (doppelte Punkte, −300 bei Fehlschuss). Emoji-Ergebnis zum Teilen.
- **Acht Kategorien**: Wann? Wie weit? Wie viele? Wie groß? Wie teuer? Wie lange? und seit 14.12.2026 **Wie alt?** und **Wie heiß?** (dazu Foto-Fragen). Die Skalen sind so gebaut, dass die Antwort nicht immer in der Mitte des Maßbands liegt.
- **Rund 870 Fragen**, darunter 100 zu Jugend und Popkultur (Gaming, Social Media, Serien, Musik, Anime), 100 zu Sport und Alltag und 100 zu Wissen, Geschichte und Technik (Achte Welle, Dateien `questions_w8a/b/c.js`).
- **Themen-Tage**: sonntags nur Sport, freitags Popkultur. An den anderen Tagen ist eine **Foto-Frage** dabei („Wann wurde dieses Foto aufgenommen?“).
- **Training**: endlos zufällige Fragen; vorher wählt man, welche Kategorien vorkommen (Standard: alle). Die Auswahl bleibt gespeichert.
- **Kategorien**: Wann?, Wie weit?, Wie viele?, Wie groß?, Wie teuer?, Wie lange?, Wie alt?, Wie heiß? (diese acht wechseln sich im Tagesrätsel ab) sowie Wie schnell?, Wie schwer?, Wie viel Prozent?, Wie oft?, Wie beliebt? (Training, Live-Spiel, Themen-Tage). Prozentfragen haben immer die feste Skala 0–100 %.
- **Zeitstrahl** (zweiter Tagesmodus, ab 2. Dezember 2026): sechs Ereignisse in die richtige zeitliche Reihenfolge bringen. 1000 Punkte, wenn jedes Paar richtig herum liegt; eigene Bestenliste, Teilen-Text mit Farbfeldern. Die Ereignisse stammen aus den Jahresfragen bis Welle 9 und sind nie dieselben wie im Tagesrätsel.
- **Live-Spiel „Squeeze“**: 2 bis 8 Leute. Erst setzen alle geheim, dann werden alle Spannen aufgedeckt, und jeder darf seine nur noch verkleinern. Der engste Treffer pro Runde bekommt +250.
  - **Schnelles Spiel**: automatische Zuteilung zu anderen Wartenden, Start ab 2 Spielern nach 15 Sekunden.
  - **Raum mit Freunden**: 4-Buchstaben-Code oder Einladungslink.
- **Ligen**: Bestenliste für heute, diese Woche und diesen Monat.
- **Freundesgruppen**: Gruppe gründen, Code oder Link teilen, eigene Wochenliga (Montag bis Sonntag) mit Wochensieger.
- **Archiv**: jedes vergangene Tagesrätsel nachspielen.
- **Teilen**: Ergebnis als Text, als Bild (Maßband-Grafik) oder als **Herausforderung**: Der Link enthält deine Spannen, Freunde spielen dieselben Fragen und sehen danach den direkten Vergleich.
- **Serien-Schutz**: ein verpasster Tag pro Woche bricht die Serie nicht ab.
- **Monatssieger** in der Monatsrangliste, mit Abzeichen.
- **Tägliche Erinnerung** per Push-Nachricht (auf iPhone/iPad nur, wenn Spanne auf dem Home-Bildschirm liegt).
- **Fragen melden und einreichen**: Spielende melden Fehler oder schlagen Fragen vor. Freigegebene Fragen erscheinen im Training und im Live-Spiel.
- **Eigenes Quiz**: 3 bis 10 eigene Schätzfragen schreiben (z. B. über Familie oder Verein), per Link teilen, eigene Rangliste. Das Maßband wird automatisch und zufällig verschoben gebaut, damit seine Lage nichts verrät.
- **Fragen nachjustieren**: Auf der Admin-Seite lassen sich Antwort, Skala und Fakt jeder Frage korrigieren oder Fragen ausblenden, ohne Code. Die Schwierigkeitsliste zeigt, welche Fragen zu leicht oder zu schwer sind.
- **Offline spielbar**: Nach dem ersten Besuch lädt Spanne aus dem Zwischenspeicher; Tagesrätsel und Training gehen auch ohne Internet.
- **Profil**: Trefferquote, Breite, Kategorien, Diagramm „Mut gegen Treffer“, Spielertyp und 20 **Abzeichen**.
- **Deutsch und Englisch**: Sprache wird automatisch erkannt und lässt sich oben umschalten. Alle Fragen sind übersetzt.
- **Als App aufs Handy**: in Safari Teilen → „Zum Home-Bildschirm“.

Der Server rechnet jede eingereichte Punktzahl selbst nach.

## Lokal starten

```bash
npm install
npm start
```

Dann http://localhost:3000 öffnen.

## Dauerhafte Bestenliste (wichtig für Render Free)

Ohne Datenbank speichert der Server alles in `data/store.json`. Beim kostenlosen Render-Tarif geht diese Datei bei jedem Neustart und jedem Update verloren. Mit einer kostenlosen Postgres-Datenbank bleibt alles erhalten:

1. Auf **neon.tech** mit GitHub anmelden und ein Projekt anlegen (Region Frankfurt).
2. Im Projekt auf **Connect** tippen und die Verbindungsadresse kopieren (beginnt mit `postgresql://`).
3. Bei **Render** den Web Service öffnen → **Environment** → **Add Environment Variable**:
   - Key: `DATABASE_URL`
   - Value: die kopierte Adresse
4. Speichern. Render startet den Dienst neu.
5. Prüfen: `https://<deine-seite>/api/health` zeigt `"store":"postgres"`.

Die Tabellen legt der Server beim Start selbst an. Andere Postgres-Anbieter (Supabase, Render Postgres, eigener Server) funktionieren genauso.

## Admin-Seite

Unter `/admin` siehst du Spielerzahlen, die Schwierigkeit jeder Frage, gemeldete Fehler und eingereichte Fragen zum Freigeben.

1. Bei Render → **Environment** → **Add Environment Variable**: Key `ADMIN_TOKEN`, Value ein langes Passwort deiner Wahl (mindestens 8 Zeichen).
2. `https://<deine-seite>/admin` öffnen und das Passwort eingeben. Es wird nur auf deinem Gerät gespeichert.

## Impressum, Datenschutz und Privatmodus

Spanne läuft standardmäßig im **Privatmodus**: als private, nicht-geschäftsmäßige Hobbyseite für Freunde und Bekannte. Suchmaschinen werden gebeten, die Seite nicht aufzunehmen (`robots.txt`, `X-Robots-Tag`), und unter `/impressum` steht ein entsprechender Hinweis statt eines Impressums.

Für eine Kontaktmöglichkeit (z. B. für Datenschutz-Anfragen) bei Render die Variable `IMPRESSUM_EMAIL` setzen, am besten mit einem eigenen kostenlosen Postfach nur für Spanne.

**Wichtig:** Im Privatmodus Spanne nicht öffentlich bewerben (Reddit, Daily-Game-Verzeichnisse). Wer das möchte, braucht ein vollständiges Impressum; dann zusätzlich `IMPRESSUM_NAME` und `IMPRESSUM_ANSCHRIFT` setzen (Zeilen mit `|` trennen, z. B. eine Adresse eines Impressum-Dienstes). Sobald alle drei gesetzt sind, schaltet Spanne automatisch in den öffentlichen Modus.

Schriften werden vom eigenen Server geladen (nicht von Google). Spielende können im Profil alle eigenen Daten auf dem Server löschen. Die Texte sind ein sorgfältiger Entwurf, aber keine Rechtsberatung.

## Tests

```bash
npm test
```

Startet einen eigenen Testserver und prüft Fragen, Tagesplan, Schnittstellen, Live-Spiel und die Website im Browser (Playwright). Auf GitHub laufen die Tests bei jedem Update automatisch (`.github/workflows/tests.yml`).

## Tägliche Erinnerung

Die Erinnerung verschickt der Server, wenn `/api/cron/remind` aufgerufen wird (frühestens ab 18 Uhr, höchstens einmal pro Tag, nur an Abonnenten ohne heutiges Ergebnis). Den Aufruf übernimmt der GitHub-Workflow `.github/workflows/erinnerung.yml` jeden Abend; er weckt dabei auch den schlafenden Render-Dienst. Die Schlüssel für Push-Nachrichten erzeugt der Server selbst und speichert sie in der Datenbank.

## Eigene Adresse (Domain)

1. Domain bei einem Anbieter kaufen (z. B. INWX, Strato, IONOS, Namecheap).
2. Bei Render: Web Service → **Settings** → **Custom Domains** → **Add Custom Domain**.
3. Die DNS-Einträge, die Render anzeigt, beim Domain-Anbieter eintragen (meist ein `CNAME` für `www` auf die onrender-Adresse).
4. Render richtet das HTTPS-Zertifikat automatisch ein.

## Online stellen

Ein einziger Node-Prozess. Render, Railway, Fly.io oder Docker:

```bash
docker build -t spanne . && docker run -p 3000:3000 -e DATABASE_URL=... spanne
```

Ohne Server (z. B. als statische Seite) laufen Tagesrätsel, Training und Profil trotzdem; Live-Spiel, Ligen und Gruppen blenden sich dann aus.

## Fragen hinzufügen

Fragen stehen in `public/questions.js`, englische Texte in `public/questions_en.js` (nach Frage-ID), Fotos in `public/photos.js` mit den Bildern in `public/photos/`.

- Neue Fragen immer **ans Ende** anhängen (neue Welle mit neuer `wave`-Nummer). Dann verschieben sich keine bestehenden Tagesrätsel.
- `Q(kategorie, frage, antwort, min, max, 'lin'|'log', einheit, fakt, nachkommastellen)`; Jahresfragen mit `Y(frage, jahr, min, max, fakt)`.
- Für Themen-Tage `theme: 'sport'` oder `theme: 'pop'` setzen.
- Nummernbereiche: Grundfragen 1–334, Fotos ab 1001, Wellen 6/7 ab 2001/3001, Welle 8 ab 4001/5001/6001, Welle 9 ab 7001/8001, Welle 10 ab 9001/10001/11001/12001. Doppelte Fragen nicht löschen (sonst verschieben sich Nummern), sondern mit `off: true` ausblenden.
- Seit 5. Dezember 2026 mischt das Tagesrätsel alle Fragen (alt und neu), jede kommt erst wieder, wenn ihr Topf leer ist. Neue Wellen in `WAVE_FROM` (questions.js) mit einem Startdatum in der Zukunft eintragen, sonst ändern sich schon gespielte Tage.
- Der Zeitstrahl wählt nur aus Jahresfragen bis Welle 9. Neue Wellen (ab 10) verändern ihn deshalb nicht; soll er sie nutzen, ein festes Startdatum wie bei `NEWCAT_START` einbauen.

## Bildnachweise

Die Foto-Fragen nutzen Bilder aus dem Bundesarchiv über Wikimedia Commons (Lizenz CC BY-SA 3.0 DE). Urheber und Signatur stehen bei jedem Bild im Spiel und in `public/photos.js`.
