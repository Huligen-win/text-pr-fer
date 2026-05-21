import { NextResponse } from "next/server";
import type { Bericht, Befund, Dokument, KategorieScore, Kategorie } from "@/lib/types";
import { ladePdf } from "@/lib/loader-pdf";
import { ladeDocx } from "@/lib/loader-docx";
import { pruefeZitation } from "@/lib/pruefer-zitation";
import { pruefeStruktur } from "@/lib/pruefer-struktur";
import { pruefeFormatierung } from "@/lib/pruefer-formatierung";
import { pruefeStil } from "@/lib/pruefer-stil";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch (e) {
    return NextResponse.json(
      { fehler: "Konnte Formulardaten nicht lesen.", detail: String(e) },
      { status: 400 },
    );
  }

  const datei = formData.get("datei");
  if (!(datei instanceof File)) {
    return NextResponse.json({ fehler: "Keine Datei übermittelt." }, { status: 400 });
  }

  const min_woerter = Number(formData.get("min_woerter") ?? 750);
  const max_woerter = Number(formData.get("max_woerter") ?? 1000);
  const stil_an = formData.get("stil_an") !== "false";

  const name = datei.name;
  const buffer = await datei.arrayBuffer();

  let dokument: Dokument;
  try {
    if (name.toLowerCase().endsWith(".pdf")) {
      dokument = await ladePdf(name, buffer);
    } else if (name.toLowerCase().endsWith(".docx")) {
      dokument = await ladeDocx(name, buffer);
    } else {
      return NextResponse.json(
        { fehler: "Nur .docx- und .pdf-Dateien werden unterstützt." },
        { status: 400 },
      );
    }
  } catch (e) {
    return NextResponse.json(
      { fehler: "Fehler beim Einlesen der Datei.", detail: String(e) },
      { status: 500 },
    );
  }

  const befunde: Befund[] = [
    ...pruefeStruktur(dokument, { min_woerter, max_woerter }),
    ...pruefeZitation(dokument),
    ...pruefeFormatierung(dokument),
    ...(stil_an ? pruefeStil(dokument) : []),
  ];

  const score = berechneScore(befunde);

  const bericht: Bericht = {
    dokument,
    befunde,
    score,
    optionen: { min_woerter, max_woerter, stil_an },
  };

  return NextResponse.json(bericht);
}

function berechneScore(befunde: Befund[]): KategorieScore[] {
  const kategorien: Kategorie[] = ["struktur", "zitation", "formatierung", "stil"];
  return kategorien.map((kategorie) => {
    const dieser = befunde.filter((b) => b.kategorie === kategorie);
    return {
      kategorie,
      ok: dieser.filter((b) => b.status === "ok").length,
      warnung: dieser.filter((b) => b.status === "warnung").length,
      fehler: dieser.filter((b) => b.status === "fehler").length,
      info: dieser.filter((b) => b.status === "info").length,
    };
  });
}
