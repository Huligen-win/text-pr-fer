import type { Befund, Dokument } from "./types";
import { erstelleIdGenerator } from "./id-gen";

interface Optionen {
  min_woerter: number;
  max_woerter: number;
}

const EINLEITUNG_MIN = 150;
const EINLEITUNG_MAX = 250;
const HAUPTTEIL_SOLL = 500;
const HAUPTTEIL_TOLERANZ = 0.2;
const SCHLUSS_SOLL = 100;
const SCHLUSS_TOLERANZ = 0.5;

export function pruefeStruktur(dokument: Dokument, optionen: Optionen): Befund[] {
  const naechsteId = erstelleIdGenerator("s");
  const befunde: Befund[] = [];
  const a = dokument.abschnitte;

  if (!a.einleitung) {
    befunde.push({
      id: naechsteId(),
      kategorie: "struktur",
      status: "fehler",
      titel: 'Abschnitt „Einleitung" fehlt',
      erklaerung:
        "Ein wissenschaftliches Essay benötigt eine erkennbare Einleitung (mit dieser oder einer ähnlichen Überschrift). Sie soll die Fragestellung formulieren, motivieren und das Hauptergebnis skizzieren.",
      start: null,
      ende: null,
      abschnitt: null,
    });
  } else {
    if (a.einleitung.woerter < EINLEITUNG_MIN || a.einleitung.woerter > EINLEITUNG_MAX) {
      befunde.push({
        id: naechsteId(),
        kategorie: "struktur",
        status: "warnung",
        titel: `Einleitung außerhalb 150–250 Wörter (${a.einleitung.woerter})`,
        erklaerung:
          "Die Einleitung sollte zwischen 150 und 250 Wörter umfassen. Sie ist zu kurz, wenn sie die Fragestellung nicht ausreichend kontextualisiert, oder zu lang, wenn sie bereits Argumente aus dem Hauptteil vorwegnimmt.",
        start: a.einleitung.start,
        ende: a.einleitung.ende,
        abschnitt: "einleitung",
      });
    }
  }

  if (!a.hauptteil) {
    befunde.push({
      id: naechsteId(),
      kategorie: "struktur",
      status: "fehler",
      titel: 'Abschnitt „Hauptteil" fehlt',
      erklaerung:
        "Der Hauptteil ist das Herzstück des Essays. Er muss als eigenständiger Abschnitt erkennbar sein.",
      start: null,
      ende: null,
      abschnitt: null,
    });
  } else {
    const unten = HAUPTTEIL_SOLL * (1 - HAUPTTEIL_TOLERANZ);
    const oben = HAUPTTEIL_SOLL * (1 + HAUPTTEIL_TOLERANZ);
    if (a.hauptteil.woerter < unten || a.hauptteil.woerter > oben) {
      befunde.push({
        id: naechsteId(),
        kategorie: "struktur",
        status: "warnung",
        titel: `Hauptteil außerhalb des Zielbereichs (${a.hauptteil.woerter} statt ca. ${HAUPTTEIL_SOLL})`,
        erklaerung: `Der Hauptteil sollte ca. ${HAUPTTEIL_SOLL} Wörter umfassen (±20 %, also ${Math.round(unten)}–${Math.round(oben)}).`,
        start: a.hauptteil.start,
        ende: a.hauptteil.ende,
        abschnitt: "hauptteil",
      });
    }
  }

  if (!a.schluss) {
    befunde.push({
      id: naechsteId(),
      kategorie: "struktur",
      status: "fehler",
      titel: "Schlussteil fehlt",
      erklaerung:
        'Es konnte kein Abschnitt „Schlussteil", „Fazit", „Ausblick", „Zusammenfassung" oder „Diskussion" gefunden werden. Das Essay muss seine Ergebnisse zusammenfassen.',
      start: null,
      ende: null,
      abschnitt: null,
    });
  } else {
    const unten = SCHLUSS_SOLL * (1 - SCHLUSS_TOLERANZ);
    const oben = SCHLUSS_SOLL * (1 + SCHLUSS_TOLERANZ);
    if (a.schluss.woerter < unten || a.schluss.woerter > oben) {
      befunde.push({
        id: naechsteId(),
        kategorie: "struktur",
        status: "warnung",
        titel: `Schlussteil außerhalb des Zielbereichs (${a.schluss.woerter} statt ca. ${SCHLUSS_SOLL})`,
        erklaerung: `Der Schlussteil sollte ca. ${SCHLUSS_SOLL} Wörter umfassen — kurz, ohne neue Argumente.`,
        start: a.schluss.start,
        ende: a.schluss.ende,
        abschnitt: "schluss",
      });
    }
  }

  if (!a.literaturverzeichnis) {
    befunde.push({
      id: naechsteId(),
      kategorie: "struktur",
      status: "fehler",
      titel: "Literaturverzeichnis fehlt",
      erklaerung: "Ein Literaturverzeichnis ist Pflicht für wissenschaftliche Texte mit Quellenverwendung.",
      start: null,
      ende: null,
      abschnitt: null,
    });
  }

  if (dokument.gesamt_woerter < optionen.min_woerter) {
    befunde.push({
      id: naechsteId(),
      kategorie: "struktur",
      status: "fehler",
      titel: `Gesamtwortzahl zu niedrig (${dokument.gesamt_woerter} < ${optionen.min_woerter})`,
      erklaerung: `Der Text hat insgesamt ${dokument.gesamt_woerter} Wörter, das Minimum sind ${optionen.min_woerter}.`,
      start: null,
      ende: null,
      abschnitt: null,
    });
  } else if (dokument.gesamt_woerter > optionen.max_woerter) {
    befunde.push({
      id: naechsteId(),
      kategorie: "struktur",
      status: "fehler",
      titel: `Gesamtwortzahl zu hoch (${dokument.gesamt_woerter} > ${optionen.max_woerter})`,
      erklaerung: `Der Text hat insgesamt ${dokument.gesamt_woerter} Wörter, das Maximum sind ${optionen.max_woerter}.`,
      start: null,
      ende: null,
      abschnitt: null,
    });
  }

  if (!dokument.titel) {
    befunde.push({
      id: naechsteId(),
      kategorie: "struktur",
      status: "warnung",
      titel: "Titel/Forschungsfrage nicht erkannt",
      erklaerung: "Am Anfang des Dokuments sollte eine klare Forschungsfrage als Überschrift stehen.",
      start: null,
      ende: null,
      abschnitt: "kopf",
    });
  }

  if (!dokument.autor) {
    befunde.push({
      id: naechsteId(),
      kategorie: "struktur",
      status: "warnung",
      titel: "Autorenname nicht erkannt",
      erklaerung: "Der Name der Verfasserin oder des Verfassers sollte unter dem Titel stehen.",
      start: null,
      ende: null,
      abschnitt: "kopf",
    });
  }

  return befunde;
}
