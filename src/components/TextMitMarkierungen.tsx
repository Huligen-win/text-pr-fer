"use client";

import { Fragment } from "react";
import type { Befund, Dokument } from "@/lib/types";

interface Props {
  dokument: Dokument;
  befunde: Befund[];
  filter: "alle" | "fehler" | "warnung";
}

interface Segment {
  von: number;
  bis: number;
  befund: Befund | null;
}

export function TextMitMarkierungen({ dokument, befunde, filter }: Props) {
  const sichtbar = befunde.filter((b) => {
    if (b.start === null || b.ende === null) return false;
    if (filter === "alle") return true;
    if (filter === "fehler") return b.status === "fehler";
    if (filter === "warnung") return b.status === "warnung" || b.status === "fehler";
    return true;
  });

  const segmente = baueSegmente(dokument.voller_text, sichtbar);

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-6">
      <h3 className="mb-3 text-sm font-semibold text-zinc-900">
        Originaltext mit Markierungen
      </h3>
      <pre className="whitespace-pre-wrap break-words font-serif text-[15px] leading-relaxed text-zinc-800">
        {segmente.map((seg, i) => {
          const teil = dokument.voller_text.slice(seg.von, seg.bis);
          if (!seg.befund) return <Fragment key={i}>{teil}</Fragment>;
          const klasse =
            seg.befund.status === "fehler"
              ? "bg-red-200 border-b-2 border-red-600"
              : seg.befund.status === "warnung"
                ? "bg-amber-200 border-b-2 border-dotted border-amber-600"
                : "bg-blue-100";
          return (
            <mark
              key={i}
              id={`mark-${seg.befund.id}`}
              className={`${klasse} rounded-sm px-0.5 cursor-help transition`}
              title={`${seg.befund.titel}\n${seg.befund.erklaerung}`}
            >
              {teil}
            </mark>
          );
        })}
      </pre>
    </div>
  );
}

function baueSegmente(text: string, befunde: Befund[]): Segment[] {
  if (befunde.length === 0) {
    return [{ von: 0, bis: text.length, befund: null }];
  }

  type Punkt = { pos: number };
  const punkte = new Set<number>();
  punkte.add(0);
  punkte.add(text.length);
  for (const b of befunde) {
    if (b.start !== null) punkte.add(b.start);
    if (b.ende !== null) punkte.add(b.ende);
  }

  const sortierte = Array.from(punkte).sort((a, b) => a - b);
  const rangordnung: Record<string, number> = { fehler: 3, warnung: 2, info: 1, ok: 0 };

  const segmente: Segment[] = [];
  for (let i = 0; i < sortierte.length - 1; i++) {
    const von = sortierte[i];
    const bis = sortierte[i + 1];
    if (von === bis) continue;

    let beste: Befund | null = null;
    for (const b of befunde) {
      if (b.start === null || b.ende === null) continue;
      if (b.start <= von && b.ende >= bis) {
        if (!beste || rangordnung[b.status] > rangordnung[beste.status]) {
          beste = b;
        }
      }
    }
    segmente.push({ von, bis, befund: beste });
  }
  return segmente;
}
