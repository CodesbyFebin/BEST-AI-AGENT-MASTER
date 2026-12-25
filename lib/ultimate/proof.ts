import { createHash } from "node:crypto";
import { evidence } from "@/lib/catalog";
import type { EvidenceRecord } from "@/lib/catalog-types";
import { stableStringify } from "@/lib/ultimate/canonical";

export const PROOF_SCHEMA_VERSION = 1;
export { stableStringify };

export type ProofRecord = {
  evidenceId: string;
  entityId: string;
  field: string;
  sourceUrl: string;
  retrievedAt: string;
  recordedHash: string;
  recomputedHash: string;
  reproduces: boolean;
};

export type ProofRegistry = {
  schemaVersion: number;
  /** Latest retrievedAt across the registry. Used as the deterministic "as of" date. */
  asOf: string;
  digest: string;
  summary: { total: number; reproduces: number; doesNotReproduce: number };
  records: ProofRecord[];
};

/**
 * Recomputes the SHA-256 of an evidence snapshot using the convention the
 * committed records were produced with: sha256 over the canonical (sorted-key)
 * JSON of the snapshot object alone.
 *
 * Note this binds the snapshot content only. It does not bind sourceUrl or
 * retrievedAt, so a matching digest proves the snapshot has not changed — it
 * does not prove which URL it came from or when it was fetched. That is a
 * property of the existing evidence format, recorded here rather than papered
 * over.
 */
export function recomputeContentHash(record: EvidenceRecord): string {
  return `sha256:${createHash("sha256").update(stableStringify(record.snapshot)).digest("hex")}`;
}

export function buildProofRegistry(): ProofRegistry {
  const records: ProofRecord[] = evidence.map((record) => {
    const recomputedHash = recomputeContentHash(record);
    return {
      evidenceId: record.id,
      entityId: record.entityId,
      field: record.field,
      sourceUrl: record.sourceUrl,
      retrievedAt: record.retrievedAt,
      recordedHash: record.contentHash,
      recomputedHash,
      reproduces: recomputedHash === record.contentHash
    };
  });

  const digestInput = records
    .map((record) => ({
      evidenceId: record.evidenceId,
      recordedHash: record.recordedHash,
      recomputedHash: record.recomputedHash
    }))
    .sort((a, b) => a.evidenceId.localeCompare(b.evidenceId));

  const digest = `sha256:${createHash("sha256").update(stableStringify(digestInput)).digest("hex")}`;

  const asOf = records.reduce(
    (latest, record) => (record.retrievedAt > latest ? record.retrievedAt : latest),
    records[0]?.retrievedAt ?? ""
  );

  const reproduces = records.filter((record) => record.reproduces).length;

  return {
    schemaVersion: PROOF_SCHEMA_VERSION,
    asOf,
    digest,
    summary: { total: records.length, reproduces, doesNotReproduce: records.length - reproduces },
    records
  };
}
