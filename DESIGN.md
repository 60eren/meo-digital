# DESIGN.md · meoform.de

Verbindliche Vorgabe für den Bau. Grundlage ist das bestehende Design der Startseite mit Driftwave, Seed 808.
**Status: freigegeben am 28.12.2026.**

Werte ohne Zusatz stehen so schon im Code. **NEU** heißt: gibt es heute nicht oder anders und wird mit der Freigabe verbindlich.

## 1. Haltung

Warmes Papier, fast schwarze Schrift, ein Blau. Die Seite wirkt ruhig und genau, wie ein gut gesetztes Angebot. Auffallen darf nur eins: die Strömung im Hero.

## 2. Farben

```css
:root {
  /* Flächen */
  --bg: #f5f4f0;          /* Papier, Seitenhintergrund */
  --bg-alt: #ecebe5;      /* Abschnitte im Wechsel */
  --surface: #ffffff;     /* Karten */
  --blue-tint: #e9edf3;   /* Mini-Demo, Illustration */
  --sand: #ebe4d6;        /* nur Kachel „Sicherheit“ bei Über Meoform */
  --navy: #17243d;        /* Tagline, Business-Paket */
  --ink: #111113;         /* Kontakt, Footer, Buttons */
  --panel: #1b1b1e;       /* NEU als Variable: Formularkarte */

  /* Text */
  --text: #3b3b41;
  --muted: #66656d;
  --on-ink: #f5f4f0;
  --on-ink-muted: #a9a8a3;
  --on-navy-muted: #c8d2e2; /* NEU als Variable */
  --on-sand: #6b5a3c;     /* NEU als Variable, 5,3:1 auf --sand */

  /* Akzent */
  --accent: #2b4a78;
  --sky: #8fb0d6;         /* Akzent nur auf dunklen Flächen */

  /* Linien */
  --line: #d9d7cf;        /* nur Trennlinien */
  --line-strong: #bdbab0; /* Trennlinien, Driftwave-Sand */
  --line-control: #87847a;      /* NEU: Rand bedienbarer Elemente */
  --line-control-dark: #7d7d7c; /* NEU: Rand der Formularfelder */

  /* Zustände */
  --ink-hover: #2a2a2e;
  --error: #ffb4ab;        /* NEU als Variable: Fehlertext auf Dunkel */
  --error-line: #ff8a80;   /* NEU als Variable: Feldrand bei Fehler */
}
```

### Kontraste (berechnet nach WCAG)

| Farbe | auf `--bg` | auf `--bg-alt` | auf `--surface` | auf `--blue-tint` |
|---|---|---|---|---|
| `--ink` | 17,1 | 15,8 | 18,9 | 16,1 |
| `--text` | 10,1 | 9,3 | 11,1 | 9,5 |
| `--muted` | 5,2 | 4,8 | 5,8 | 4,9 |
| `--accent` | 8,1 | 7,5 | 8,9 | 7,6 |
| Helles Ende der Hero-Überschrift, #666 | 5,2 | – | – | – |

| Farbe | auf `--ink` | auf `--panel` | auf `--navy` |
|---|---|---|---|
| `--on-ink` | 17,1 | 15,6 | 14,1 |
| `--on-ink-muted` | 7,9 | 7,2 | 6,5 |
| `--on-navy-muted` | – | – | 10,2 |
| `--sky` | 8,4 | 7,6 | 6,9 |
| `--error` | 11,1 | 10,1 | 9,1 |
| `--line-control-dark` | 4,6 | 4,2 | – |

**Grenzwerte:** Text mindestens 4,5:1. Ränder bedienbarer Elemente mindestens 3:1. `--line` und `--line-strong` (1,3 und 1,8 auf Papier) dürfen deshalb nie der einzige Hinweis auf ein Bedienelement sein.

**Verteilung:** etwa 80 % Papier und Weiß, 15 % Schwarz und Navy, 5 % Blau.

## 3. Schrift

**Eine Familie: Geist** in 400, 500 und 600. Ersatz: `ui-sans-serif, system-ui, sans-serif`.
**NEU:** Geist Mono entfällt. Geist liegt als WOFF2 auf dem eigenen Server statt bei Google Fonts.

| Stufe | Handy | ab 768 px | ab 1100 px | Gewicht, Laufweite |
|---|---|---|---|---|
| H1, Hero | 36/40 | 48/48 | 60/60 | 600, −0,03 em |
| H2, Abschnitt | 30/36 | 36/40 | 48/48 | 600, −0,025 em |
| H3, groß | 30/36 | 30/36 | 36/40 | 600, −0,02 em |
| H4 | 24/32 | 30/36 | 30/36 | 600, −0,02 em |
| H5 | 20/28 | 24/32 | 24/32 | 600, −0,015 em |
| Titel | 20/28 | 20/28 | 20/28 | 500 |
| Text groß | 18/28 | 18/28 | 18/28 | 400 |
| Text | 16/24 | 16/24 | 16/24 | 400 |
| Klein, Label | 14/20 | 14/20 | 14/20 | 400 oder 500 |
| Fußnote | 12/16 | 12/16 | 12/16 | 400, nur Nebensachen |

Angaben: Größe/Zeilenhöhe in px, im Code als rem. Zahlen in Preisen und Tabellen mit `tabular-nums`. Fließtext höchstens 640 px breit.

## 4. Abstände und Radien

**Abstände:** 2, 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96 px (`--s-25` bis `--s-900`). Keine Zwischenwerte.

- Abschnitt, Handy: 80 px oben und unten
- Abschnitt, ab 768 px: 96 px oben, 120 px unten
- Abschnittskopf zum Inhalt: 48 px, ab 960 px 64 px

| Radius | Wert | Einsatz |
|---|---|---|
| `--r-md` | 6 px | Fokusrahmen |
| `--r-lg` | 8 px | Sprunglink |
| `--r-xl` | 12 px | Bilder, Felder, innere Karten |
| `--r-2xl` | 16 px | große Karten, Demo-Fenster |
| `--r-full` | rund | Buttons, Filter, Navigation |

## 5. Zustände

### Button

Höhe mindestens 44 px, runde Form, 16/24 in 600, Innenabstand 12 × 24 px. **NEU:** Auch kleine Buttons und Filter haben 44 px Klickfläche (heute 36 und 40 px).

| Zustand | Primär | Sekundär | Hell, auf Dunkel |
|---|---|---|---|
| Normal | `--ink`, Schrift `--on-ink` | transparent, Schrift `--ink`, Rand `--line-control` **NEU** | `--on-ink`, Schrift `--ink` |
| Hover | `--ink-hover` | Rand `--ink` | #ffffff |
| Fokus | 2 px `--accent`, 3 px Abstand | gleich | 2 px `--on-ink`, 3 px Abstand |
| Gedrückt | `scale(0.97)` | gleich | gleich |
| Lädt | Deckkraft 0,7, Text „Wird gesendet …“, `aria-busy` | gleich | gleich |
| Deaktiviert **NEU** | `--line`, Schrift `--text` (7,7:1), kein Hover | Rand `--line`, Schrift `--muted` | `--panel`, Schrift `--on-ink-muted` |

Im Business-Paket (Navy) ist der Button weiß mit Schrift `--navy` (15,5:1).

### Link

| Zustand | Pfeil-Link | Link im Text |
|---|---|---|
| Normal | 500, `--ink`, 1 px Linie in `--line-strong`, Pfeil → | unterstrichen, Farbe des Texts |
| Hover | Linie in Textfarbe, Pfeil 4 px nach rechts | Linie 2 px **NEU** |
| Fokus | 2 px `--accent`, 3 px Abstand | gleich |
| Gedrückt **NEU** | `--accent` | `--accent` |
| Besucht | wie normal | wie normal |

Auf dunklen Flächen gilt `--on-ink` statt `--ink` und `--sky` statt `--accent`.

### Formularfeld, auf `--panel`

Label immer sichtbar darüber, 14/20 in 500. Eingabe 16 px, Innenabstand 12 × 16 px, Radius 12 px.

| Zustand | Aussehen |
|---|---|
| Normal | Fläche `--ink`, Rand `--line-control-dark` **NEU** (heute 2,4:1, zu schwach) |
| Hover **NEU** | Rand `--on-ink-muted` |
| Fokus | Rand und 2 px Rahmen in `--on-ink`, 2 px Abstand |
| Ausgefüllt | wie normal, Schrift `--on-ink` |
| Fehler | Rand `--error-line`, darunter Text in `--error`, per `aria-describedby` verbunden |
| Deaktiviert **NEU** | Fläche `--panel`, Schrift `--on-ink-muted`, `cursor: not-allowed` |
| Gesendet | Weiterleitung auf `danke.html` |

Fehler erscheinen beim Absenden oder Verlassen eines ausgefüllten Felds, nie beim Tippen.

## 6. Raster und Umbruchpunkte

Container höchstens 1200 px, Seitenrand 24 px, ab 768 px 40 px. 12 Spalten. Abschnittskopf ab 960 px im Verhältnis 3 zu 9: links Rubrik, rechts Überschrift.

| Ab | Was sich ändert |
|---|---|
| 0 | eine Spalte, Menü als Vollbild, Hero-Projekte seitlich wischbar |
| 768 px | Hero-Text neben Buttons, Arbeiten, Ablauf und Zusatzleistungen zweispaltig |
| 960 px | volle Navigation, Leistungen 2, Preise 3 Spalten, Hero-Projekte im Raster |
| 1100 px | größte Überschriften, Ablauf vierspaltig |

**NEU:** Die Live-Demo wechselt bei 960 statt 860 px. Danach gibt es nur diese drei Umbruchpunkte. Bei 320 px darf nichts seitlich herausragen.

## 7. Driftwave im Hero

Fester Bestandteil der Seite. Dateien: `driftwave.js`, Aufruf in `home.js`.

| Einstellung | Wert |
|---|---|
| Seed | 808 |
| Tempo | 1 |
| Linien | 2.800, rechnet sich auf die Fläche um: rund 940 bei 390 px, 2.960 bei 1440 px |
| Farben | `--line-strong` und `--ink`, etwa 80 zu 20 |
| Dämpfung hinter Text | Überschrift 0,045, kleiner Text 0,03 |

- Nur im Hero, volle Breite, immer hinter dem Inhalt und nie anklickbar.
- Kontrast der Überschrift mindestens 4,5:1. Gemessen: 4,7:1 an der dunkelsten Stelle.
- Neue Texte im Hero kommen in die Liste `calm`, sonst laufen Linien ungedämpft dahinter.
- Pause außerhalb des Sichtbereichs, Standbild bei `prefers-reduced-motion`, ohne WebGL leerer Hintergrund.
- Seed, Tempo oder Linienzahl ändern heißt: Kontrast bei 390, 768 und 1440 px neu messen.

**Übrige Bewegung:** Einblenden 700 ms, Bedienung 160 bis 300 ms, Kurve `cubic-bezier(0.22, 1, 0.36, 1)`.

## 8. Reihenfolge der Abschnitte

Hauptaktion der Seite: **Kostenloses Erstgespräch buchen.**

```text
 Navigation   [MEO        Links          (Erstgespräch)]   schwebend

 Hero         Rubrik                          ~~~~~~~~~
 Papier       H1 über zwei Zeilen             ~~ Driftwave
              Text              (Button)  Link →
              Preis   | Antwort | Sicherheit
              [ Projekt groß   ] [ klein ] [ klein ]

 01 Leistungen    [ Websites, hell ] [ KI, dunkel ]
 Papier           [ Mini-Demo Rechnung, hellblau  ]

 Versprechen      Zwei Sätze, groß
 Navy

 02 Live-Demo     Schritte 1 bis 5 | [ Posteingang ]
 Papier           bleibt beim Scrollen stehen

 03 Arbeiten      Filter
 Papier           [ Projekt ]
                              [ Projekt, versetzt ]

 04 Über Meoform  Text, Kompetenzen, Fakten
 Papier dunkler

 05 Preise        [ Start ] [ Business, Navy ] [ Premium ]
 Papier           [ Sicherheitscheck ] [ Automatisierung ]

 06 Ablauf        1 ——— 2 ——— 3 ——— 4
 Papier dunkler

 07 FAQ           Überschrift steht | Fragen klappen auf
 Papier

 08 Kontakt       Kontaktdaten | [ Formular ]
 Schwarz

 Footer           Logo | Impressum, Datenschutz | ©
```

Auf dem Handy steht alles untereinander, in derselben Reihenfolge.

## 9. Verbote für diese Seite

1. **Keine Verläufe.** Einzige Ausnahme ist die Hero-Überschrift von Schwarz nach #666.
2. **Kein zweiter Animationshintergrund.** Driftwave bleibt allein im Hero.
3. **Keine drei gleichen Karten nebeneinander.** In den Preisen hebt sich Business immer in Navy ab.
4. **Keine neue Akzentfarbe.** Grün, Rot und Orange nur für Status innerhalb der Demos und für Fehler.
5. **Keine zweite Schrift** und keine Labels in Großbuchstaben.
6. **Keine erfundenen Belege:** keine Bewertungen, Kundenzahlen, Kundenlogos oder „Am häufigsten gewählt“ ohne echte Zahlen.
7. **Eigenprojekte nie ohne Kennzeichnung „Eigenprojekt“.**
8. **Keine Schatten auf Karten.** Karten trennen sich durch Rand oder Fläche, nur das Demo-Fenster darf einen Schatten haben.
9. **Keine Stockfotos und keine Emojis als Icons.**
10. **Keine externen Schriften, Karten oder Tracker.**
11. **Keine Hex-Werte außerhalb der Variablen,** ausgenommen Illustrationen und Demo-Status.

## 10. Was der Bau am heutigen Stand ändert

1. „Am häufigsten gewählt“ wird zu „Empfohlen“.
2. Geist lokal einbinden, Google Fonts und Geist Mono entfernen. Die Datenschutzerklärung erwähnt Google Fonts heute nicht.
3. Ränder von Formularfeldern, Sekundär-Buttons und Filtern auf mindestens 3:1 bringen.
4. Klickflächen kleiner Buttons und Filter auf 44 px.
5. Fehlende Zustände ergänzen: deaktiviert, gedrückt beim Link, Hover beim Feld.
6. Wechsel der Live-Demo von 860 auf 960 px legen.
7. Abweichende Radien (10 und 24 px) und feste Farbwerte durch Variablen ersetzen.
