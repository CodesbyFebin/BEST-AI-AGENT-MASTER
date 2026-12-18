"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import type { getSearchIndex } from "@/lib/search-index";

type SearchIndex = ReturnType<typeof getSearchIndex>;
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function SearchBox({ showQueryFromUrl = false }: { showQueryFromUrl?: boolean }) {
  const inputId = useId();
  const [q, setQ] = useState("");
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const query = q.trim().toLowerCase();
  const active = query.length >= 2;

  useEffect(() => {
    if (showQueryFromUrl) {
      const timer = window.setTimeout(() => {
        setQ(new URLSearchParams(window.location.search).get("q")?.slice(0, 160) ?? "");
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [showQueryFromUrl]);

  useEffect(() => {
    if (!active || index) return;
    const controller = new AbortController();
    fetch(`${basePath}/search-index.json`, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Search index unavailable");
        return response.json() as Promise<SearchIndex>;
      })
      .then(data => {
        if (!controller.signal.aborted) setIndex(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Search is temporarily unavailable.");
      });
    return () => controller.abort();
  }, [active, index, retry]);

  const results = active && index ? index.results.filter(result =>
    `${result.name} ${result.type} ${result.summary} ${result.keywords}`.toLowerCase().includes(query)
  ).slice(0, 50) : [];

  return (
    <form className="searchWidget" role="search" action={`${basePath}/search/`}>
      <label htmlFor={inputId}>Search the authority graph</label>
      <input
        id={inputId}
        name="q"
        type="search"
        value={q}
        maxLength={160}
        onChange={event => {
          const next = event.target.value;
          if (next.trim().length < 2) setError("");
          setQ(next);
        }}
        placeholder="Cursor pricing, MCP, OpenHands, Sarvam, LangGraph…"
        autoComplete="off"
      />
      <p className="muted" role="status">{active
        ? error || (index ? `${results.length} result(s)` : "Searching…")
        : "Search verified entities and reviewed authority guides."}</p>
      {active && error && <button className="button" type="button" onClick={() => {
        setError("");
        setRetry(attempt => attempt + 1);
      }}>Retry search</button>}
      <div className="searchResults">
        {results.map(result => <Link key={result.id} href={result.url}>
          <strong>{result.name}</strong>
          <span>{result.type} · {result.verification}</span>
          <small>{result.summary}</small>
        </Link>)}
      </div>
    </form>
  );
}
