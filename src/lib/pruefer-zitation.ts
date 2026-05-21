import type { Befund, Dokument, LitEintrag } from "./types";
import { erstelleIdGenerator } from "./id-gen";

const ZITAT = /\(([A-ZÄÖÜ][\wäöüß-]+(?:\s*(?:&\s*|et al\.\s*|,\s*)[A-ZÄÖÜ][\wäöüß-]+)*(?:\s+et al\.)?),\s*(\d{4})(?:,\s*S\.\s*(\d+f?f?))?\)/g;
const DIREKT = /"([^"\n]{25,})"/g;
const FREMDSTIL = /\b(Vgl|ebd|a\.a\.O|ibid)\b\.?/g;

interface InTextZitat {
  start: number;
  ende: number;
  nachnamen: string[];
  jahr: string;
  seite: string | null;
}

export function pruefeZitation(dokument: Dokument): Befund[] {
  const naechsteId = erstelleIdGenerator("z");
  const befunde: Befund[] = [];
  const lit = dokument.abschnitte.literaturverzeichnis;

  const text_ohne_lit = lit
    ? dokument.voller_text.slice(0, lit.start)
    : dokument.voller_text;

  const zitate = extrahiereZitate(text_ohne_lit);
  const lit_eintraege: LitEintrag[] = lit?.eintraege ?? [];

  if (!lit) {
    befunde.push({
      id: naechsteId(),
      kategorie: "zitation",
      status: "fehler",
      titel: "Literaturverzeichnis nicht gefunden",
      erklaerung:
        'Im Dokument konnte kein Abschnitt „Literaturverzeichnis" erkannt werden. Jedes wissenschaftliche Essay benötigt ein solches Verzeichnis.',
      start: null,
      ende: null,
      abschnitt: null,
    });
  }

  for (const z of zitate) {
    const passt = lit_eintraege.some(
      (e) => z.nachnamen.includes(e.nachname) && e.jahr === z.jahr,
    );
    if (!passt && lit) {
      befunde.push({
        id: naechsteId(),
        kategorie: "zitation",
        status: "fehler",
        titel: "In-Text-Zitat ohne Eintrag im Literaturverzeichnis",
        erklaerung: `Das Zitat (${z.nachnamen.join(", ")}, ${z.jahr}) hat keinen passenden Eintrag im Literaturverzeichnis. Jedes zitierte Werk muss dort vollständig aufgeführt werden.`,
        start: z.start,
        ende: z.ende,
        abschnitt: bestimmeAbschnitt(dokument, z.start),
      });
    }
  }

  for (const e of lit_eintraege) {
    const wird_zitiert = zitate.some(
      (z) => z.nachnamen.includes(e.nachname) && z.jahr === e.jahr,
    );
    if (!wird_zitiert) {
      befunde.push({
        id: naechsteId(),
        kategorie: "zitation",
        status: "warnung",
        titel: "Verzeichnis-Eintrag ohne In-Text-Zitat",
        erklaerung: `${e.nachname} (${e.jahr}) erscheint im Literaturverzeichnis, wird aber im Text nicht zitiert. Das Verzeichnis sollte nur tatsächlich verwendete Quellen enthalten.`,
        start: e.start,
        ende: e.ende,
        abschnitt: "literaturverzeichnis",
      });
    }
  }

  pruefeDirektzitate(text_ohne_lit, befunde, dokument, naechsteId);
  pruefeFremdstile(text_ohne_lit, befunde, dokument, naechsteId);
  pruefeAlphabetik(lit_eintraege, befunde, naechsteId);

  return befunde;
}

function extrahiereZitate(text: string): InTextZitat[] {
  const zitate: InTextZitat[] = [];
  let m: RegExpExecArray | null;
  ZITAT.lastIndex = 0;
  while ((m = ZITAT.exec(text)) !== null) {
    const namenTeil = m[1];
    const jahr = m[2];
    const seite = m[3] ?? null;
    const nachnamen = parseNachnamen(namenTeil);
    zitate.push({
      start: m.index,
      ende: m.index + m[0].length,
      nachnamen,
      jahr,
      seite,
    });
  }
  return zitate;
}

function parseNachnamen(roh: string): string[] {
  return roh
    .split(/\s*&\s*|\s+et al\.|,\s*/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && /^[A-ZÄÖÜ]/.test(s));
}

function pruefeDirektzitate(
  text: string,
  befunde: Befund[],
  dokument: Dokument,
  naechsteId: () => string,
): void {
  let m: RegExpExecArray | null;
  DIREKT.lastIndex = 0;
  while ((m = DIREKT.exec(text)) !== null) {
    // Einzelne Wörter in Anführungszeichen (Hervorhebung, Begriff) sind keine Direktzitate.
    if (!/\s/.test(m[1])) continue;
    const fenster = text.slice(m.index + m[0].length, m.index + m[0].length + 120);
    const hatSeite = /S\.\s*\d+|p\.\s*\d+|pp\.\s*\d+/u.test(fenster);
    if (!hatSeite) {
      befunde.push({
        id: naechsteId(),
        kategorie: "zitation",
        status: "fehler",
        titel: "Direktzitat ohne Seitenangabe",
        erklaerung:
          "Wörtliche Zitate erfordern im APA-Stil immer eine Seitenangabe, z. B. (Müller, 2024, S. 42).",
        start: m.index,
        ende: m.index + m[0].length,
        abschnitt: bestimmeAbschnitt(dokument, m.index),
      });
    }
  }
}

function pruefeFremdstile(
  text: string,
  befunde: Befund[],
  dokument: Dokument,
  naechsteId: () => string,
): void {
  let m: RegExpExecArray | null;
  FREMDSTIL.lastIndex = 0;
  while ((m = FREMDSTIL.exec(text)) !== null) {
    befunde.push({
      id: naechsteId(),
      kategorie: "zitation",
      status: "warnung",
      titel: `Stilfremde Abkürzung: ${m[1]}.`,
      erklaerung:
        'Im APA-Stil werden Abkürzungen wie „Vgl.", „ebd." oder „a.a.O." nicht verwendet. Stattdessen jede Quelle erneut nennen: (Müller, 2024).',
      start: m.index,
      ende: m.index + m[0].length,
      abschnitt: bestimmeAbschnitt(dokument, m.index),
    });
  }
}

function pruefeAlphabetik(
  lit: LitEintrag[],
  befunde: Befund[],
  naechsteId: () => string,
): void {
  for (let i = 1; i < lit.length; i++) {
    const vergleich = lit[i - 1].nachname.localeCompare(lit[i].nachname, "de");
    if (vergleich > 0) {
      befunde.push({
        id: naechsteId(),
        kategorie: "zitation",
        status: "warnung",
        titel: "Literaturverzeichnis nicht alphabetisch sortiert",
        erklaerung: `Der Eintrag „${lit[i].nachname}" steht nach „${lit[i - 1].nachname}", sollte aber davor erscheinen. Das Verzeichnis muss alphabetisch nach Nachname sortiert sein.`,
        start: lit[i].start,
        ende: lit[i].ende,
        abschnitt: "literaturverzeichnis",
      });
    }
  }
}

function bestimmeAbschnitt(dokument: Dokument, pos: number): Befund["abschnitt"] {
  const a = dokument.abschnitte;
  if (a.einleitung && pos >= a.einleitung.start && pos < a.einleitung.ende) return "einleitung";
  if (a.hauptteil && pos >= a.hauptteil.start && pos < a.hauptteil.ende) return "hauptteil";
  if (a.schluss && pos >= a.schluss.start && pos < a.schluss.ende) return "schluss";
  if (a.literaturverzeichnis && pos >= a.literaturverzeichnis.start && pos < a.literaturverzeichnis.ende) return "literaturverzeichnis";
  return "kopf";
}
