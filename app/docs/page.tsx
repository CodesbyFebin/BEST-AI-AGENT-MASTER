import { withSocialMetadata } from "@/lib/social-metadata";
import type { Metadata } from "next";
import Link from "next/link";
import { discoveryDocs } from "@/lib/discovery-docs";

const description = "Read practical guides to evaluating AI agents in India, preparing reusable prompts and reading evidence-backed directories. Open any guide as Markdown.";
export const metadata: Metadata = withSocialMetadata({
  title: "AI Agent Guides and Data Docs for India",
  description,
  alternates: { canonical: "/docs" },
  openGraph: { images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "BestAIAgent.in evidence directory" }], title: "AI Agent Guides and Data Docs for India", description, url: "/docs" }
});

export default function DocsPage() {
  return <div className="shell detail">
    <header className="detailHero"><h1>AI agent guides and data docs</h1>
      <p className="lead">Use these guides to shortlist an AI agent for an Indian team, prepare a reusable prompt or read the BestAIAgent.in catalog. Each guide links to the corresponding product or data feed. You can read it on the site, open the raw Markdown or copy it for later reference.</p>
    </header>
    <section><h2>Documentation</h2><ul>{discoveryDocs.map(doc => <li key={doc.slug}><Link href={`/docs/${doc.slug}`}>{doc.title}</Link></li>)}</ul></section>
  </div>;
}
