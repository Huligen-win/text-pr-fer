import type { Befund, Dokument } from "./types";
import { erstelleIdGenerator } from "./id-gen";

const ERLAUBTE_SCHRIFTEN_12 = ["Times New Roman", "Liberation Serif", "Calibri"];
const ERLAUBTE_SCHRIFTEN_11 = ["Arial", "Liberation Sans"];

const TOLERANZ_CM = 0.1;

export function pruefeFormatierung(dokument: Dokument): Befund[] {
  const naechsteId = erstelleIdGenerator("f");
  const befunde: Befund[] = [];

  if (dokument.format === "pdf") {
    befunde.push({
      id: naechsteId(),
      kategorie: "formatierung",
      status: "info",
      titel: "Formatierung in PDF nicht zuverlässig prüfbar",
      erklaerung:
        "Schriftart, -größe, Zeilenabstand und Seitenränder können nur in DOCX-Dateien geprüft werden. Lade dein Dokument bitte als .docx hoch, falls du diese Prüfung brauchst.",
      start: null,
      ende: null,
      abschnitt: null,
    });
    return befunde;
  }

  const f = dokument.formatierung;
  if (!f) {
    befunde.push({
      id: naechsteId(),
      kategorie: "formatierung",
      status: "warnung",
      titel: "Formatierung konnte nicht ausgelesen werden",
      erklaerung: "Die Word-Datei enthält keine erkennbaren Standard-Formatierungseinstellungen.",
      start: null,
      ende: null,
      abschnitt: null,
    });
    return befunde;
  }

  const erlaubteSchriften = [...ERLAUBTE_SCHRIFTEN_11, ...ERLAUBTE_SCHRIFTEN_12];
  if (!erlaubteSchriften.includes(f.schriftart)) {
    befunde.push({
      id: naechsteId(),
      kategorie: "formatierung",
      status: "fehler",
      titel: `Unzulässige Schriftart: ${f.schriftart}`,
      erklaerung: `Erlaubte Schriften: ${erlaubteSchriften.join(", ")}.`,
      start: null,
      ende: null,
      abschnitt: null,
    });
  } else {
    const erwarteteGroesse = ERLAUBTE_SCHRIFTEN_11.includes(f.schriftart) ? 11 : 12;
    if (Math.abs(f.schriftgroesse - erwarteteGroesse) > 0.1) {
      befunde.push({
        id: naechsteId(),
        kategorie: "formatierung",
        status: "fehler",
        titel: `Schriftgröße ${f.schriftgroesse} pt (erwartet ${erwarteteGroesse} pt)`,
        erklaerung: `Für die Schriftart ${f.schriftart} ist ${erwarteteGroesse} pt im Haupttext vorgeschrieben.`,
        start: null,
        ende: null,
        abschnitt: null,
      });
    }
  }

  if (Math.abs(f.zeilenabstand - 1.5) > 0.05 && f.zeilenabstand > 0) {
    befunde.push({
      id: naechsteId(),
      kategorie: "formatierung",
      status: "fehler",
      titel: `Zeilenabstand ${f.zeilenabstand} (erwartet 1,5)`,
      erklaerung: "Im Haupttext ist ein Zeilenabstand von 1,5 vorgeschrieben.",
      start: null,
      ende: null,
      abschnitt: null,
    });
  }

  pruefeRand(f.rand_links_cm, 2.5, "links", befunde, naechsteId);
  pruefeRand(f.rand_rechts_cm, 2.5, "rechts", befunde, naechsteId);
  pruefeRand(f.rand_oben_cm, 2.5, "oben", befunde, naechsteId);
  pruefeRand(f.rand_unten_cm, 2.0, "unten", befunde, naechsteId);

  if (f.ausrichtung !== "block" && f.ausrichtung !== "unbekannt") {
    befunde.push({
      id: naechsteId(),
      kategorie: "formatierung",
      status: "warnung",
      titel: `Ausrichtung: ${f.ausrichtung} (erwartet Blocksatz)`,
      erklaerung: "Der Haupttext sollte im Blocksatz formatiert sein.",
      start: null,
      ende: null,
      abschnitt: null,
    });
  }

  return befunde;
}

function pruefeRand(
  ist: number,
  soll: number,
  position: string,
  befunde: Befund[],
  naechsteId: () => string,
): void {
  if (ist === 0) return;
  if (Math.abs(ist - soll) > TOLERANZ_CM) {
    befunde.push({
      id: naechsteId(),
      kategorie: "formatierung",
      status: "fehler",
      titel: `Seitenrand ${position}: ${ist.toFixed(2)} cm (erwartet ${soll} cm)`,
      erklaerung: `Der Seitenrand ${position} sollte ${soll} cm betragen.`,
      start: null,
      ende: null,
      abschnitt: null,
    });
  }
}
