import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Outfit } from "next/font/google";
import "./built-home.css";
import "./mobile-home.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

const UMAMI_WEBSITE_ID = "baf4ae47-b76f-40c1-b563-7c33100e9b0c";

export const metadata: Metadata = {
  title: "Transport in Paris",
  description: "Private airport transfers and chauffeurs in Paris. Fixed price in USD.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable} ${mono.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: "window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());",
          }}
        />
      </head>
      <body>
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.addEventListener("load",function(){function add(src,attrs){var s=document.createElement("script");s.src=src;s.async=true;if(attrs){for(var k in attrs)s.setAttribute(k,attrs[k]);}document.body.appendChild(s);}add("https://www.googletagmanager.com/gtm.js?id=GTM-5W6HG7LR");add("https://analytics.kolaborasi.xyz/script.js",{"data-website-id":"${UMAMI_WEBSITE_ID}"});add("https://analytics.kolaborasi.xyz/recorder.js",{"data-website-id":"${UMAMI_WEBSITE_ID}"});});`,
          }}
        />
      </body>
    </html>
  );
}
