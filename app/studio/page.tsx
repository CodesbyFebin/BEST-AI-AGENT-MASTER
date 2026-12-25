import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { getPublicEntityPath, publicEntities } from "@/lib/catalog";
import type { StudioCatalogItem } from "@/lib/ultimate/studio";
import { WorkflowStudio } from "@/components/WorkflowStudio";

const description =
  "Design an AI agent workflow against the verified catalog, validate it, and export a run plan.";

export const metadata: Metadata = withSocialMetadata({
  title: "Agent Studio — workflow design and validation",
  description,
  alternates: { canonical: "/studio" }
});

export default function StudioPage() {
  const catalog: StudioCatalogItem[] = publicEntities.map((entity) => ({
    id: entity.id,
    name: entity.name,
    type: entity.type,
    path: getPublicEntityPath(entity),
    evidenceCount: entity.evidenceIds.length
  }));

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Agent Studio</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · Agent Studio</p>
        <h1>Agent Studio</h1>
        <p className="lead">
          Build a workflow from verified catalog records, validate every step against the evidence gate, and export a
          deterministic run plan. The workflow stays in your browser.
        </p>
        <div className="metricStrip">
          <span>{catalog.length} selectable records</span>
          <span>Validated in the browser</span>
          <span>No model calls</span>
        </div>
      </section>

      <WorkflowStudio catalog={catalog} />

      <section className="prose">
        <h2>What &quot;execution&quot; means here</h2>
        <p>
          Studio validates a workflow and produces a run plan: each step resolved to a public record with its path and
          evidence count. It does not call a model and it does not claim a step ran. A static site has no request-time
          server, and pretending otherwise would be a worse product than saying so.
        </p>
        <p>
          Validation rejects a step that points at a record which has not passed the evidence gate, or whose type does
          not match the step kind. That is what makes the plan trustworthy: every node in it is a real, public record.
        </p>
        <h2>Restricted local execution</h2>
        <p>
          Export the workflow and run it locally with <code>node scripts/studio-run.mjs --workflow workflow.json</code>.
          The runner checks the permissions the workflow asks for (catalog read only; network is refused; the only
          write allowed is the receipt), spawns the executor with a memory cap and a timeout, resolves each step
          against the built catalog, and writes an execution receipt. With <code>--key</code> the receipt is
          Ed25519-signed and can be checked with <code>node scripts/verify-execution-receipt.mjs receipt.json</code>.
        </p>
        <p>
          A receipt says: these steps resolved to these records, under these limits, with these permissions, and
          nothing changed since signing. It does not say a model ran — no model is called.
        </p>
      </section>
    </div>
  );
}
