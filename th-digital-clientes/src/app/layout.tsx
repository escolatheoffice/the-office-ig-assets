import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TH Digital - Gestão de Clientes",
  description: "Controle de renovações de clientes",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icones/icone-192.png",
    apple: "/icones/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "TH Clientes", statusBarStyle: "default" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#059669",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
