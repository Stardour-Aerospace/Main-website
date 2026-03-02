import type { Metadata } from "next";
import { Playfair_Display, Inter, Bai_Jamjuree } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/SmoothScroll";
import Header from "@/components/Header";
import { ScrollHint } from "@/components/ScrollHint";
import { Preloader } from "@/components/Preloader";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

const baiJamjuree = Bai_Jamjuree({
  variable: "--font-bai",
  subsets: ["latin", "thai"],
  weight: ["400", "500", "600", "700"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://stardour.com";

export const metadata: Metadata = {
  title: "Stardour Aerospace Technologies",
  description:
    "Stardour is building Lucas, a multi-purpose Orbital Transfer Vehicle, to conduct scientific and commercial expeditions to LEO, GEO, the Moon, Mars & beyond.",
  metadataBase: new URL(siteUrl),
  openGraph: {
    title: "Stardour Aerospace Technologies",
    description:
      "Stardour is building Lucas, a multi-purpose Orbital Transfer Vehicle, to conduct scientific and commercial expeditions to LEO, GEO, the Moon, Mars & beyond.",
    url: siteUrl,
    siteName: "Stardour",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Stardour Aerospace Technologies",
    description:
      "Stardour is building Lucas, a multi-purpose Orbital Transfer Vehicle, to conduct scientific and commercial expeditions to LEO, GEO, the Moon, Mars & beyond.",
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/favicon/favicon.ico", sizes: "any" },
      { url: "/favicon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/favicon/apple-touch-icon.png",
  },
  manifest: "/favicon/site.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="bg-black">
      <body
        className={`${playfair.variable} ${inter.variable} ${baiJamjuree.variable} antialiased bg-black text-white`}
      >
        <Preloader />
        <SmoothScroll>
          <Header />
          {children}
          <footer
            className="fixed bottom-0 left-0 right-0 z-40 flex justify-center pb-6 pt-8 pointer-events-none"
            style={{
              background:
                "linear-gradient(to top, rgba(0,0,0,0.4) 0%, transparent 60%)",
            }}
          >
            <ScrollHint />
          </footer>
        </SmoothScroll>
      </body>
    </html>
  );
}
