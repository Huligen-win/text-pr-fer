import type { Dokument } from "./types";
import { zaehleWoerter } from "./types";
import { erkenneAbschnitte, findeTitelUndAutor } from "./abschnitte";
import { extractTextItems } from "unpdf";

export async function ladePdf(dateiname: string, buffer: ArrayBuffer): Promise<Dokument> {
  const { items } = await extractTextItems(new Uint8Array(buffer));

  const seitenTexte: string[] = [];
  for (const seitenItems of items) {
    const zeilen: string[] = [];
    let aktuell: string[] = [];
    let letzteY: number | null = null;

    for (const item of seitenItems) {
      const y = item.y ?? 0;
      if (letzteY !== null && Math.abs(y - letzteY) > 2) {
        if (aktuell.length) zeilen.push(aktuell.join(""));
        aktuell = [];
      }
      aktuell.push(item.str);
      if (item.hasEOL) {
        zeilen.push(aktuell.join(""));
        aktuell = [];
        letzteY = null;
      } else {
        letzteY = y;
      }
    }
    if (aktuell.length) zeilen.push(aktuell.join(""));
    seitenTexte.push(zeilen.join("\n"));
  }

  const voller_text = seitenTexte
    .join("\n\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n");

  const abschnitte = erkenneAbschnitte(voller_text);
  const { titel, autor } = findeTitelUndAutor(voller_text);

  return {
    dateiname,
    format: "pdf",
    titel,
    autor,
    voller_text,
    abschnitte,
    gesamt_woerter: zaehleWoerter(voller_text),
    formatierung: null,
  };
}
