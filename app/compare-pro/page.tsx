import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { buildComparePro, entitiesWithRecordedFacts, factFieldCoverage } from "@/lib/ultimate/compare-pro";
import { CompareMatrix } from "@/components/CompareMatrix";

const description =
  "Capability, pricing and deployment fact matrices for evidence-ready comparisons — every unrecorded field shown as unknown.";

export const metadata: Metadata = withSocialMetadata({
  title: "Compare Pro — fact matrices for evidence-ready comparisons",
  description,
  alternates: { canonical: "/compare-pro" }
});

export default function CompareProPage() {
  const entries = buildComparePro();
  const coverage = factFieldCoverage();

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Compare Pro</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · Compare Pro</p>
        <h1>Compare Pro</h1>
        <p className="lead">
          A fact matrix, not a scorecard. A cell is filled only when that entity records a value for that field;
          everything else is literally <em>unknown</em>. No comparison is given a winner.
        </p>
        <div className="metricStrip">
          <span>{entries.length} evidence-ready comparisons</span>
          <span>{entitiesWithRecordedFacts()} entities carry recorded facts</span>
          <span>{coverage.length} distinct fact fields</span>
        </div>
      </section>

      <CompareMatrix entries={entries} />

      <section>
        <h2>How comparable is the catalog, honestly?</h2>
        <p>
          Only {entitiesWithRecordedFacts()} of the public entities carry a recorded fact beyond their identity
          receipt, so most matrix cells are <em>unknown</em>. That is the real state of the data, and the matrix shows
          it rather than filling the gap with an inference.
        </p>
        <table>
          <thead><tr><th scope="col">Fact field</th><th scope="col">Entities recording it</th></tr></thead>
          <tbody>
            {coverage.map((row) => (
              <tr key={row.field}><th scope="row">{row.field}</th><td>{row.entities}</td></tr>
            ))}
          </tbody>
        </table>
        <p>
          Pricing and deployment fields are not in that list because no entity records them yet — so a pricing or
          deployment comparison currently reads &quot;unknown&quot; on both sides.
        </p>
      </section>

      <section className="prose">
        <h2>Why a missing cell is not filled in</h2>
        <p>
          The fastest way to make a comparison table look useful is to infer a value from a summary or copy it from a
          sibling product. Both would be invented. If a field matters to your decision and reads unknown here, the
          entity page links the primary source — read it there.
        </p>
        <p>
          Evidence-ready means both sides passed the identity gate and the compared fields are evidenced. See{" "}
          <Link href="/compare">all comparisons</Link> and <Link href="/methodology">the methodology</Link>.
        </p>
      </section>
    </div>
  );
}
