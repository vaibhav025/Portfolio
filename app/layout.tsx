import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./ui.css";
import { getContent } from "@/lib/contentStore";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

const title = "Vaibhav Singla | Video Editor & Technologist";
const description =
  "Portfolio of Vaibhav Singla - Video Editor, Technologist, and Leader based in Delhi. Blending technical expertise with creative visual storytelling.";

export const metadata: Metadata = {
  metadataBase: new URL("https://vaibhav-singla-portfolio.vercel.app"),
  title,
  description,
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Vaibhav Singla",
    type: "website",
    images: [{ url: "/images/og.jpg", width: 1200, height: 630, alt: "Vaibhav Singla, Video Editor & Technologist" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/images/og.jpg"] },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0d",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { settings } = await getContent();
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}${settings.preloader ? " pl-lock pl-wait" : ""}`} suppressHydrationWarning>
      <head>
        {settings.preloader ? (
          <script
            dangerouslySetInnerHTML={{
              __html: `try{if(sessionStorage.getItem("vs-intro")){document.documentElement.classList.remove("pl-lock","pl-wait");document.documentElement.classList.add("vs-seen")}}catch(e){}`,
            }}
          />
        ) : null}
        <noscript>
          <style>{`.pl{display:none}html.pl-lock,html.pl-lock body{overflow:auto}html.pl-wait *{opacity:1!important;transform:none!important;animation:none!important}`}</style>
        </noscript>
      </head>
      <body>{children}</body>
    </html>
  );
}
