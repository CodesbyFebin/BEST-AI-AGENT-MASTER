import { withSocialMetadata } from "@/lib/social-metadata";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyMarkdown } from "@/components/CopyMarkdown";
import { JsonLd } from "@/components/JsonLd";
import { discoveryDocs, docMarkdown, findDoc, rawDocPath } from "@/lib/discovery-docs";
import { absolute, SITE } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return discoveryDocs.map(({ slug }) => ({ slug })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const doc = findDoc(slug);
  if (!doc) notFound();
  const path = `/docs/${slug}`;
  return withSocialMetadata({
    title: doc.title,
    description: doc.description,
    alternates: { canonical: path },
    openGraph: { images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "BestAIAgent.in evidence directory" }], type: "article", title: doc.title, description: doc.description, url: path }
  });
}

export default async function DocPage({ params }: Props) {
  const { slug } = await params;
  const doc = findDoc(slug);
  if (!doc) notFound();
  const canonical = absolute(`/docs/${slug}`);
  return <div className="shell detail">
    <JsonLd data={{ "@type": "TechArticle", headline: doc.title, description: doc.description,
      mainEntityOfPage: canonical, url: canonical, inLanguage: "en-IN",
      publisher: { "@id": `${SITE.url}/#organization` }, image: absolute("/opengraph-image") }} />
    <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/docs">Docs</Link></nav>
    <header className="detailHero"><h1>{doc.title}</h1><p className="eyebrow">Quick answer</p><p className="lead">{doc.answer}</p></header>
    <div className="ctaRow"><Link className="button" href={rawDocPath(slug)} prefetch={false}>Read raw Markdown</Link><CopyMarkdown markdown={docMarkdown(doc)} /></div>
    <article className="prose">
      {doc.sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
      <h2>Related resources</h2><ul>{doc.links.map(([label, href]) => <li key={href}><Link href={href} prefetch={false}>{label}</Link></li>)}</ul>
    </article>
  </div>;
}
