"use client";

import type { Befund } from "@/lib/types";

const KATEGORIE_NAMEN: Record<string, string> = {
  struktur: "Struktur",
  zitation: "Zitation",
  formatierung: "Formatierung",
  stil: "Stil",
};

const STATUS_SYMBOLE: Record<string, string> = {
  fehler: "✗",
  warnung: "!",
  info: "ℹ",
  ok: "✓",
};

interface Props {
  befunde: Befund[];
  filter: "alle" | "fehler" | "warnung";
}

export function BefundListe({ befunde, filter }: Props) {
  const gefiltert = befunde.filter((b) => {
    if (filter === "alle") return true;
    if (filter === "fehler") return b.status === "fehler";
    if (filter === "warnung") return b.status === "warnung" || b.status === "fehler";
    return true;
  });

  if (gefiltert.length === 0) {
    return (
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
        Keine Befunde für diesen Filter. Sieht gut aus!
      </div>
    );
  }

  const proKategorie = gefiltert.reduce<Record<string, Befund[]>>((acc, b) => {
    if (!acc[b.kategorie]) acc[b.kategorie] = [];
    acc[b.kategorie].push(b);
    return acc;
  }, {});

  function springeZu(id: string) {
    const el = document.getElementById(`mark-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-4", "ring-blue-400");
      window.setTimeout(() => el.classList.remove("ring-4", "ring-blue-400"), 1500);
    }
  }

  return (
    <div className="space-y-4">
      {Object.entries(proKategorie).map(([kategorie, items]) => (
        <div key={kategorie}>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-700">
            {KATEGORIE_NAMEN[kategorie]} ({items.length})
          </h3>
          <ul className="space-y-2">
            {items.map((b) => {
              const farbe =
                b.status === "fehler"
                  ? "border-red-300 bg-red-50 hover:bg-red-100"
                  : b.status === "warnung"
                    ? "border-amber-300 bg-amber-50 hover:bg-amber-100"
                    : "border-blue-300 bg-blue-50 hover:bg-blue-100";
              const symbolFarbe =
                b.status === "fehler"
                  ? "text-red-700"
                  : b.status === "warnung"
                    ? "text-amber-700"
                    : "text-blue-700";
              const hatFundstelle = b.start !== null;
              return (
                <li
                  key={b.id}
                  className={`rounded-md border p-2 text-sm transition ${farbe} ${hatFundstelle ? "cursor-pointer" : ""}`}
                  onClick={() => hatFundstelle && springeZu(b.id)}
                  title={hatFundstelle ? "Klicken zum Springen" : ""}
                >
                  <div className="flex items-start gap-2">
                    <span className={`font-bold ${symbolFarbe}`}>
                      {STATUS_SYMBOLE[b.status]}
                    </span>
                    <div className="flex-1">
                      <div className="font-medium text-zinc-900">{b.titel}</div>
                      <div className="mt-0.5 text-xs text-zinc-700">{b.erklaerung}</div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
