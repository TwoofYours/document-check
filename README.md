# Document Check

Web-Modul zur Erkennung und Prüfung von Frachtdokumenten. Läuft komplett auf dem Gerät (iPhone, Android, Laptop), auch offline, kostenlos.

Adresse: https://twoofyours.github.io/document-check/

**Ablauf:** Soll-Nummer eingeben (auch nachträglich) → Beleg fotografieren →
- Dokumentart: Lieferschein, CMR-Frachtbrief, Palettenschein, Rechnung, Gutschrift, Packliste, Auftrag/Bestellung, Zolldokument, Wiegeschein (Versicherungsdokument nur, wenn keine andere Art passt)
- alle Nummern mit Beschriftung (`felder.alle_nummern`), Daten, Beträge, Kennzeichen
- Abgleich: `gefunden`, `pruefen` (fast gleich, z. B. O/0) oder `nicht_gefunden` (mit ähnlichster Nummer)
- **Scanner:** Dokumentränder werden automatisch gefunden, das Blatt zugeschnitten, entzerrt und Schatten entfernt; Ecken lassen sich von Hand nachziehen
- **PDF sofort:** durchsuchbares PDF (Foto + unsichtbarer Text), speichern, teilen oder an die aufrufende App übergeben

**Texterkennung:** [PaddleOCR PP-OCRv5](https://huggingface.co/PaddlePaddle) (Textzeilen finden: `PP-OCRv5_mobile_det`, Lesen: `latin_PP-OCRv5_mobile_rec`, Apache 2.0) über [onnxruntime-web](https://onnxruntime.ai/) (MIT) als WebAssembly. Schräge Zeilen werden einzeln gerade gerichtet. Download beim ersten Start ca. 24 MB, danach offline.

## Testlauf
Reiter „Testlauf“: Ordner wählen (z. B. ein per OneDrive synchronisierter SharePoint-Ordner) mit Unterordnern je Dokumentart (`Rechnung`, `Lieferschein`, `CMR`, `Palettenschein` …). Die App liest alle Bilder und PDFs, vergleicht mit dem Ordnernamen und zeigt Trefferquote je Art, Fehlzuordnungen und die Schlüsselwörter, an denen sie entschieden hat. Ergebnis als Tabelle kopierbar. PDFs werden lokal mit pdf.js (Apache 2.0) gelesen.

## Nutzung auf dem iPhone / Android
Seite öffnen, warten bis „Texterkennung bereit“ erscheint, dann Teilen → „Zum Home-Bildschirm“ (Android: Menü → „App installieren“).

## Aufruf aus anderer Software
- **Link:** `?soll=LS-2026-48213&zurueck=https://ihre-app.de/rueckgabe` → „Ergebnis übergeben“ öffnet `zurueck?ergebnis=<JSON>` (ohne PDF und Volltext).
- **iframe:** `frame.contentWindow.postMessage({ aktion: 'pruefen', soll: 'LS-2026-48213', bild: datei, id: 1 }, '*')` → Antwort `{ typ: 'documentcheck.ergebnis', anfrage: 1, ergebnis: {..., pdf: Blob, pdf_name} }`.
- **JavaScript:** `await DocumentCheck.pruefen(blob, 'LS-2026-48213')` (mit `pdf` als Blob), `await DocumentCheck.text(blob)` (nur Textzeilen).

## Dateien
`index.html` (App), `worker.js` (Texterkennung im Hintergrund), `engine/ocr-core.js` (Zeilen finden, gerade richten, lesen), `engine/ort*` (onnxruntime-web), `models/` (PP-OCRv5), `sw.js` (Offline-Speicher).
