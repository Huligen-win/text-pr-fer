"use client";

import { useState } from "react";
import type { Bericht as BerichtTyp } from "@/lib/types";
import { ScoreKacheln } from "./ScoreKacheln";
import { WortzahlBalken } from "./WortzahlBalken";
import { BefundListe } from "./BefundListe";
import { TextMitMarkierungen } from "./TextMitMarkierungen";

interface Props {
  bericht: BerichtTyp;
  onZuruecksetzen: () => void;
}

type Filter = "alle" | "fehler" | "warnung";

export function Bericht({ bericht, onZuruecksetzen }: Props) {
  const [filter, setFilter] = useState<Filter>("alle");

  const gesamtFehler = bericht.score.reduce((s, k) => s + k.fehler, 0);
  const gesamtWarnungen = bericht.score.reduce((s, k) => s + k.warnung, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">
            Bericht für {bericht.dokument.dateiname}
          </h2>
          <p className="text-sm text-zinc-600">
            {gesamtFehler === 0 && gesamtWarnungen === 0
              ? "Keine Beanstandungen gefunden."
              : `${gesamtFehler} Fehler, ${gesamtWarnungen} Warnungen`}
          </p>
        </div>
        <button
          type="button"
          onClick={onZuruecksetzen}
          className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50"
        >
          Andere Datei prüfen
        </button>
      </div>

      <ScoreKacheln scores={bericht.score} />

      <WortzahlBalken
        dokument={bericht.dokument}
        min_woerter={bericht.optionen.min_woerter}
        max_woerter={bericht.optionen.max_woerter}
      />

      <div className="flex flex-wrap gap-2 border-y border-zinc-200 py-3">
        <span className="text-sm font-medium text-zinc-700">Filter:</span>
        {(["alle", "fehler", "warnung"] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              filter === f
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            {f === "alle" ? "Alle" : f === "fehler" ? "Nur Fehler" : "Fehler + Warnungen"}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <aside className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
          <BefundListe befunde={bericht.befunde} filter={filter} />
        </aside>
        <section>
          <TextMitMarkierungen
            dokument={bericht.dokument}
            befunde={bericht.befunde}
            filter={filter}
          />
        </section>
      </div>
    </div>
  );
}
