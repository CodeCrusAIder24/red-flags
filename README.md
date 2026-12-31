# Red Flag

Partyspiel im Browser, ohne Konto und ohne eigenen Server.

- `index.html`: jeder am eigenen Handy, mit Raumcode
- `ein-handy.html`: alle an einem Handy

## Spielen

https://codecrusaider24.github.io/red-flags/

Die Seite läuft über GitHub Pages (**Settings > Pages**, Branch `main`, Ordner `/ (root)`).

## Gut zu wissen

- Das Handy des Hosts verwaltet den Raum. Es muss das Spiel offen und den Bildschirm an haben.
- Nach Neuladen oder kurzer Sperre verbinden sich die Handys von selbst wieder.
- Die Handys verbinden sich direkt (vermittelt durch PeerJS). Blockiert ein Netz das, laufen die Nachrichten über öffentliche MQTT-Vermittler (EMQX, HiveMQ). Alle brauchen Internet.
- Nachrichten über die Vermittler sind mit einem Schlüssel aus dem Raumcode verschlüsselt. Der Code ist kurz, also nichts wirklich Geheimes auf die Zettel schreiben.
- Alle Zettel landen in einer Sammlung im Browser des Hosts und bleiben dort auch nach dem Spiel. Beim Erstellen eines Raums kann der Host sie mitnehmen oder leer anfangen. Das Spiel zeigt nicht an, wer welchen Zettel geschrieben hat.
- `test.html` prüft, welche Verbindungswege im aktuellen Netz funktionieren.
