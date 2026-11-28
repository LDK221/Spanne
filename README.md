# SPANNE

Das Schätzspiel, bei dem du auf dein eigenes Wissen wettest.

Du gibst keine Zahl ab, sondern einen **Bereich**. Liegt die richtige Antwort darin, gibt es Punkte, und zwar umso mehr, je enger der Bereich ist: `1000 × (1 − Breite)³`. Liegt sie daneben, gibt es 0 Punkte.

## Modi und Funktionen

- **Tagesrätsel**: 5 Fragen pro Tag, für alle gleich, mit einem Joker (doppelte Punkte, −300 bei Fehlschuss). Emoji-Ergebnis zum Teilen.
- **Themen-Tage**: sonntags nur Sport, freitags Popkultur. An den anderen Tagen ist eine **Foto-Frage** dabei („Wann wurde dieses Foto aufgenommen?“).
- **Training**: endlos zufällige Fragen aus allen Kategorien.
- **Live-Spiel „Squeeze“**: 2 bis 8 Leute. Erst setzen alle geheim, dann werden alle Spannen aufgedeckt, und jeder darf seine nur noch verkleinern. Der engste Treffer pro Runde bekommt +250.
  - **Schnelles Spiel**: automatische Zuteilung zu anderen Wartenden, Start ab 2 Spielern nach 15 Sekunden.
  - **Raum mit Freunden**: 4-Buchstaben-Code oder Einladungslink.
- **Ligen**: Bestenliste für heute, diese Woche und diesen Monat.
- **Freundesgruppen**: Gruppe gründen, Code oder Link teilen, eigene Wochenliga (Montag bis Sonntag) mit Wochensieger.
- **Archiv**: jedes vergangene Tagesrätsel nachspielen.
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

## Bildnachweise

Die Foto-Fragen nutzen Bilder aus dem Bundesarchiv über Wikimedia Commons (Lizenz CC BY-SA 3.0 DE). Urheber und Signatur stehen bei jedem Bild im Spiel und in `public/photos.js`.
