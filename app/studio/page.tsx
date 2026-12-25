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
      </section>
    </div>
  );
}
