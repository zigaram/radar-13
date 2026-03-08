import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Radarska Slika Padavin | V Živo — Slovenija",
  description:
    "Radarska slika padavin za Slovenijo v živo. Animacija radarskih posnetkov, opozorila ARSO, 7-dnevna napoved in satelitska slika oblačnosti.",
  keywords: "radarska slika, padavine, slovenija, vreme, radar, ARSO, animacija",
  openGraph: {
    title: "Radarska Slika Padavin — Slovenija",
    description: "Radarska slika padavin za Slovenijo v živo z animacijo.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="sl">
      <body>{children}</body>
    </html>
  );
}
