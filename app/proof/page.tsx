import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { evidence } from "@/lib/catalog";
import { buildProofRegistry } from "@/lib/ultimate/proof";
import { ProofVerifier, type ProofSignature } from "@/components/ProofVerifier";
import signatureData from "@/data/proof-signature.json";

const description =
  "Recompute the SHA-256 of every evidence snapshot and verify the registry's Ed25519 signature in your own browser.";

export const metadata: Metadata = withSocialMetadata({
  title: "Proof Registry — SHA-256 and Ed25519 verification",
  description,
  alternates: { canonical: "/proof" }
});

export default function ProofPage() {
  const registry = buildProofRegistry();
  const snapshotById = new Map(evidence.map((record) => [record.id, record.snapshot]));

  const signature = signatureData as ProofSignature;
  const signatureMatchesDigest = signature.digest === registry.digest;

  const verifierRecords = registry.records.map((record) => ({
    evidenceId: record.evidenceId,
    entityId: record.entityId,
    recordedHash: record.recordedHash,
    recomputedHash: record.recomputedHash,
    reproduces: record.reproduces,
    snapshot: snapshotById.get(record.evidenceId) ?? null
  }));

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Proof Registry</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · Proof Registry</p>
        <h1>Proof Registry</h1>
        <p className="lead">
          Every evidence receipt records a SHA-256 hash. This page recomputes each one from its committed snapshot and
          shows the result, including the ones that do not match.
        </p>
        <div className="metricStrip">
          <span>{registry.summary.total} receipts</span>
          <span>{registry.summary.reproduces} reproduce</span>
          <span>{registry.summary.doesNotReproduce} do not reproduce</span>
        </div>
      </section>

      <section>
        <h2>Result</h2>
        <p>
          <strong>{registry.summary.doesNotReproduce} of {registry.summary.total}</strong> recorded content hashes do
          not recompute from the snapshot stored beside them. The receipts that reproduce were all retrieved
          2026-08-20; the ones that do not were retrieved 2026-08-30. The stored snapshot is unchanged and no hash has
          been rewritten to make it pass — that would destroy the point of the registry.
        </p>
        <p>
          The hash covers the snapshot object only. It does not bind <code>sourceUrl</code> or{" "}
          <code>retrievedAt</code>, so a matching digest proves the snapshot has not changed — not which URL it came
          from or when it was fetched.
        </p>
      </section>

      <section>
        <h2>Registry digest</h2>
        <p><code>{registry.digest}</code></p>
        <p>As of {registry.asOf.slice(0, 10)}.</p>
        <p>
          {signatureMatchesDigest
            ? `Signed with Ed25519 key ${signature.keyId} on ${signature.signedAt}.`
            : `The published signature was made over a different digest (${signature.digest.slice(0, 24)}…) than the current registry (${registry.digest.slice(0, 24)}…). The registry changed after signing and must be re-signed.`}
        </p>
      </section>

      <section>
        <h2>Verify it yourself</h2>
        <ProofVerifier records={verifierRecords} digest={registry.digest} signature={signature} />
      </section>

      <section>
        <h2>Per-receipt result</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Receipt</th>
              <th scope="col">Recorded</th>
              <th scope="col">Recomputed</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            {registry.records.map((record) => (
              <tr key={record.evidenceId}>
                <th scope="row">{record.evidenceId}</th>
                <td><code>{record.recordedHash.slice(0, 18)}…</code></td>
                <td><code>{record.recomputedHash.slice(0, 18)}…</code></td>
                <td>{record.reproduces ? "reproduces" : "does not reproduce"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
