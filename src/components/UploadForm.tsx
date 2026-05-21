"use client";

import { useRef, useState } from "react";
import type { Bericht } from "@/lib/types";

interface Props {
  onErgebnis: (bericht: Bericht) => void;
}

const MAX_GROESSE_MB = 4.5;

export function UploadForm({ onErgebnis }: Props) {
  const [datei, setDatei] = useState<File | null>(null);
  const [minWoerter, setMinWoerter] = useState("750");
  const [maxWoerter, setMaxWoerter] = useState("1000");
  const [stilAn, setStilAn] = useState(true);
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [dragAktiv, setDragAktiv] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function setzeDatei(f: File | null) {
    setFehler(null);
    if (!f) {
      setDatei(null);
      return;
    }
    const name = f.name.toLowerCase();
    if (!name.endsWith(".docx") && !name.endsWith(".pdf")) {
      setFehler("Nur .docx- und .pdf-Dateien werden unterstützt.");
      return;
    }
    if (f.size > MAX_GROESSE_MB * 1024 * 1024) {
      setFehler(`Datei ist größer als ${MAX_GROESSE_MB} MB (Vercel-Limit).`);
      return;
    }
    setDatei(f);
  }

  async function pruefen(e: React.FormEvent) {
    e.preventDefault();
    if (!datei) {
      setFehler("Bitte zuerst eine Datei wählen.");
      return;
    }
    setLaedt(true);
    setFehler(null);
    try {
      const fd = new FormData();
      fd.append("datei", datei);
      fd.append("min_woerter", minWoerter);
      fd.append("max_woerter", maxWoerter);
      fd.append("stil_an", String(stilAn));
      const res = await fetch("/api/pruefen", { method: "POST", body: fd });
      if (!res.ok) {
        const txt = await res.text();
        let nachricht = txt;
        try {
          const data = JSON.parse(txt) as { fehler?: string };
          nachricht = data.fehler ?? txt;
        } catch {}
        setFehler(`Fehler beim Prüfen: ${nachricht}`);
        return;
      }
      const bericht = (await res.json()) as Bericht;
      onErgebnis(bericht);
    } catch (ex) {
      setFehler(`Netzwerkfehler: ${String(ex)}`);
    } finally {
      setLaedt(false);
    }
  }

  return (
    <form onSubmit={pruefen} className="space-y-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragAktiv(true);
        }}
        onDragLeave={() => setDragAktiv(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragAktiv(false);
          const f = e.dataTransfer.files?.[0] ?? null;
          setzeDatei(f);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-10 text-center transition cursor-pointer ${
          dragAktiv
            ? "border-blue-500 bg-blue-50"
            : datei
              ? "border-emerald-400 bg-emerald-50"
              : "border-zinc-300 bg-zinc-50 hover:border-zinc-400"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".docx,.pdf"
          className="hidden"
          onChange={(e) => setzeDatei(e.target.files?.[0] ?? null)}
        />
        {datei ? (
          <>
            <span className="text-2xl">📄</span>
            <span className="font-medium text-emerald-900">{datei.name}</span>
            <span className="text-xs text-emerald-700">
              {(datei.size / 1024).toFixed(0)} KB · Klicken für andere Datei
            </span>
          </>
        ) : (
          <>
            <span className="text-3xl">📤</span>
            <span className="font-medium text-zinc-900">
              Datei hier ablegen oder klicken zum Auswählen
            </span>
            <span className="text-xs text-zinc-600">
              .docx oder .pdf · max. {MAX_GROESSE_MB} MB
            </span>
          </>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm">
          <span className="block mb-1 font-medium text-zinc-700">
            Min. Wörter
          </span>
          <input
            type="number"
            min="0"
            value={minWoerter}
            onChange={(e) => setMinWoerter(e.target.value)}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
          />
        </label>
        <label className="text-sm">
          <span className="block mb-1 font-medium text-zinc-700">
            Max. Wörter
          </span>
          <input
            type="number"
            min="0"
            value={maxWoerter}
            onChange={(e) => setMaxWoerter(e.target.value)}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
          />
        </label>
        <label className="flex items-center gap-2 text-sm self-end mb-2">
          <input
            type="checkbox"
            checked={stilAn}
            onChange={(e) => setStilAn(e.target.checked)}
            className="h-4 w-4"
          />
          <span className="font-medium text-zinc-700">Stil-Warnungen anzeigen</span>
        </label>
      </div>

      {fehler && (
        <div className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {fehler}
        </div>
      )}

      <button
        type="submit"
        disabled={!datei || laedt}
        className="w-full rounded-md bg-zinc-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
      >
        {laedt ? "Wird geprüft …" : "Text prüfen"}
      </button>
    </form>
  );
}
