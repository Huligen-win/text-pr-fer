import type { Befund, Dokument } from "./types";
import { erstelleIdGenerator } from "./id-gen";

const VAGE_PHRASEN = [
  { text: "manche Leute", grund: "Vage Verallgemeinerung. Wer genau?" },
  { text: "es ist erwiesen", grund: 'Klingt absolut. Besser: „Evidenz stützt …" oder konkrete Quelle nennen.' },
  { text: "irgendwie", grund: "Vage Füllformulierung." },
  { text: "eigentlich", grund: "Häufig überflüssiges Füllwort." },
  { text: "ganz wichtig", grund: "Imprezise Bewertung." },
  { text: "wie oben erläutert", grund: "Deutet oft auf schlechte Textstruktur hin." },
];

const MAX_SATZLAENGE = 35;

export function pruefeStil(dokument: Dokument): Befund[] {
  const naechsteId = erstelleIdGenerator("st");
  const befunde: Befund[] = [];

  const lit = dokument.abschnitte.literaturverzeichnis;
  const grenze = lit ? lit.start : dokument.voller_text.length;
  const text = dokument.voller_text.slice(0, grenze);

  for (const phrase of VAGE_PHRASEN) {
    const re = new RegExp(phrase.text, "gi");
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      befunde.push({
        id: naechsteId(),
        kategorie: "stil",
        status: "warnung",
        titel: `Vage Formulierung: „${m[0]}"`,
        erklaerung: phrase.grund,
        start: m.index,
        ende: m.index + m[0].length,
        abschnitt: null,
      });
    }
  }

  const satzGrenze = /[.!?](?=\s|$)/g;
  let letzterStart = 0;
  let m: RegExpExecArray | null;
  while ((m = satzGrenze.exec(text)) !== null) {
    const satz = text.slice(letzterStart, m.index).trim();
    const woerter = satz.split(/\s+/).filter(Boolean).length;
    if (woerter > MAX_SATZLAENGE) {
      befunde.push({
        id: naechsteId(),
        kategorie: "stil",
        status: "warnung",
        titel: `Sehr langer Satz (${woerter} Wörter)`,
        erklaerung: 'Keep it simple: ein Gedanke pro Satz. Bei mehr als 35 Wörtern lohnt sich oft eine Teilung.',
        start: letzterStart,
        ende: m.index + 1,
        abschnitt: null,
      });
    }
    letzterStart = m.index + 1;
  }

  return befunde;
}
