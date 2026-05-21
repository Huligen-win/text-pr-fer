import type { Dokument } from "@/lib/types";

interface Props {
  dokument: Dokument;
  min_woerter: number;
  max_woerter: number;
}

interface ZeileProps {
  label: string;
  ist: number;
  soll_min: number;
  soll_max: number;
  max_skala: number;
}

function Zeile({ label, ist, soll_min, soll_max, max_skala }: ZeileProps) {
  const ok = ist >= soll_min && ist <= soll_max;
  const breite = Math.min(100, (ist / max_skala) * 100);
  const sollStart = (soll_min / max_skala) * 100;
  const sollBreite = ((soll_max - soll_min) / max_skala) * 100;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="font-medium text-zinc-700">{label}</span>
        <span className={ok ? "text-emerald-700" : "text-amber-700"}>
          {ist} Wörter (Ziel {soll_min}–{soll_max})
        </span>
      </div>
      <div className="relative h-3 w-full overflow-hidden rounded bg-zinc-200">
        <div
          className="absolute inset-y-0 bg-emerald-100"
          style={{ left: `${sollStart}%`, width: `${sollBreite}%` }}
        />
        <div
          className={`absolute inset-y-0 ${ok ? "bg-emerald-500" : "bg-amber-500"}`}
          style={{ width: `${breite}%` }}
        />
      </div>
    </div>
  );
}

export function WortzahlBalken({ dokument, min_woerter, max_woerter }: Props) {
  const max_skala = Math.max(max_woerter, dokument.gesamt_woerter, 1000);
  const a = dokument.abschnitte;
  return (
    <div className="space-y-3 rounded-lg border border-zinc-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-zinc-900">Wortzahl je Abschnitt</h3>
      <Zeile
        label="Gesamt"
        ist={dokument.gesamt_woerter}
        soll_min={min_woerter}
        soll_max={max_woerter}
        max_skala={max_skala}
      />
      {a.einleitung && (
        <Zeile
          label="Einleitung"
          ist={a.einleitung.woerter}
          soll_min={150}
          soll_max={250}
          max_skala={max_skala}
        />
      )}
      {a.hauptteil && (
        <Zeile
          label="Hauptteil"
          ist={a.hauptteil.woerter}
          soll_min={400}
          soll_max={600}
          max_skala={max_skala}
        />
      )}
      {a.schluss && (
        <Zeile
          label="Schlussteil"
          ist={a.schluss.woerter}
          soll_min={50}
          soll_max={150}
          max_skala={max_skala}
        />
      )}
    </div>
  );
}
