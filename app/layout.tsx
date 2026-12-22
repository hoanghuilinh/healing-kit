import type { Metadata } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";

import "./globals.css";

const body = Mona_Sans({ subsets: ["latin", "vietnamese"], variable: "--font-body", axes: ["wdth"] });
const code = Geist_Mono({ subsets: ["latin"], variable: "--font-code", preload: false });

export const metadata: Metadata = { title: "Healing Kit" };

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
