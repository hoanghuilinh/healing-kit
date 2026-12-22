import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";

import { SITE_URL } from "@/lib/site";

import "./globals.css";

const body = Mona_Sans({ subsets: ["latin", "vietnamese"], variable: "--font-body", axes: ["wdth"] });
const code = Geist_Mono({ subsets: ["latin"], variable: "--font-code", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Healing Kit: free React components for Tailwind CSS", template: "%s | Healing Kit" },
  description: "Free, open source React components for Tailwind CSS. Try them live, tune them, copy the code or install with the shadcn CLI.",
  openGraph: { type: "website", siteName: "Healing Kit" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfcfb" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1815" },
  ],
};

const THEME = `(()=>{try{const q=new URLSearchParams(location.search).get("theme"),t=q||localStorage.getItem("theme");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch{}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${code.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
