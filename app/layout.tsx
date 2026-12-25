import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { VitalsReporter } from "@/components/VitalsReporter";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "BestAIAgent.in — Evidence-backed AI agent & model graph", template: "%s | BestAIAgent.in" },
  description: SITE.description,
  manifest: "/manifest.webmanifest",
  openGraph: { images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "BestAIAgent.in evidence directory" }], type: "website", siteName: SITE.name, title: SITE.name, description: SITE.description },
  twitter: { card: "summary_large_image", title: SITE.name, description: SITE.description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } }
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="en-IN"><body>
    <a href="#main" className="srOnly">Skip to content</a>
    <JsonLd data={[
      {
        "@type": "Organization",
        "@id": `${SITE.url}/#organization`,
        name: SITE.name,
        url: SITE.url,
        description: SITE.description,
        sameAs: ["https://github.com/CodesbyFebin/BEST-AI-AGENT-MASTER"]
      },
      {
        "@type": "WebSite",
        "@id": `${SITE.url}/#website`,
        name: SITE.name,
        url: SITE.url,
        description: SITE.description,
        publisher: { "@id": `${SITE.url}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/search?q={search_term_string}` },
          "query-input": "required name=search_term_string"
        }
      }
    ]} />
    <Header /><main id="main">{children}</main><Footer />
    <ServiceWorkerRegister />
    {process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID && <VitalsReporter />}
  </body></html>;
}
