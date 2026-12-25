import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { buildDiscoveryCorpus } from "@/lib/ultimate/discovery";
import { SemanticDiscovery } from "@/components/SemanticDiscovery";

const description =
  "Evidence-backed discovery over the public catalog: rank entities for a plain-language query, with the evidence count beside every result.";

export const metadata: Metadata = withSocialMetadata({
  title: "Semantic Discovery — evidence-backed catalog search",
  description,
  alternates: { canonical: "/discovery" }
});

export default function DiscoveryPage() {
  const docs = buildDiscoveryCorpus();

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Semantic Discovery</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · Semantic Discovery</p>
        <h1>Semantic Discovery</h1>
        <p className="lead">
          Describe what you need in plain language. Ranking runs in your browser over the {docs.length} public
          verified records, and every result shows how many evidence receipts back it.
        </p>
      </section>

      <SemanticDiscovery docs={docs} />

      <section className="prose">
        <h2>What the ranking actually is</h2>
        <p>
          BM25 — a standard lexical relevance score — over tokenised names, categories, summaries and recorded facts,
          with a small hand-written intent map that widens a term like &quot;cheap&quot; to pricing and licence words.
          There is no embedding model and no vector index, so it is called what it is rather than &quot;semantic
          search&quot;.
        </p>
        <p>
          It runs entirely in the browser: the corpus is the same public catalog every other page reads. A record that
          has not passed the evidence gate is not in it and cannot be returned.
        </p>
        <h2>What a result does and does not mean</h2>
        <p>
          A high score means the record&apos;s own text matches your words. It is not a quality rating, not a
          recommendation, and not a claim that the entity is good at the task you described. The evidence count is the
          number of receipts behind the record — read them on the entity page before relying on anything.
        </p>
      </section>
    </div>
  );
}
