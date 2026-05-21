# wiss-check

Web-Tool zur Kontrolle wissenschaftlicher Texte (Essays, 750–1000 Wörter) nach den Vorgaben aus den Skripten zum wissenschaftlichen Arbeiten. Lädt `.docx` oder `.pdf` hoch, prüft und markiert problematische Stellen direkt im Text.

## Was wird geprüft?

- **Struktur**: Einleitung (150–250 Wörter), Hauptteil (~500), Schlussteil (~100), Literaturverzeichnis, Gesamtwortzahl.
- **APA-Zitation**: Format `(Nachname, Jahr[, S. xx])`, Direktzitate brauchen Seitenangabe, jedes Zitat muss im Verzeichnis stehen und umgekehrt, Verzeichnis alphabetisch sortiert. Warnt bei stilfremden Abkürzungen wie „Vgl.", „ebd.", „a.a.O.".
- **Formatierung (nur DOCX)**: Schriftart (Times New Roman / Calibri / Arial / Liberation Serif / Liberation Sans), Schriftgröße (11/12 pt), Zeilenabstand 1,5, Seitenränder 2,5/2,5/2,5/2,0 cm, Blocksatz.
- **Stil**: Sehr lange Sätze (> 35 Wörter), vage Phrasen, „wie oben erläutert".

Jeder Befund wird im Originaltext **farblich markiert** (rot = Fehler, gelb = Warnung, blau = Info). Klick auf einen Eintrag in der Seitenleiste springt zur Stelle.

## Lokal starten

```bash
npm install
npm run dev
```

Browser: <http://localhost:3000>

## Deployment auf Vercel

1. Repo bei GitHub anlegen und Code pushen.
2. Bei <https://vercel.com> einloggen → "Add New" → "Project" → Repo importieren.
3. Framework wird automatisch als Next.js erkannt. Keine Umgebungsvariablen nötig.
4. "Deploy" klicken.

Funktions-Timeout ist auf 60 s gesetzt (`maxDuration` in `src/app/api/pruefen/route.ts`). Die Upload-Größe ist auf **4,5 MB** beschränkt (Vercel Hobby-Limit für Request-Body); das Frontend warnt vorher.

## Architektur

Stateless. Keine Datenbank, kein Login, kein Datei-Storage. Der Upload geht an `/api/pruefen`, wird im Speicher geparst, geprüft und als JSON zurückgegeben.

```
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                 ← Upload + Bericht (Client)
│   ├── globals.css
│   └── api/pruefen/route.ts     ← POST-Endpoint
├── lib/
│   ├── types.ts
│   ├── id-gen.ts
│   ├── abschnitte.ts            ← Überschriften-Heuristik
│   ├── loader-pdf.ts            ← pdfjs-dist
│   ├── loader-docx.ts           ← mammoth + jszip + fast-xml-parser
│   ├── pruefer-zitation.ts      ← Kern: APA-Regex + Cross-Check
│   ├── pruefer-struktur.ts
│   ├── pruefer-formatierung.ts
│   └── pruefer-stil.ts
└── components/
    ├── UploadForm.tsx           ← Drag & Drop
    ├── Bericht.tsx              ← Container
    ├── ScoreKacheln.tsx
    ├── BefundListe.tsx
    ├── TextMitMarkierungen.tsx  ← <mark>-Tags an Befund-Positionen
    └── WortzahlBalken.tsx
```

## Bewusst nicht im Scope

- Grammatik-/Rechtschreibprüfung (Word/LanguageTool übernimmt das)
- PDF-Formatierungsprüfung (unzuverlässig — bitte DOCX nutzen)
- Plagiatsprüfung
- Persistenz/Login (kann später über Supabase nachgerüstet werden)
- Inhaltliche Bewertung der Argumentation
