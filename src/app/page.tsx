"use client";

import { useState } from "react";
import type { Bericht as BerichtTyp } from "@/lib/types";
import { UploadForm } from "@/components/UploadForm";
import { Bericht } from "@/components/Bericht";

export default function StartSeite() {
  const [bericht, setBericht] = useState<BerichtTyp | null>(null);

  return (
    <div className="min-h-full bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-5">
          <h1 className="text-2xl font-bold text-zinc-900">
            wiss-check
          </h1>
          <p className="text-sm text-zinc-600">
            Kontrollprogramm für wissenschaftliche Texte · APA-Zitation, Struktur, Formatierung
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {!bericht ? (
          <div className="mx-auto max-w-2xl">
            <div className="mb-6 rounded-lg bg-white border border-zinc-200 p-6">
              <h2 className="mb-2 text-lg font-semibold text-zinc-900">
                Text hochladen
              </h2>
              <p className="mb-5 text-sm text-zinc-600">
                Lade dein Essay als Word- oder PDF-Datei hoch. Das Programm prüft Wortzahl pro
                Abschnitt, APA-Zitierweise, Konsistenz mit dem Literaturverzeichnis und (bei DOCX) die
                Formatierung. Markierungen im Text zeigen dir genau, wo etwas verbessert werden sollte.
              </p>
              <UploadForm onErgebnis={setBericht} />
            </div>
            <div className="text-xs text-zinc-500 space-y-1">
              <p>· Es wird nichts gespeichert. Die Datei verlässt den Server nach der Prüfung.</p>
              <p>· Hauptprüfungen: Struktur, Zitation, Formatierung, Stil.</p>
              <p>· Voraussetzungen aus den Skripten zum wissenschaftlichen Arbeiten.</p>
            </div>
          </div>
        ) : (
          <Bericht bericht={bericht} onZuruecksetzen={() => setBericht(null)} />
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-4 text-xs text-zinc-500">
          wiss-check · Stateless · Keine Speicherung
        </div>
      </footer>
    </div>
  );
}
