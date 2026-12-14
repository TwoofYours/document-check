# Document Check

Web-Modul zur Erkennung und Prüfung von Frachtdokumenten, läuft komplett auf dem Gerät (iPhone, Android, Laptop), auch offline. Bildmodell: [Mirage](https://cactuscompute.com/blog/mirage) von Cactus Compute (22 MB, Apache 2.0), ausgeführt als WebAssembly im Browser.

**Ablauf:** Soll-Nummer eingeben → Beleg fotografieren → Dokumentart (Lieferschein, CMR-Frachtbrief, Rechnung, Gutschrift, Packliste, Auftrag/Bestellung, Zolldokument, Wiegeschein, Versicherungsdokument) → Nummern, Daten, Beträge, Kennzeichen → Abgleich: `gefunden`, `pruefen` oder `nicht_gefunden` (mit ähnlichster Nummer im Dokument). Zusätzlich listet `felder.alle_nummern` jede nummernartige Angabe mit Beschriftung (Kundennummer, Versicherungsnummer, IBAN …); Antippen übernimmt sie als Soll-Nummer.

Das Dokument wird in überlappenden Streifen gelesen; dadurch erkennt die kleine Texterkennung deutlich mehr Zeilen.

> Die Texterkennung von Mirage ist klein und nicht fehlerfrei. Bei „Bitte prüfen“ oder Rot das Original ansehen. Für den Produktivbetrieb empfiehlt sich als Texterkennung Apple Vision (iOS) bzw. Google ML Kit (Android); die Schnittstelle bleibt gleich.

Adresse: https://twoofyours.github.io/document-check/

## Nutzung auf dem iPhone
Seite in Safari öffnen, warten bis „Mirage bereit“ erscheint, dann Teilen → „Zum Home-Bildschirm“. Danach startet die App offline.

## Aufruf aus anderer Software
- **Link:** `?soll=LS-2026-48213&zurueck=https://ihre-app.de/rueckgabe` → „Ergebnis übergeben“ öffnet `zurueck?ergebnis=<JSON>`.
- **iframe:** `frame.contentWindow.postMessage({ aktion: 'pruefen', soll: 'LS-2026-48213', bild: datei, id: 1 }, '*')` → Antwort `{ typ: 'documentcheck.ergebnis', anfrage: 1, ergebnis: {...} }`.
- **JavaScript:** `await DocumentCheck.pruefen(blob, 'LS-2026-48213')`.

## Dateien
`index.html` (App), `worker.js` (Modell im Hintergrund), `sw.js` (Offline-Speicher), `engine/` (Cactus-Engine 4.2.2 als WebAssembly + `mirage.cact`).
