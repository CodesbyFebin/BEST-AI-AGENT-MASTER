import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { evidence } from "@/lib/catalog";
import { buildProofRegistry } from "@/lib/ultimate/proof";
import { ProofVerifier, type ProofSignature } from "@/components/ProofVerifier";
import signatureData from "@/data/proof-signature.json";
import envelopeData from "@/data/evidence-envelopes.json";

const description =
  "Recompute the SHA-256 of every evidence snapshot, check its signed evidence envelope, and verify the Ed25519 signatures in your own browser.";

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

  const envelopes = envelopeData as unknown as {
    schemaVersion: number;
    algorithm: string;
    envelopeCanonicalization: string;
    signingIdentity: { keyId: string; publicKey: string };
    count: number;
    rootDigest: string;
    envelopes: {
      receiptId: string;
      entityId: string;
      sourceUrl: string;
      retrievedAt: string;
      canonicalization: string | null;
      snapshotDigest: string | null;
      recordedHash: string;
      previousEnvelopeDigest: string | null;
      envelopeDigest: string;
      signingIdentity: string;
      signature: string;
    }[];
  };

  const verifierRecords = registry.records.map((record) => ({
    evidenceId: record.evidenceId,
    entityId: record.entityId,
    recordedHash: record.recordedHash,
    recomputedHash: record.recomputedHash,
    reproduces: record.reproduces,
    canonicalization: record.canonicalization,
    snapshot: snapshotById.get(record.evidenceId) ?? null
  }));

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Proof Registry</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.1 · Proof Registry</p>
        <h1>Proof Registry</h1>
        <p className="lead">
          Every evidence receipt records a SHA-256 hash. This page recomputes each one from its committed snapshot,
          names the canonicalization that reproduces it, and verifies the signed envelope around it.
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
          <strong>{registry.summary.reproduces} of {registry.summary.total}</strong> recorded content hashes recompute
          from the snapshot stored beside them. All 69 are ordinary SHA-256 digests — they were produced with two
          different canonicalization conventions:
        </p>
        <table>
          <thead>
            <tr><th scope="col">Canonicalization</th><th scope="col">Receipts</th><th scope="col">Retrieved</th></tr>
          </thead>
          <tbody>
            {Object.entries(registry.summary.byCanonicalization).map(([version, count]) => (
              <tr key={version}>
                <th scope="row"><code>{version}</code></th>
                <td>{count}</td>
                <td>{version === "js-sorted-compact-v1" ? "2026-08-20" : "2026-08-30"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <code>js-sorted-compact-v1</code> is JSON.stringify with sorted keys and no whitespace.{" "}
          <code>python-sorted-spaced-v1</code> is Python&apos;s <code>json.dumps(sort_keys=True)</code> defaults, with
          a space after each comma and colon. Same snapshot, same SHA-256, different bytes.
        </p>
        <p>
          No hash was rewritten to make the check pass. Verification now names the version it used instead of assuming
          one — which is what the earlier 50-of-69 mismatch actually was.
        </p>
      </section>

      <section>
        <h2>Signed evidence envelopes</h2>
        <p>
          A content hash binds the snapshot only. It says nothing about the source URL, the retrieval time, the entity
          or which canonicalization produced it. The envelope adds those fields, chains each receipt to the one before
          it, and signs the result with Ed25519.
        </p>
        <div className="metricStrip">
          <span>{envelopes.count} envelopes</span>
          <span>signing identity <code>{envelopes.signingIdentity.keyId}</code></span>
          <span>schema v{envelopes.schemaVersion}</span>
        </div>
        <p><code>rootDigest: {envelopes.rootDigest}</code></p>
        <p>
          Each envelope binds: <code>receiptId</code>, <code>entityId</code>, <code>sourceUrl</code>,{" "}
          <code>retrievedAt</code>, <code>canonicalization</code>, <code>snapshotDigest</code>,{" "}
          <code>recordedHash</code>, <code>previousEnvelopeDigest</code>, <code>signingIdentity</code> — and the
          signature over that digest.
        </p>
        <p>
          A valid signature establishes receipt integrity: this snapshot, at this timestamp, for this entity, from this
          URL, unchanged since signing. It does <strong>not</strong> establish that the underlying source claim is
          accurate.
        </p>
        <p>
          Verify the whole set from a checkout: <code>node scripts/evidence-envelopes.mjs --verify</code>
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
              <th scope="col">Canonicalization</th>
              <th scope="col">Recorded</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            {registry.records.map((record) => (
              <tr key={record.evidenceId}>
                <th scope="row">{record.evidenceId}</th>
                <td><code>{record.canonicalization ?? "unresolved"}</code></td>
                <td><code>{record.recordedHash.slice(0, 18)}…</code></td>
                <td>{record.reproduces ? "reproduces" : "does not reproduce"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
