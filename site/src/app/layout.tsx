import type { Metadata, Viewport } from "next";
import { Anton, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { loaderBootScript } from "@/components/Loader";
import { site } from "@/lib/site";

// Two families only, self-hosted and preloaded by next/font (PRD §13).
// Headings: Anton, a free tall condensed heavy sans in the style of Paceon. With a licensed Paceon file,
// swap this for next/font/local({ src: "./fonts/Paceon.woff2", variable: "--font-heading" }).
const heading = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-heading",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400", "500", "600"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Swastik Gold · Imitation jewellery",
    template: "%s · Swastik Gold",
  },
  description: site.tagline,
  openGraph: {
    siteName: "Swastik Gold",
    type: "website",
    locale: "en_IN",
  },
};

export const viewport: Viewport = {
  themeColor: "#1C140D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth" className={`${heading.variable} ${cormorant.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: loaderBootScript }} />
      </head>
      <body className="flex min-h-svh flex-col">{children}</body>
    </html>
  );
}
