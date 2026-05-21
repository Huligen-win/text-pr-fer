import type { Dokument, AbschnittName, LitEintrag } from "./types";
import { zaehleWoerter } from "./types";

const SCHLUSS_NAMEN = [
  "Schlussteil",
  "Schluss",
  "Fazit",
  "Ausblick",
  "Zusammenfassung",
  "Diskussion",
];

const LIT_NAMEN = ["Literaturverzeichnis", "Quellenverzeichnis", "Bibliographie", "Bibliografie"];

const AI_NAMEN = [
  "Erklärung zur Verwendung künstlicher textgenerativer AI",
  "Erklärung zur AI-Nutzung",
  "AI-Nutzungserklärung",
  "KI-Nutzungserklärung",
];

interface Treffer {
  name: AbschnittName;
  start: number;
  ende_ueberschrift: number;
}

function findeUeberschrift(text: string, namen: string[]): Treffer | null {
  for (const name of namen) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(
      `(?:^|\\n)\\s*(?:\\d+\\s+)?${escaped}\\s*[:.]?\\s*(?:\\n|$)`,
      "i",
    );
    const m = re.exec(text);
    if (m) {
      return {
        name: "einleitung",
        start: m.index + (m[0].startsWith("\n") ? 1 : 0),
        ende_ueberschrift: m.index + m[0].length,
      };
    }
  }
  return null;
}

export function erkenneAbschnitte(text: string): Dokument["abschnitte"] {
  const abschnitte: Dokument["abschnitte"] = {};

  const einleitung = findeUeberschrift(text, ["Einleitung", "Introduction"]);
  const hauptteil = findeUeberschrift(text, ["Hauptteil", "Main", "Analyse"]);
  const schluss = findeUeberschrift(text, SCHLUSS_NAMEN);
  const literatur = findeUeberschrift(text, LIT_NAMEN);
  const ai = findeUeberschrift(text, AI_NAMEN);

  const treffer: { name: AbschnittName; ueberschrift_start: number; inhalt_start: number }[] = [];
  if (einleitung) treffer.push({ name: "einleitung", ueberschrift_start: einleitung.start, inhalt_start: einleitung.ende_ueberschrift });
  if (hauptteil) treffer.push({ name: "hauptteil", ueberschrift_start: hauptteil.start, inhalt_start: hauptteil.ende_ueberschrift });
  if (schluss) treffer.push({ name: "schluss", ueberschrift_start: schluss.start, inhalt_start: schluss.ende_ueberschrift });
  if (literatur) treffer.push({ name: "literaturverzeichnis", ueberschrift_start: literatur.start, inhalt_start: literatur.ende_ueberschrift });
  if (ai) treffer.push({ name: "ai_erklaerung", ueberschrift_start: ai.start, inhalt_start: ai.ende_ueberschrift });

  treffer.sort((a, b) => a.ueberschrift_start - b.ueberschrift_start);

  for (let i = 0; i < treffer.length; i++) {
    const aktuell = treffer[i];
    const naechster = treffer[i + 1];
    const start = aktuell.inhalt_start;
    const ende = naechster ? naechster.ueberschrift_start : text.length;
    const inhalt = text.slice(start, ende);
    const woerter = zaehleWoerter(inhalt);

    if (aktuell.name === "literaturverzeichnis") {
      abschnitte.literaturverzeichnis = {
        start,
        ende,
        woerter,
        eintraege: extrahiereLitEintraege(text, start, ende),
      };
    } else if (aktuell.name === "einleitung") {
      abschnitte.einleitung = { start, ende, woerter };
    } else if (aktuell.name === "hauptteil") {
      abschnitte.hauptteil = { start, ende, woerter };
    } else if (aktuell.name === "schluss") {
      abschnitte.schluss = { start, ende, woerter };
    } else if (aktuell.name === "ai_erklaerung") {
      abschnitte.ai_erklaerung = { start, ende, woerter };
    }
  }

  return abschnitte;
}

function extrahiereLitEintraege(text: string, start: number, ende: number): LitEintrag[] {
  const lit_text = text.slice(start, ende);
  const eintraege: LitEintrag[] = [];

  const eintragRe = /(^|\n)\s*([A-ZÄÖÜ][\wäöüß-]+(?:[^\n(]{0,200}))\((\d{4})[a-z]?\)/g;
  let m: RegExpExecArray | null;
  while ((m = eintragRe.exec(lit_text)) !== null) {
    const offsetIm = m.index + (m[1] ? m[1].length : 0);
    const absoluterStart = start + offsetIm;
    const ganzerKopf = m[2] + m[0].slice(m[0].length - (m[3].length + 2));
    const nachname = m[2].split(/[,\s]/u)[0].trim();
    eintraege.push({
      start: absoluterStart,
      ende: start + m.index + m[0].length,
      text: ganzerKopf,
      nachname,
      jahr: m[3],
    });
  }

  return eintraege;
}

export function findeTitelUndAutor(text: string): { titel: string | null; autor: string | null } {
  const zeilen = text.split(/\r?\n/).map((z) => z.trim());
  const sinnvolle = zeilen.filter((z) => z.length > 0).slice(0, 6);

  let titel: string | null = null;
  let autor: string | null = null;

  for (const z of sinnvolle) {
    if (/einleitung|hauptteil|fazit|literatur|abstract/i.test(z)) break;
    if (!titel) {
      titel = z;
      continue;
    }
    if (!autor && z.split(/\s+/).length <= 6 && /^[A-ZÄÖÜ]/.test(z)) {
      autor = z;
      break;
    }
  }

  return { titel, autor };
}
