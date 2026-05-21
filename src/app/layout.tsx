import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "wiss-check · Kontrolle wissenschaftlicher Texte",
  description:
    "Prüft Essays auf APA-Zitierweise, Struktur, Formatierung und Stil. Stateless, läuft auf Vercel.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" className="h-full antialiased">
      <body className="min-h-full bg-zinc-50 text-zinc-900 font-sans">{children}</body>
    </html>
  );
}
