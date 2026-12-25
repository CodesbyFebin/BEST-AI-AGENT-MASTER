import { createHash } from "node:crypto";
import { evidence } from "@/lib/catalog";
import type { EvidenceRecord } from "@/lib/catalog-types";
import { stableStringify } from "@/lib/ultimate/canonical";
import {
  CANONICALIZATION_IDS,
  serializeCanonical,
  type CanonicalizationId
} from "@/lib/ultimate/canonicalization";

export const PROOF_SCHEMA_VERSION = 2;
export { stableStringify };

export type ProofRecord = {
  evidenceId: string;
  entityId: string;
  field: string;
  sourceUrl: string;
  retrievedAt: string;
  /** The canonicalization that reproduces `recordedHash`, or null if none does. */
  canonicalization: CanonicalizationId | null;
  recordedHash: string;
  recomputedHash: string;
  reproduces: boolean;
};

export type ProofRegistry = {
  schemaVersion: number;
  /** Latest retrievedAt across the registry. Used as the deterministic "as of" date. */
  asOf: string;
  digest: string;
  summary: {
    total: number;
    reproduces: number;
    doesNotReproduce: number;
    byCanonicalization: Record<string, number>;
  };
  records: ProofRecord[];
};

const sha256 = (text: string) => `sha256:${createHash("sha256").update(text).digest("hex")}`;

/**
 * Finds the canonicalization version that reproduces a recorded content hash.
 * Returns null when no known version does — which would be a real integrity
 * failure, and is reported as one rather than quietly retried.
 */
export function detectCanonicalization(snapshot: unknown, recordedHash: string): CanonicalizationId | null {
  for (const id of CANONICALIZATION_IDS) {
    if (sha256(serializeCanonical(id, snapshot)) === recordedHash) return id;
  }
  return null;
}

/**
 * Recomputes the SHA-256 of an evidence snapshot under a named canonicalization.
 *
 * Note the digest binds the snapshot content only — not sourceUrl and not
 * retrievedAt. A matching digest proves the snapshot has not changed; it does
 * not prove which URL it came from or when it was fetched. The signed evidence
 * envelope (see lib/ultimate/envelope.ts) is what binds those fields.
 */
export function recomputeContentHash(record: EvidenceRecord, id: CanonicalizationId): string {
  return sha256(serializeCanonical(id, record.snapshot));
}

export function buildProofRegistry(): ProofRegistry {
  const records: ProofRecord[] = evidence.map((record) => {
    const canonicalization = detectCanonicalization(record.snapshot, record.contentHash);
    const recomputedHash = canonicalization
      ? recomputeContentHash(record, canonicalization)
      : recomputeContentHash(record, "js-sorted-compact-v1");
    return {
      evidenceId: record.id,
      entityId: record.entityId,
      field: record.field,
      sourceUrl: record.sourceUrl,
      retrievedAt: record.retrievedAt,
      canonicalization,
      recordedHash: record.contentHash,
      recomputedHash,
      reproduces: recomputedHash === record.contentHash
    };
  });

  const digestInput = records
    .map((record) => ({
      evidenceId: record.evidenceId,
      recordedHash: record.recordedHash,
      recomputedHash: record.recomputedHash,
      canonicalization: record.canonicalization
    }))
    .sort((a, b) => a.evidenceId.localeCompare(b.evidenceId));

  const digest = sha256(stableStringify(digestInput));

  const asOf = records.reduce(
    (latest, record) => (record.retrievedAt > latest ? record.retrievedAt : latest),
    records[0]?.retrievedAt ?? ""
  );

  const reproduces = records.filter((record) => record.reproduces).length;
  const byCanonicalization: Record<string, number> = {};
  for (const record of records) {
    const key = record.canonicalization ?? "unresolved";
    byCanonicalization[key] = (byCanonicalization[key] ?? 0) + 1;
  }

  return {
    schemaVersion: PROOF_SCHEMA_VERSION,
    asOf,
    digest,
    summary: {
      total: records.length,
      reproduces,
      doesNotReproduce: records.length - reproduces,
      byCanonicalization
    },
    records
  };
}
