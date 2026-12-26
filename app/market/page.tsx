import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { buildMarketIntelligence } from "@/lib/ultimate/market";

const description =
  "Ecosystem composition, publisher concentration and evidence recency counted from the public catalog — no external market estimate.";

export const metadata: Metadata = withSocialMetadata({
  title: "Market Intelligence — catalog composition and evidence recency",
  description,
  alternates: { canonical: "/market" }
});

export default function MarketPage() {
  const market = buildMarketIntelligence();

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Market Intelligence</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · Market Intelligence</p>
        <h1>Market Intelligence</h1>
        <p className="lead">
          What the catalog contains, counted at build time from the public records. No market-size estimate, no
          funding figure, no growth percentage — this repository has no sourced data for those.
        </p>
        <div className="metricStrip">
          <span>{market.totals.entities} public entities</span>
          <span>{market.totals.evidenceReceipts} evidence receipts</span>
          <span>{market.totals.comparisons} evidence-ready comparisons</span>
        </div>
      </section>

      <section>
        <h2>Composition by type</h2>
        <table>
          <thead><tr><th scope="col">Type</th><th scope="col">Public entities</th></tr></thead>
          <tbody>
            {market.composition.map((row) => (
              <tr key={row.type}><th scope="row">{row.type}</th><td>{row.count}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Most frequent categories</h2>
        <table>
          <thead><tr><th scope="col">Category</th><th scope="col">Entities</th></tr></thead>
          <tbody>
            {market.categories.map((row) => (
              <tr key={row.category}><th scope="row">{row.category}</th><td>{row.count}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Publishers with the most public records</h2>
        <table>
          <thead><tr><th scope="col">Developer</th><th scope="col">Entities</th></tr></thead>
          <tbody>
            {market.developers.map((row) => (
              <tr key={row.developer}><th scope="row">{row.developer}</th><td>{row.count}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Evidence recency</h2>
        <p>Receipts counted by the month they were retrieved. This is a retrieval date, not a product release date.</p>
        <table>
          <thead><tr><th scope="col">Month</th><th scope="col">Receipts</th></tr></thead>
          <tbody>
            {market.evidenceByMonth.map((row) => (
              <tr key={row.month}><th scope="row">{row.month}</th><td>{row.receipts}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Release tracking</h2>
        <p>
          <strong>{market.releasesTracked} releases tracked.</strong> The catalog records a retrieval date per
          evidence receipt, not upstream release events. A release feed would need a source this repository does not
          have, so none is published rather than inferring releases from dates.
        </p>
      </section>

      <section className="prose">
        <h2>Why there is no market-size number</h2>
        <p>
          Market estimates are usually quoted from a report, then re-quoted without the methodology. Publishing one
          here would mean publishing a number this site did not measure and cannot check. See the{" "}
          <Link href="/research-hub">Research Hub</Link> for what a report would need first.
        </p>
      </section>
    </div>
  );
}
