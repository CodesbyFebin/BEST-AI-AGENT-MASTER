import scanData from "@/data/agent-security-scans.json";
import reviewRegister from "@/data/security-review-register.json";
import { evidence, isEvidenceVerified, publicEntities } from "@/lib/catalog";

type ScanFinding = { id: string; domain: string; severity: string; description: string };
type ScanReport = {
  entitySlug: string;
  repository: string;
  repositoryCommit: string;
  scannedAt: string;
  heuristicRiskScore: number;
  heuristicRiskLevel: string;
  triage: { status: string; reason: string };
  publicationStatus: string;
  findings: ScanFinding[];
};

type Scans = {
  schemaVersion: number;
  generatedAt: string;
  methodology: string;
  reports: ScanReport[];
  failures: unknown[];
};

const scans = scanData as unknown as Scans;

export type ReviewEntry = {
  entitySlug: string;
  reviewedBy: string;
  reviewedAt: string;
  verdict: "confirmed" | "false-positive" | "needs-upstream-fix" | "accepted-risk";
  note: string;
};

const register = reviewRegister as unknown as { schemaVersion: number; entries: ReviewEntry[] };

export type ProvenanceSummary = {
  total: number;
  verified: number;
  bySourceType: Record<string, number>;
  byAuthority: Record<string, number>;
  byStatus: Record<string, number>;
  byPublisher: { publisher: string; count: number }[];
  earliest: string;
  latest: string;
};

const tally = (values: string[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const value of values) out[value] = (out[value] ?? 0) + 1;
  return out;
};

export function buildProvenanceSummary(): ProvenanceSummary {
  const dates = evidence.map((record) => record.retrievedAt).filter(Boolean).sort();
  const publisherCounts = tally(evidence.map((record) => record.publisher));

  return {
    total: evidence.length,
    verified: evidence.filter(isEvidenceVerified).length,
    bySourceType: tally(evidence.map((record) => record.sourceType)),
    byAuthority: tally(evidence.map((record) => record.authority)),
    byStatus: tally(evidence.map((record) => record.status)),
    byPublisher: Object.entries(publisherCounts)
      .map(([publisher, count]) => ({ publisher, count }))
      .sort((a, b) => b.count - a.count || a.publisher.localeCompare(b.publisher)),
    earliest: dates[0] ?? "",
    latest: dates[dates.length - 1] ?? ""
  };
}

export type SecuritySummary = {
  generatedAt: string;
  methodology: string;
  reports: number;
  failures: number;
  byLevel: Record<string, number>;
  findingsBySeverity: Record<string, number>;
  findingsByDomain: Record<string, number>;
  totalFindings: number;
  triage: Record<string, number>;
  publicationStatus: Record<string, number>;
  reviewed: number;
  unreviewed: number;
  latestScan: string;
};

export function buildSecuritySummary(): SecuritySummary {
  const reports = scans.reports;
  const findings = reports.flatMap((report) => report.findings);
  const reviewedSlugs = new Set(register.entries.map((entry) => entry.entitySlug));
  const reviewed = reports.filter((report) => reviewedSlugs.has(report.entitySlug)).length;

  return {
    generatedAt: scans.generatedAt,
    methodology: scans.methodology,
    reports: reports.length,
    failures: scans.failures.length,
    byLevel: tally(reports.map((report) => report.heuristicRiskLevel)),
    findingsBySeverity: tally(findings.map((finding) => finding.severity)),
    findingsByDomain: tally(findings.map((finding) => finding.domain)),
    totalFindings: findings.length,
    triage: tally(reports.map((report) => report.triage.status)),
    publicationStatus: tally(reports.map((report) => report.publicationStatus)),
    reviewed,
    unreviewed: reports.length - reviewed,
    latestScan: reports
      .map((report) => report.scannedAt)
      .sort()
      .at(-1) ?? ""
  };
}

/** Per-report rows for the Trust Center table, in scan order. */
export function listSecurityReports() {
  const reviewedBySlug = new Map(register.entries.map((entry) => [entry.entitySlug, entry]));
  return scans.reports.map((report) => ({
    entitySlug: report.entitySlug,
    repository: report.repository,
    repositoryCommit: report.repositoryCommit,
    scannedAt: report.scannedAt,
    score: report.heuristicRiskScore,
    level: report.heuristicRiskLevel,
    triage: report.triage.status,
    publicationStatus: report.publicationStatus,
    findingCount: report.findings.length,
    review: reviewedBySlug.get(report.entitySlug) ?? null
  }));
}

/** Entities that carry a verified primary evidence receipt, for the provenance table. */
export function listVerifiedEntities() {
  return publicEntities.map((entity) => {
    const receipts = evidence.filter((record) => record.entityId === entity.id);
    const verified = receipts.filter(isEvidenceVerified);
    return {
      id: entity.id,
      name: entity.name,
      type: entity.type,
      receipts: receipts.length,
      verifiedReceipts: verified.length,
      publishers: [...new Set(receipts.map((record) => record.publisher))].sort()
    };
  });
}
