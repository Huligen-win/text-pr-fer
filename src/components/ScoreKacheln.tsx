import type { KategorieScore } from "@/lib/types";

const KATEGORIE_NAMEN: Record<string, string> = {
  struktur: "Struktur",
  zitation: "Zitation",
  formatierung: "Formatierung",
  stil: "Stil",
};

interface Props {
  scores: KategorieScore[];
}

export function ScoreKacheln({ scores }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {scores.map((s) => {
        const ampel =
          s.fehler > 0 ? "rot" : s.warnung > 0 ? "gelb" : "gruen";
        const farben =
          ampel === "rot"
            ? "border-red-300 bg-red-50 text-red-900"
            : ampel === "gelb"
              ? "border-amber-300 bg-amber-50 text-amber-900"
              : "border-emerald-300 bg-emerald-50 text-emerald-900";
        const symbol = ampel === "rot" ? "✗" : ampel === "gelb" ? "!" : "✓";
        return (
          <div
            key={s.kategorie}
            className={`rounded-lg border p-4 ${farben}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide">
                {KATEGORIE_NAMEN[s.kategorie]}
              </h3>
              <span className="text-2xl font-bold leading-none">{symbol}</span>
            </div>
            <div className="mt-2 text-xs space-y-0.5">
              {s.fehler > 0 && <div>{s.fehler} Fehler</div>}
              {s.warnung > 0 && <div>{s.warnung} Warnungen</div>}
              {s.info > 0 && <div>{s.info} Hinweise</div>}
              {s.fehler === 0 && s.warnung === 0 && s.info === 0 && (
                <div>Keine Befunde</div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
