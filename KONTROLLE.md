# Kontrollseite

Ein interner Bereich für zwei Personen: Texte ändern, Entwürfe freigeben, Verlauf ansehen, Änderungen zurücknehmen. Ohne KI, ohne Datenbank.

## Wie es zusammenhängt

| Ordner | Inhalt |
| --- | --- |
| `inhalte/orte/` | ein Datensatz je Ort mit allen Texten, Zahlen und Quellen |
| `inhalte/bilder/` | Fotos, Grafiken und Kartenpunkte je Ort |
| `inhalte/gemeinsam/` | was für alle Orte gilt: Meldungen, Karte, Zeitreise |
| `aenderungen/` | jede freigegebene Änderung mit Name und Uhrzeit |
| `werkzeug/` | baut daraus die Seite |
| `kontrolle/` | die Kontrollseite |

Steht ein Satz an mehreren Stellen, gibt es ihn im Datensatz nur einmal. Die anderen Stellen verweisen darauf: `{"$": "/text/kurz"}`.

Entwürfe liegen im Zweig `entwuerfe`. Eine Freigabe schreibt Text und Verlauf in einem Schritt nach `main`, danach baut Vercel die Seite neu.

## Einmal einrichten

1. **Zweig `entwuerfe`** anlegen. Er braucht nur eine `vercel.json` mit `{"git":{"deploymentEnabled":false}}`, oben und in `kontrolle/`.
2. **GitHub-App** anlegen (Settings, Developer settings, GitHub Apps):
   - Callback URL: `https://ADRESSE/api/zurueck`
   - Webhook ausschalten
   - Repository permissions: Contents „Read and write“, sonst nichts
   - „Any account“. Bei „Only on this account“ kann sich laut GitHub außer dem Besitzer vermutlich niemand anmelden. Hinein kommt trotzdem nur, wer in `ERLAUBT` steht.
   - danach nur im Projekt `warscreen` installieren und ein Client secret erzeugen
3. **Vercel-Projekt** aus diesem GitHub-Projekt anlegen, Root Directory `kontrolle`. Umgebungswerte, nur für Production:

| Name | Wert |
| --- | --- |
| `ADRESSE` | `https://…` der Kontrollseite |
| `REPO` | `shameforest/warscreen` |
| `GITHUB_CLIENT_ID` | aus der GitHub-App |
| `GITHUB_CLIENT_SECRET` | aus der GitHub-App, als „Sensitive“ |
| `FREIGABE` | Nummern der Konten, die veröffentlichen dürfen. Im kostenlosen Vercel-Tarif nur die Nummer des Besitzers, siehe unten. |
| `ERLAUBT` | Nummern der erlaubten GitHub-Konten, mit Komma, dahinter auf Wunsch der angezeigte Name: `123=anna, 456=ben`. Die Nummer steht unter `https://api.github.com/users/NAME` bei `id`. |

4. Die zweite Person im GitHub-Projekt als Mitarbeiter einladen.

5. Das Vercel-Projekt der Website unter Settings, Git mit diesem GitHub-Projekt verbinden. Sonst erscheinen Freigaben nicht von selbst.

## Neue Fassung der Seite übernehmen

`github/web.py` in einen leeren Ordner bauen lassen, nie direkt in dieses Projekt. Dann:

```
node werkzeug/nachziehen.mjs <neue Fassung> .
```

Das trägt alle freigegebenen Änderungen wieder ein. Passt eine nicht mehr, wird nichts geschrieben und die Stelle genannt.

## Prüfen

```
node werkzeug/bauen.mjs inhalte /tmp/daten <daten-Ordner zum Vergleich>
node --test kontrolle/test/*.test.mjs
PLAYWRIGHT=<node_modules-Ordner> node kontrolle/test/seite.mjs
node kontrolle/test/server.mjs 8130     # zum Ausprobieren, mit nachgebautem GitHub
```

## Was geschützt ist und was nicht

- Angemeldet wird über GitHub. Die Liste der erlaubten Konten gilt bei jeder Anfrage neu.
- Der Zugang zu GitHub steckt verschlüsselt im Cookie der angemeldeten Person, gilt höchstens 8 Stunden und nur für dieses eine Projekt.
- Zahlen, Tote, Schuldfragen und Sichtweisen lassen sich nur einzeln freigeben. Das prüft der Server.
- Vercel baut im kostenlosen Tarif bei privaten Projekten nur, was der Besitzer selbst nach GitHub schreibt ([Quelle](https://vercel.com/docs/deployments/troubleshoot-project-collaboration)). Deshalb schreibt die zweite Person Entwürfe und der Besitzer gibt frei. Mit dem Tarif Pro kann `FREIGABE` leer bleiben.
- Wer freigeben darf, kann auch eigene Entwürfe freigeben. Das ist gewollt, damit niemand warten muss.
- Beide haben Schreibrechte am Projekt und könnten auch die Kontrollseite selbst verändern. Hier darf deshalb nie ein Claude-Schlüssel liegen.
