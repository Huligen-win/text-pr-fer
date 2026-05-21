import type { Dokument, Formatierung } from "./types";
import { zaehleWoerter } from "./types";
import { erkenneAbschnitte, findeTitelUndAutor } from "./abschnitte";
import mammoth from "mammoth";
import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";

const TWIPS_PRO_CM = 567;
const TWIPS_PRO_PT_HALF = 2;

export async function ladeDocx(dateiname: string, buffer: ArrayBuffer): Promise<Dokument> {
  const ergebnis = await mammoth.extractRawText({ buffer: Buffer.from(buffer) });
  const voller_text = normalisiere(ergebnis.value);

  const formatierung = await leseFormatierung(buffer);
  const abschnitte = erkenneAbschnitte(voller_text);
  const { titel, autor } = findeTitelUndAutor(voller_text);

  return {
    dateiname,
    format: "docx",
    titel,
    autor,
    voller_text,
    abschnitte,
    gesamt_woerter: zaehleWoerter(voller_text),
    formatierung,
  };
}

function normalisiere(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/ /g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
}

async function leseFormatierung(buffer: ArrayBuffer): Promise<Formatierung | null> {
  try {
    const zip = await JSZip.loadAsync(buffer);
    const docFile = zip.file("word/document.xml");
    const stylesFile = zip.file("word/styles.xml");
    if (!docFile || !stylesFile) return null;

    const docXml = await docFile.async("string");
    const stylesXml = await stylesFile.async("string");

    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: "@_",
      preserveOrder: false,
      removeNSPrefix: false,
      parseAttributeValue: false,
      isArray: () => false,
    });

    const docParsed = parser.parse(docXml);
    const stylesParsed = parser.parse(stylesXml);

    const standardRPr = sucheStandardRPr(stylesParsed);
    const standardPPr = sucheStandardPPr(stylesParsed);
    const ersterAbsatz = sucheErstenAbsatz(docParsed);
    const pgMar = suchePgMar(docParsed);

    const fontTag = hole(hole(hole(ersterAbsatz, "w:r"), "w:rPr"), "w:rFonts")
      ?? hole(standardRPr, "w:rFonts");
    const schriftart =
      (holeAttr(fontTag, "@_w:ascii") as string | undefined) ??
      (holeAttr(fontTag, "@_w:hAnsi") as string | undefined) ??
      (holeAttr(fontTag, "@_w:cs") as string | undefined) ??
      "unbekannt";

    const szTag = hole(hole(hole(ersterAbsatz, "w:r"), "w:rPr"), "w:sz")
      ?? hole(standardRPr, "w:sz");
    const sz = holeAttr(szTag, "@_w:val") as string | undefined;
    const schriftgroesse = sz ? Number(sz) / TWIPS_PRO_PT_HALF : 0;

    const spacingTag = hole(hole(ersterAbsatz, "w:pPr"), "w:spacing")
      ?? hole(standardPPr, "w:spacing");
    const lineRaw = holeAttr(spacingTag, "@_w:line") as string | undefined;
    const lineRule = holeAttr(spacingTag, "@_w:lineRule") as string | undefined;
    let zeilenabstand = 1;
    if (lineRaw) {
      const num = Number(lineRaw);
      if (lineRule === "exact" || lineRule === "atLeast") {
        zeilenabstand = num / 240;
      } else {
        zeilenabstand = num / 240;
      }
    }

    const ausrichtungTag = hole(hole(ersterAbsatz, "w:pPr"), "w:jc")
      ?? hole(standardPPr, "w:jc");
    const ausrichtungWort = (holeAttr(ausrichtungTag, "@_w:val") ?? "left") as string;
    const ausrichtung: Formatierung["ausrichtung"] =
      ausrichtungWort === "both" || ausrichtungWort === "distribute"
        ? "block"
        : ausrichtungWort === "right"
          ? "rechts"
          : ausrichtungWort === "center"
            ? "zentriert"
            : ausrichtungWort === "left" || ausrichtungWort === "start"
              ? "links"
              : "unbekannt";

    return {
      schriftart,
      schriftgroesse,
      zeilenabstand: Math.round(zeilenabstand * 100) / 100,
      rand_links_cm: pgMar?.left ?? 0,
      rand_rechts_cm: pgMar?.right ?? 0,
      rand_oben_cm: pgMar?.top ?? 0,
      rand_unten_cm: pgMar?.bottom ?? 0,
      ausrichtung,
    };
  } catch {
    return null;
  }
}

type XmlBaum = Record<string, unknown>;

function hole(obj: XmlBaum | null | undefined, schluessel: string): XmlBaum | null {
  if (!obj) return null;
  const wert = obj[schluessel];
  if (wert === null || wert === undefined) return null;
  if (Array.isArray(wert)) return (wert[0] as XmlBaum) ?? null;
  return wert as XmlBaum;
}

function holeAttr(obj: XmlBaum | null | undefined, schluessel: string): unknown {
  if (!obj) return undefined;
  return obj[schluessel];
}

function sucheStandardRPr(stylesParsed: XmlBaum): XmlBaum | null {
  return hole(hole(hole(stylesParsed, "w:styles"), "w:docDefaults"), "w:rPrDefault")
    ? hole(hole(hole(hole(stylesParsed, "w:styles"), "w:docDefaults"), "w:rPrDefault"), "w:rPr")
    : null;
}

function sucheStandardPPr(stylesParsed: XmlBaum): XmlBaum | null {
  return hole(hole(hole(stylesParsed, "w:styles"), "w:docDefaults"), "w:pPrDefault")
    ? hole(hole(hole(hole(stylesParsed, "w:styles"), "w:docDefaults"), "w:pPrDefault"), "w:pPr")
    : null;
}

function sucheErstenAbsatz(docParsed: XmlBaum): XmlBaum | null {
  return hole(hole(docParsed, "w:document"), "w:body") && hole(hole(hole(docParsed, "w:document"), "w:body"), "w:p");
}

function suchePgMar(
  docParsed: XmlBaum,
): { left: number; right: number; top: number; bottom: number } | null {
  const sectPr = hole(hole(hole(docParsed, "w:document"), "w:body"), "w:sectPr");
  const pgMar = hole(sectPr, "w:pgMar");
  if (!pgMar) return null;
  return {
    left: Number(holeAttr(pgMar, "@_w:left") ?? 0) / TWIPS_PRO_CM,
    right: Number(holeAttr(pgMar, "@_w:right") ?? 0) / TWIPS_PRO_CM,
    top: Number(holeAttr(pgMar, "@_w:top") ?? 0) / TWIPS_PRO_CM,
    bottom: Number(holeAttr(pgMar, "@_w:bottom") ?? 0) / TWIPS_PRO_CM,
  };
}
