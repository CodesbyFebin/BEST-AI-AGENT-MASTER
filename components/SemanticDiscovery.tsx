"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { rankBm25 } from "@/lib/ultimate/bm25";
import type { DiscoveryDoc } from "@/lib/ultimate/discovery";

export function SemanticDiscovery({ docs }: { docs: DiscoveryDoc[] }) {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");

  const byId = useMemo(() => new Map(docs.map((doc) => [doc.id, doc])), [docs]);

  const results = useMemo(() => {
    if (!submitted.trim()) return [];
    return rankBm25(
      docs.map((doc) => ({ id: doc.id, text: doc.text })),
      submitted,
      12
    )
      .map((hit) => ({ hit, doc: byId.get(hit.id) }))
      .filter((entry): entry is { hit: { id: string; score: number }; doc: DiscoveryDoc } => Boolean(entry.doc));
  }, [docs, submitted, byId]);

  return (
    <div className="atlasSection">
      <form
        className="atlasControls"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(query);
        }}
      >
        <label>
          <span>Describe what you need</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. open-source coding agent for local use"
          />
        </label>
        <button type="submit" className="button buttonPrimary">Search the catalog</button>
      </form>

      <p className="atlasResultsCaption">
        {docs.length} public records · lexical BM25 ranking with intent expansion · computed in your browser
      </p>

      {submitted && !results.length ? (
        <p>No public record matched. Try a broader term, or use the full <Link href="/search">site search</Link>.</p>
      ) : null}

      <ol className="atlasResults">
        {results.map(({ hit, doc }) => (
          <li key={doc.id} className="atlasResult">
            <p className="eyebrow">
              {doc.type} · score {hit.score.toFixed(2)} · {doc.evidenceCount} evidence receipt
              {doc.evidenceCount === 1 ? "" : "s"}
            </p>
            <h3><Link href={doc.path}>{doc.name}</Link></h3>
            <p>{doc.summary}</p>
            <p className="atlasResultsCaption">{doc.developer} · {doc.categories.join(", ")}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
