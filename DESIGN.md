# DESIGN.md: Meoform, Richtung „Auftragsblock“

Verbindlich für Startseite und Unterseiten. Texte, Preise und Funktionen stehen im HTML und werden durch das Design nicht verändert.

## Idee
In Meoform steckt „Form“. Die Kunden (Handwerk, kleine Betriebe) kennen Auftragsblöcke mit Durchschlag. Die Seite sieht deshalb aus wie ein gut gesetztes Formular: klare Felder, Tinte und ein gelbes Durchschlagblatt an den wichtigsten Stellen.
Stichworte: handfest, geordnet, freundlich.

## Farben (base.css)
| Variable | Wert | Einsatz |
|---|---|---|
| `--paper` | #ffffff | Grundfläche |
| `--mist` | #f1f4f8 | ruhige Wechselfläche |
| `--ink` | #17243d | Überschriften, Buttons, dunkle Flächen |
| `--text` | #3a4458 | Fließtext |
| `--muted` | #5b6579 | Nebentext |
| `--line` / `--line-strong` | #d6dce5 / #9aa5b7 | Feldlinien |
| `--blue` | #2b4a78 | Hover, Markierungen |
| `--canary` | #fae27c | Durchschlag: Hero, Rechnung, Business, Kontaktformular |

Gelb steht nur dort, wo etwas passieren soll. Text auf Gelb ist immer Tinte.

## Schrift
Archivo, eine variable Schrift, lokal in `/fonts`. Überschriften schmal (`font-stretch: 88%`, 620), Text normal breit (400/500/600). Fließtext mindestens 16 px, Nebentext mindestens 14 px.

## Bausteine
- **Feld:** Kasten mit 1-px-Linie, kleine Bezeichnung oben links, Wert darunter. Gilt für Fakten, Preise, Demo und Formular.
- **Abrisskante:** nur an Rechnung und Kontaktformular.
- **Radius:** 4 px Felder, 6 px Buttons, 10 px App-Fenster und Bilder. Keine Pillen.
- **Button:** Tinte auf Hell, Gelb auf Tinte. Zustände: Hover, Fokus, gedrückt, beschäftigt.

## Raster
Breite 1280 px, 12 Spalten, Abstände in 4er-Schritten. Umbrüche bei 640, 900 und 1100 px.

## Bewegung
Erklärende Animationen bleiben (Illustrationen, Rechnung, Posteingang, Ablauf). Kein Einblenden jedes Abschnitts. Alles respektiert `prefers-reduced-motion`.

## Niemals
1. Verlauf in Text oder Hintergrund
2. Cremefarbener Grund
3. Nummerierte Rubriken (01, 02 …) bei Dingen ohne Reihenfolge
4. Pillen-Buttons und Chips in Tablettenform
5. Reihen gleicher runder Karten mit Schatten
6. Gelb als Deko
7. Schriften oder Skripte von fremden Servern

## Dateien
- `base.css`: Farben, Schrift, Buttons, Fußzeile (alle Seiten)
- `home.css` und `home.js`: Startseite
- `seite.css`: Fallstudien, Impressum, Datenschutz, Danke
- `style.css` und `script.js`: altes Design, werden von keiner Meoform-Seite mehr geladen
