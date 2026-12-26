import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { RESEARCH_PUBLICATION_BAR, RESEARCH_REPORTS } from "@/lib/ultimate/research-hub";

const description =
  "Research routes on BestAIAgent.in with their reproducibility status and the evidence each one is still missing.";

export const metadata: Metadata = withSocialMetadata({
  title: "Research Hub — reproducibility status of every report",
  description,
  alternates: { canonical: "/research-hub" }
});

export default function ResearchHubPage() {
  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Research Hub</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · Research Hub</p>
        <h1>Research Hub</h1>
        <p className="lead">
          Every research route, its indexing status, and exactly what it is still missing. A report stays noindex
          until its evidence bundle can be reproduced.
        </p>
        <div className="metricStrip">
          <span>{RESEARCH_REPORTS.length} research routes</span>
          <span>{RESEARCH_REPORTS.filter((report) => report.indexing === "noindex").length} noindex</span>
        </div>
      </section>

      <section>
        <h2>Reports</h2>
        <div className="grid">
          {RESEARCH_REPORTS.map((report) => (
            <article className="card" key={report.slug}>
              <p className="eyebrow">{report.topic} · {report.indexing}</p>
              <h3><Link href={`/research/${report.slug}`}>{report.title}</Link></h3>
              <p>Still missing:</p>
              <ul>
                {report.missing.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2>The publication bar</h2>
        <ol>
          {RESEARCH_PUBLICATION_BAR.map((item) => <li key={item}>{item}</li>)}
        </ol>
        <p>
          See the existing <Link href="/research">research index</Link> for the full method standard.
        </p>
      </section>

      <section className="prose">
        <h2>Why a report is listed and still noindex</h2>
        <p>
          The route is preserved so an old link still resolves. It is not in the sitemap and it is not advertised,
          because the conclusion on it does not yet have the inputs to be checked. Listing it here with the gaps named
          is more useful than hiding it or pretending it is finished.
        </p>
      </section>
    </div>
  );
}
