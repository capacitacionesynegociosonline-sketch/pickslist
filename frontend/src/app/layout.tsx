import type { Metadata } from "next";
import { Barlow, Space_Grotesk } from "next/font/google";
import { AuthProvider } from "@/context/auth-context";
import Navbar from "@/components/navbar";
import "./globals.css";

const titleFont = Space_Grotesk({
  variable: "--font-title",
  subsets: ["latin"],
});

const bodyFont = Barlow({
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001"),
  title: "Bajos Placeres | Picks diarios",
  description:
    "Plataforma premium para gestión y visualización de pronósticos deportivos",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
  },
  openGraph: {
    title: "Bajos Placeres | Picks diarios",
    description:
      "Plataforma premium para gestión y visualización de pronósticos deportivos",
    images: [{ url: "/opengraph.png", width: 1200, height: 630 }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bajos Placeres | Picks diarios",
    description:
      "Plataforma premium para gestión y visualización de pronósticos deportivos",
    images: ["/opengraph.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${titleFont.variable} ${bodyFont.variable}`}>
      <body>
        <AuthProvider>
          <Navbar />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
