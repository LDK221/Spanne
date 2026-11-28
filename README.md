# SPANNE

Das Schätzspiel, bei dem du auf dein eigenes Wissen wettest.

Du gibst keine Zahl ab, sondern einen **Bereich**. Liegt die richtige Antwort darin, gibt es Punkte, und zwar umso mehr, je enger der Bereich ist: `1000 × (1 − Breite)³`. Liegt sie daneben, gibt es 0 Punkte.

## Modi

- **Tagesrätsel**: 5 Fragen pro Tag, für alle gleich, mit einem Joker (doppelte Punkte, −300 bei Fehlschuss). Dazu ein Emoji-Ergebnis zum Teilen und eine Tages-Bestenliste.
- **Training**: endlos zufällige Fragen aus allen Kategorien.
- **Live-Raum „Squeeze“**: 2 bis 8 Spieler über einen 4-stelligen Code oder einen Einladungslink. Erst setzen alle geheim, dann werden alle Spannen aufgedeckt, und jeder darf seine nur noch verkleinern. Der engste Treffer pro Runde bekommt +250.
- **Kalibrierungs-Profil**: Trefferquote, durchschnittliche Breite, Werte pro Kategorie, ein Diagramm „Mut gegen Treffer“ und ein Spielertyp (Angsthase, Hochstapler, Scharfschütze, …).

Die Fragendatenbank umfasst 165 Fragen in 6 Kategorien (Wann? Wie weit? Wie viele? Wie groß? Wie teuer? Wie lange?) und liegt in `public/questions.js`. Große Zahlen werden auf einer logarithmischen Skala geschätzt.

## Lokal starten

```bash
npm install
npm start
```

Dann http://localhost:3000 öffnen. Für Mehrspieler im selben WLAN reicht die lokale IP-Adresse des Rechners (z. B. http://192.168.0.12:3000).

## Online stellen

Es ist ein einziger Node-Prozess ohne Datenbank. Die Bestenliste wird in `data/scores.json` gespeichert, den Ordner kann man mit `DATA_DIR` ändern.

- **Render / Railway / Fly.io**: Repo verbinden, Startbefehl `npm start`, fertig. WebSockets laufen auf demselben Port. Wenn die Bestenliste Neustarts überleben soll, ein Volume nach `/app/data` mounten.
- **Docker**: `docker build -t spanne . && docker run -p 3000:3000 -v spanne-data:/app/data spanne`

Ohne Server (z. B. wenn `public/index.html` als statische Seite gehostet wird) funktionieren Tagesrätsel, Training und Profil trotzdem; Live-Räume und Bestenliste blenden sich dann aus.

## Fragen hinzufügen

In `public/questions.js` eine Zeile ergänzen:

```js
Q('weit', 'Wie weit ist es von A nach B?', 1234, 10, 20000, 'log', 'km', 'Spannender Fakt dazu.'),
Y('Wann geschah X?', 1969, 1900, 2026, 'Fakt.'),
```

Die Parameter sind Kategorie, Frage, Antwort, Skala-Minimum, Skala-Maximum, `lin` oder `log`, Einheit, Fakt und optional die Nachkommastellen der Antwort. Die Skala sollte deutlich breiter sein als die Antwort, sonst ist die Frage zu leicht.
