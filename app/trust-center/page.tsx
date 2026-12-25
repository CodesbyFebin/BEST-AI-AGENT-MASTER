import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { buildProofRegistry } from "@/lib/ultimate/proof";
import {
  buildProvenanceSummary,
  buildSecuritySummary,
  listSecurityReports
} from "@/lib/ultimate/trust-center";

const description =
  "Where every claim on BestAIAgent.in comes from: evidence provenance, and the review register for heuristic security findings.";

export const metadata: Metadata = withSocialMetadata({
  title: "Trust Center — provenance and security review",
  description,
  alternates: { canonical: "/trust-center" }
});

export default function TrustCenterPage() {
  const provenance = buildProvenanceSummary();
  const security = buildSecuritySummary();
  const reports = listSecurityReports();
  const proof = buildProofRegistry();

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Trust Center</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · Trust Center</p>
        <h1>Trust Center</h1>
        <p className="lead">
          Two things are shown here: where the catalog&apos;s evidence comes from, and what has actually been reviewed
          about the heuristic security scan. The second number is zero, and it says so.
        </p>
      </section>

      <section>
        <h2>Source provenance</h2>
        <div className="metricStrip">
          <span>{provenance.total} evidence receipts</span>
          <span>{provenance.verified} pass the verified predicate</span>
          <span>{provenance.earliest.slice(0, 10)} → {provenance.latest.slice(0, 10)}</span>
        </div>
        <table>
          <thead><tr><th scope="col">Source type</th><th scope="col">Receipts</th></tr></thead>
          <tbody>
            {Object.entries(provenance.bySourceType).map(([sourceType, count]) => (
              <tr key={sourceType}><th scope="row">{sourceType}</th><td>{count}</td></tr>
            ))}
          </tbody>
        </table>
        <table>
          <thead><tr><th scope="col">Publisher</th><th scope="col">Receipts</th></tr></thead>
          <tbody>
            {provenance.byPublisher.slice(0, 12).map((entry) => (
              <tr key={entry.publisher}><th scope="row">{entry.publisher}</th><td>{entry.count}</td></tr>
            ))}
          </tbody>
        </table>
        <p>
          <strong>Hash reproducibility:</strong> {proof.summary.reproduces} of {proof.summary.total} recorded
          content hashes recompute from their committed snapshot; {proof.summary.doesNotReproduce} do not. The 69
          receipts were produced with two canonicalization conventions (19 js-sorted-compact-v1, 50
          python-sorted-spaced-v1) — both ordinary SHA-256 over the same snapshot. See the{" "}
          <Link href="/proof">Proof Registry</Link> for the per-receipt result and the signed evidence envelopes that
          bind source URL, retrieval time and entity.
        </p>
      </section>

      <section>
        <h2>Security findings review register</h2>
        <p>
          <strong>Read this before the numbers below.</strong> The scores come from a static pattern scan of upstream
          repositories. They are heuristics — a weighted count of matched source patterns — not confirmed
          vulnerabilities, not a probability of compromise, and not a security certification of any project.
        </p>
        <div className="metricStrip">
          <span>{security.reports} scanned repositories</span>
          <span>{security.totalFindings} pattern matches</span>
          <span>{security.reviewed} manually reviewed</span>
          <span>{security.unreviewed} unreviewed</span>
        </div>
        <p>
          Scan generated {security.generatedAt.slice(0, 10)}. Method: {security.methodology}
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Entity</th>
              <th scope="col">Heuristic level</th>
              <th scope="col">Triage</th>
              <th scope="col">Findings</th>
              <th scope="col">Review</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report.entitySlug}>
                <th scope="row">{report.entitySlug}</th>
                <td>{report.level} ({report.score}/100)</td>
                <td>{report.triage}</td>
                <td>{report.findingCount}</td>
                <td>{report.review ? report.review.verdict : "unreviewed"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          A report is unreviewed until an entry exists in{" "}
          <code>data/security-review-register.json</code>. That register is currently empty, so every row above reads
          &quot;unreviewed&quot;. Nothing here should be described as a security certification.
        </p>
      </section>

      <section className="prose">
        <h2>What the review register is for</h2>
        <p>
          A heuristic scanner produces candidates, not conclusions. A pattern match for a global install command or a
          subprocess call is a prompt to read the code, not a verdict about the project. The register records the
          human step: who looked, when, and whether the finding was confirmed, rejected as a false positive, sent
          upstream, or accepted as a known risk.
        </p>
        <p>
          Until that step happens for a report, the site shows the heuristic score with its level and triage and
          labels it unreviewed. It does not publish a &quot;security rating&quot;.
        </p>
      </section>
    </div>
  );
}
