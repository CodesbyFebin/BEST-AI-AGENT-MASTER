import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { buildAtlasGraph } from "@/lib/ultimate/atlas";
import { AtlasGraph } from "@/components/AtlasGraph";

const description =
  "Interactive knowledge graph of the verified BestAIAgent.in catalog: public entities and the categories they belong to.";

export const metadata: Metadata = withSocialMetadata({
  title: "Agent Atlas — catalog knowledge graph",
  description,
  alternates: { canonical: "/atlas" }
});

export default function AtlasPage() {
  const graph = buildAtlasGraph();

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Agent Atlas</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · Agent Atlas</p>
        <h1>Agent Atlas</h1>
        <p className="lead">
          Every node is a public verified record. Every edge is a category that record actually lists — nothing is
          inferred and no entity appears here that is not also in the catalog.
        </p>
        <div className="metricStrip">
          <span>{graph.stats.entities} entities</span>
          <span>{graph.stats.categories} categories</span>
          <span>{graph.stats.edges} edges</span>
        </div>
      </section>

      <AtlasGraph nodes={graph.nodes} edges={graph.edges} />

      <section className="prose">
        <h2>How to read the Atlas</h2>
        <p>
          Circles are entities, sized by how many evidence receipts they carry. Small squares are categories. Click a
          node to see what it is; clicking a category lists the entities that claim it. The accessible list below the
          graph carries the same data as a table, because a visualisation is not the only way to read this.
        </p>
        <h2>What the Atlas does not claim</h2>
        <p>
          A shared category is not a similarity score and not a recommendation. Two agents in the same category are
          simply two records that both list it. The Atlas makes no ranking, no capability inference and no maturity
          judgement — those need evidence this catalog does not hold.
        </p>
      </section>
    </div>
  );
}
