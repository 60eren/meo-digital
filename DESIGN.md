# DESIGN.md · meoform.de

Vorgabe für den Bau im Lumora-Look.
**Status: freigegeben am 31.12.2026 als neue Website.** Die frühere Driftwave-Fassung liegt im Branch `driftwave-hero`.

## 1. Haltung

Weiß, Schwarz, ein warmes Grau und das Blau aus dem Logo. Große Schrift, runde Formen, viel Luft. Auffallen darf nur eins: das 3D-Modell im Hero, das sich vom Rohentwurf zur fertigen Website verwandelt. Der Zollstock im Ablauf stammt aus derselben Szene. Das zweite Bild mit Bewegung ist der Laptop im KI-Abschnitt. Dazwischen bleibt die Seite ruhig.

Vorbild ist der Aufbau der Seite „Lumora“. Texte, Zahlen, Projekte und Bilder sind von Meoform.

## 2. Farben (Variablen in `meo.css`)

| Variable | Wert | Einsatz |
|---|---|---|
| `--bg` | #ffffff | Seite, Felder |
| `--surface` | #f1f0ee | Karten, ruhige Flächen |
| `--surface-2` | #e3e2df | Hover auf Karten |
| `--hero` | #cfcfcd | Hero und Kopf der Fallstudie. Steckt auch im Hero-Film: bei einer Änderung Film neu ausgeben und Wert in `home.js` anpassen |
| `--ink` | #0a0a0a | Beispielprojekt, Business-Paket, Kontakt, Menü |
| `--text` / `--muted` | #111111 / #62615d | Text |
| `--on-ink` / `--on-ink-muted` | #ffffff / #a6a6a3 | Text auf Schwarz |
| `--accent` | #2f5bea | Häkchen, Fokus, Knopf innerhalb der gezeigten App |
| `--accent-deep` | #1e3a8a | Hover auf Blau, Text auf hellem Blau |
| `--sky` | #8fb0ff | Akzent auf Schwarz |
| `--line` | #e6e5e2 | nur Trennlinien |
| `--line-control` | #85837d | Rand bedienbarer Elemente |
| `--error` | #b3261e | Fehlertext, Feldrand und Fokusring am fehlerhaften Feld |

Berechnete Kontraste: `--muted` auf Weiß 6,2, auf `--surface` 5,4 · `--hero-muted` auf `--hero` 6,2 · `--accent` auf Weiß 5,5 · `--on-ink-muted` auf `--ink` 8,1 · `--error` auf Weiß 6,5 · `--line-control` auf Weiß 3,8.
Auf `--hero` ist `--accent` nur für Flächen erlaubt (3,5), nicht für kleinen Text.

## 3. Schrift

Eine Familie: **Onest** (variabel, 100 bis 900), lokal in `fonts/onest.woff2`, Lizenz in `fonts/OFL-onest.txt`.

- Überschriften 500 oder 600, Laufweite −0,015 bis −0,03 em. Fließtext 16 px, Nebensachen 14 px, nie unter 13 px.
- Nicht in der Schriftdatei: → ✓ und der geschützte Bindestrich. Pfeile und Häkchen sind SVG, feste Begriffe wie E-Mail bekommen die Klasse `nb`.
- Größen in rem, Umbruchpunkte in em. So wächst die Seite mit, wenn jemand die Schrift im Browser größer stellt.

## 4. Formen und Raster

Container 88 rem. Karten 2 rem Radius, innere Flächen 1,25 rem, Felder 0,875 rem.
Ganz runde Form nur für Bedienbares und kleine Schilder. Der Knopf in der gezeigten App ist eckiger und blau, damit ihn niemand mit der Hauptaktion verwechselt.

| Ab | Was sich ändert |
|---|---|
| 0 | eine Spalte, Menü als Vollbild |
| 48 em (768 px) | Hero zweispaltig |
| 56,25 em (900 px) | Abschnitte zweispaltig, Leistungen als Tabelle |
| 68,75 em (1100 px) | Navigation im Kopf statt Menü, Zollstock liegt quer |
| 75 em (1200 px) | Hero dreispaltig mit Wasserzeichen |

## 5. 3D-Modell
Eine Blender-Szene (Cycles, vorgerendert): Zollstock als Haus, Handy mit Möbelmontage Holtmar im Eichenklotz, blaue Scheibe, Zimmermannsbleistift, Hobelspäne. Studiolicht `studio_small_09` von Poly Haven (CC0). Auf der Seite läuft kein 3D-Programm, nur fertige Bilder und ein kleiner WebGL-Shader.

Ablauf im Hero:
1. Startbild `start.webp`: Rohmodell, Zollstock gefaltet.
2. Film (3,5 s, einmal, stumm): Der Zollstock klappt an den Gelenken zum Haus auf, die Scheibe kippt hoch, die Farbe läuft durch das Modell. `film.webm`, für Safari `film.mp4`. Oben im Video steht das Bild auf `--hero`, unten die Transparenz.
3. Fertiges Standbild `fertig-960/1600.webp`.
4. Nur mit Maus: 17 Blickwinkel (−8° bis +8°) in `winkel/`, `f-*` fertig, `r-*` Rohmodell, deckungsgleich. Die Maus dreht das Modell und legt den Entwurf frei. Wird erst nach dem Film geladen.

Ohne JavaScript, ohne WebGL, mit weniger Bewegung oder Datensparen steht das fertige Standbild da.

Zollstock im Ablauf (`img/zoll/`): vier gerenderte Glieder quer, ab 68,75 em. Darunter senkrecht aus Kopf, Gelenk, Mittelstück (wiederholt sich nahtlos) und Fuß. Der Schatten kommt dort aus dem CSS, damit er über die Gelenke durchläuft.

## 6. KI-Demo im Laptop

Das Foto ist gerendert (Blender, Cycles): Laptop auf einem hellen Tisch am Fenster, dazu Tasse, Zollstock, Bleistift und Farbfächer. Kein Markenzeichen am Gerät. Auf dem Bildschirm liegt echtes HTML, deshalb ist die Schrift auf jedem Gerät scharf.

| Bild in `img/ki/` | Einsatz | Lage des Bildschirms (links, oben, Breite, Höhe) |
|---|---|---|
| `hoch-*` (1:1,4) | bis 87 em | 12,237 % · 21,111 % · 75,526 % · 33,717 % |
| `quer-*` (1:0,62) | ab 87 em (1392 px), Text steht links auf der Wand | 37,375 % · 10,444 % · 57,515 % · 57,979 % |

- Maße im Bildschirm in `--u`: immer 800 u breit, 500 u hoch. Schrift dort mindestens 13,7 u.
- Unter 87 em fährt eine Kamera heran, sobald der Laptop sonst zu klein wäre. 1 u ist dann etwa 1 px. Danach fährt sie zurück auf den ganzen Laptop. Antippen fährt heran, seitlich wischen wechselt die Spalte, „Ganzer Laptop“ geht zurück.
- Ablauf: Nachrichten kommen an → die KI sortiert → liest mit und überträgt Angaben → schreibt den Entwurf → der Mensch gibt frei. Die KI verschickt nie selbst.
- Jede Szene setzt zuerst ihren fertigen Zustand, die Bewegung läuft danach dorthin. Abbrechen heißt immer: fertiges Bild.
- Spielt einmal von selbst, wenn der Laptop zu sehen ist. Anhalten ist jederzeit möglich, außerhalb des Bildschirms steht alles. Mit reduzierter Bewegung wechseln nur die Zustände, ohne JavaScript steht eine fertig bearbeitete Nachricht da.
- Alle Namen, Nachrichten und Daten sind erfunden und so gekennzeichnet.

## 7. Bewegung

Einblenden einmalig, 700 bis 900 ms, `cubic-bezier(0.16, 1, 0.3, 1)`. Bedienung 200 bis 450 ms. Nur `transform`, `opacity` und Farben. Alles hinter `prefers-reduced-motion: no-preference`. Weiches Scrollen mit Lenis nur bei Maus.

## 8. Reihenfolge der Startseite

Hero mit Zusagen → Versprechen → Beispiel → KI mit einer Demo → Preise → Ablauf → Über mich → Leistungen → Fragen → Kontakt

KI und Leistungen haben am 31.12.2026 auf Wunsch von Eren die Plätze getauscht. Die KI bleibt ein Zusatz („Auf Wunsch dazu“). Gezeigt wird ein Beispiel, der Posteingang. Die Menüs aller Seiten folgen dieser Reihenfolge.

Hauptaktion: **Kostenloses Erstgespräch.** Jeder Knopf dazu öffnet dasselbe Formular als Fenster und trägt das Thema ein. Zweiter Weg: Anruf, oben immer sichtbar (Handy: Hörer-Symbol, beim Scrollen im Menü).

## 9. Regeln

1. Keine Zahl, Bewertung oder Kundenstimme, die nicht belegt ist.
2. Gezeigt wird ein Projekt: Möbelmontage Holtmar (`holtmar/`, Projektseite `referenzen/moebelmontage-holtmar.html`). Es hat am 31.12.2026 Lindner Holzwerk ersetzt. Betrieb, Person, Adresse und Bewertungen sind erfunden und dort so gekennzeichnet, auf Bildern der Meoform-Seiten ist keine Bewertung zu sehen. Es trägt immer das Schild „Eigenprojekt“, die Fußnote erklärt es. Weitere nur auf ausdrücklichen Wunsch.
3. Nichts von fremden Servern laden, auch keine Schrift.
4. Keine Versalien als Stil, keine Schrift unter 13 px, keine blassen Grautöne für Text.
5. Pro Ansicht ein schwarzer Hauptknopf. Zweite Wege bekommen nur einen Rand.
6. Höchstens ein farbiges Paket oder eine blaue Fläche pro Ansicht.
7. Rechtstexte werden nur im Aussehen geändert, nie im Wortlaut.
8. Keine Vorlagen-Muster: keine Rubrikzeile über jeder Überschrift, kein Zahlenblock mit Riesenziffern, keine Reihe gleicher Symbolkarten, keine Nummern ohne echte Reihenfolge.
9. Was unsichtbar ist, darf nicht per Tastatur erreichbar sein (`visibility: hidden`).

## 10. Dateien

| Datei | Inhalt |
|---|---|
| `meo.css`, `meo.js` | alle Seiten: Farben, Kopf, Menü, Knöpfe, Formular, Fuß |
| `home.css`, `home.js` | nur Startseite, mit der KI-Demo |
| `seite.css` | Projektseite, Rechtstexte, Danke |
| `holtmar/` | das Eigenprojekt als eigene Seite, mit eigenen Stilen, Bildern und Film |

**Offen:** Foto von Eren Özkan für den Abschnitt „Über mich“. Bis es da ist, steht der Abschnitt ohne Bildfläche.
