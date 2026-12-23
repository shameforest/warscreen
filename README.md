# WARSCREEN

Eine Weltkarte, die Kriege und Krisen einfach erklärt: was geschieht, wie es dazu kam, wer beteiligt ist und was jede Seite sagt. 97 Orte, Datenstand 23. Dezember 2026.

Eine Seite für Smartphone, Tablet und Computer. Sie passt sich der Bildschirmgröße an.

> **Noch nicht öffentlich.** Die Texte entstanden mit KI und sind noch nicht vollständig von Menschen geprüft. Impressum und Datenschutzerklärung fehlen.

## Auf dem eigenen Rechner ansehen

Die Seite wird aus den Datensätzen in `inhalte/` gebaut und braucht einen kleinen Webserver. Mit [Node.js](https://nodejs.org) und [Python](https://www.python.org/downloads/) geht das so, im Projektordner:

```
node werkzeug/seite.mjs
python3 -m http.server 8000 -d ausgabe
```

Unter Windows heißt der Befehl `python` statt `python3`. Danach `http://localhost:8000` im Browser öffnen.

## Ins Netz stellen

`node werkzeug/seite.mjs` legt die fertige Seite in `ausgabe/`. Dieser Ordner läuft auf jedem einfachen Webspace, nur der Knopf „Admin“ führt dort ins Leere.

Für [Vercel](https://vercel.com) ist alles in `vercel.json` eingestellt. Ist dieses Projekt dort verbunden, erscheint jede Änderung auf GitHub nach kurzer Zeit auf der Seite.

GitHub Pages geht im kostenlosen Tarif nur mit einem öffentlichen Projekt.

## Auf Smartphone und Tablet wie eine App

- **Android, Chrome:** Menü mit den drei Punkten, dann „Zum Startbildschirm hinzufügen“.
- **iPhone und iPad, Safari:** Teilen, dann „Zum Home-Bildschirm“.

## Vor der Veröffentlichung

1. Texte, Zahlen, Fotos und Bildunterschriften von Menschen prüfen lassen.
2. Impressum mit Name und Anschrift und eine Datenschutzerklärung ergänzen (`index.html`, Menü „Mehr“).
3. Nutzungsbedingungen der Datenquellen prüfen, vor allem OECD, SIPRI und Kiel Institut.
4. Zeichen und Fahnen verbotener Gruppen auf Fotos rechtlich prüfen.
5. Erst dann die Sperre für Suchmaschinen entfernen: `noindex` in `index.html` und `X-Robots-Tag` in `vercel.json`.

## Was wo liegt

| Pfad | Inhalt |
| --- | --- |
| `index.html` | Aufbau der Seite |
| `app.js`, `funktionen.css` | Karte, Storys, Ortsseiten, Aussehen |
| `teilen.js`, `karten.js`, `qrcode.js` | Teilen in sozialen Medien |
| `inhalte/` | alle Texte, Zahlen, Quellen und Bildnachweise, je Ort ein Datensatz |
| `aenderungen/` | freigegebene Änderungen aus der Kontrollseite |
| `werkzeug/`, `kontrolle/` | baut die Seite, Kontrollseite. Siehe [KONTROLLE.md](KONTROLLE.md) |
| `fotos/`, `videos/` | Bilder und Kurzvideos |
| `schriften/` | Schriften mit Lizenztexten |
| `zeichen/`, `manifest.webmanifest` | Symbol und Einstellungen für den Startbildschirm |

## Rechte

- **Fotos:** überwiegend aus Wikimedia Commons, unter verschiedenen freien Lizenzen. Urheber, Lizenz und Quelle stehen bei jedem Bild auf der Seite und in `inhalte/bilder/`. Sie müssen erhalten bleiben.
- **Karte:** Natural Earth, gemeinfrei.
- **Konfliktdaten:** Uppsala Conflict Data Program, CC BY 4.0. Weitere Quellen stehen an jedem Ort.
- **Schriften:** Overpass und Atkinson Hyperlegible Next, SIL Open Font License 1.1.
- **Inhalte:** bauen auf dem Projekt „Weiße Flecken“ auf.

Für das Projekt als Ganzes ist noch keine Lizenz festgelegt.
