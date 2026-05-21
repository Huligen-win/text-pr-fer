export type BefundStatus = "ok" | "warnung" | "fehler" | "info";
export type Kategorie = "struktur" | "zitation" | "formatierung" | "stil";

export interface Befund {
  id: string;
  kategorie: Kategorie;
  status: BefundStatus;
  titel: string;
  erklaerung: string;
  start: number | null;
  ende: number | null;
  abschnitt: AbschnittName | null;
}

export type AbschnittName =
  | "einleitung"
  | "hauptteil"
  | "schluss"
  | "literaturverzeichnis"
  | "ai_erklaerung"
  | "kopf";

export interface AbschnittBereich {
  start: number;
  ende: number;
  woerter: number;
}

export interface LitEintrag {
  start: number;
  ende: number;
  text: string;
  nachname: string;
  jahr: string;
}

export interface Dokument {
  dateiname: string;
  format: "docx" | "pdf";
  titel: string | null;
  autor: string | null;
  voller_text: string;
  abschnitte: Partial<{
    einleitung: AbschnittBereich;
    hauptteil: AbschnittBereich;
    schluss: AbschnittBereich;
    literaturverzeichnis: AbschnittBereich & { eintraege: LitEintrag[] };
    ai_erklaerung: AbschnittBereich;
  }>;
  gesamt_woerter: number;
  formatierung: Formatierung | null;
}

export interface Formatierung {
  schriftart: string;
  schriftgroesse: number;
  zeilenabstand: number;
  rand_links_cm: number;
  rand_rechts_cm: number;
  rand_oben_cm: number;
  rand_unten_cm: number;
  ausrichtung: "block" | "links" | "rechts" | "zentriert" | "unbekannt";
}

export interface KategorieScore {
  kategorie: Kategorie;
  ok: number;
  warnung: number;
  fehler: number;
  info: number;
}

export interface Bericht {
  dokument: Dokument;
  befunde: Befund[];
  score: KategorieScore[];
  optionen: {
    min_woerter: number;
    max_woerter: number;
    stil_an: boolean;
  };
}

export function zaehleWoerter(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/u).length;
}
