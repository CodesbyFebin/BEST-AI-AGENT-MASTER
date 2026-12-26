/**
 * Pure lexical ranking used by Semantic Discovery. No imports, so this module
 * is safe to ship to the browser.
 *
 * This is BM25 over tokenised text plus a small hand-written intent expansion
 * map. It is not a vector model and it does not pretend to be one: the page
 * that uses it says exactly this.
 */

export const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "of", "for", "to", "in", "on", "with", "is", "are",
  "what", "which", "how", "best", "ai", "agent", "agents", "tools", "tool", "use",
  "using", "can", "do", "does", "my", "me", "i", "that", "this", "it", "be", "by"
]);

/** Intent expansion: a query term adds these terms at reduced weight. */
export const SYNONYMS: Record<string, string[]> = {
  cheap: ["pricing", "free", "cost"],
  cost: ["pricing", "cheap", "free"],
  pricing: ["cost", "free", "cheap"],
  free: ["open-source", "license", "apache"],
  "open-source": ["license", "apache", "mit", "repository"],
  opensource: ["open-source", "license", "apache"],
  indian: ["india", "indic", "indiaFocus"],
  india: ["indic", "indiaFocus"],
  indic: ["india", "languageCount"],
  voice: ["speech", "audio", "tts", "asr"],
  speech: ["voice", "tts", "asr"],
  coding: ["code", "software-engineering", "developer"],
  code: ["coding", "software-engineering"],
  local: ["offline", "self-hosted", "localArtifacts"],
  privacy: ["local", "offline"],
  memory: ["knowledge", "rag", "vector"],
  rag: ["retrieval", "knowledge", "vector"],
  search: ["retrieval", "research"],
  browser: ["web", "automation"],
  workflow: ["automation", "orchestration"],
  orchestration: ["workflow", "automation"],
  small: ["parameters", "lightweight"],
  licence: ["license"]
};

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#._-]+/g, " ")
    .split(" ")
    .map((token) => token.replace(/^[._-]+|[._-]+$/g, ""))
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

export type Bm25Document = { id: string; text: string };
export type Bm25Hit = { id: string; score: number };

export function rankBm25(documents: Bm25Document[], query: string, limit = 20): Bm25Hit[] {
  const queryTerms = tokenize(query);
  if (!queryTerms.length) return [];

  const expanded = new Map<string, number>();
  for (const term of queryTerms) {
    expanded.set(term, Math.max(expanded.get(term) ?? 0, 1));
    for (const synonym of SYNONYMS[term] ?? []) {
      expanded.set(synonym, Math.max(expanded.get(synonym) ?? 0, 0.45));
    }
  }

  const tokenised = documents.map((document) => ({
    id: document.id,
    tokens: tokenize(document.text)
  }));

  const averageLength =
    tokenised.reduce((sum, document) => sum + document.tokens.length, 0) / Math.max(tokenised.length, 1);

  const documentFrequency = new Map<string, number>();
  for (const document of tokenised) {
    const seen = new Set(document.tokens);
    for (const term of expanded.keys()) {
      if (seen.has(term)) documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
    }
  }

  const k1 = 1.5;
  const b = 0.75;
  const total = tokenised.length;

  const hits: Bm25Hit[] = tokenised.map((document) => {
    const frequencies = new Map<string, number>();
    for (const token of document.tokens) frequencies.set(token, (frequencies.get(token) ?? 0) + 1);

    let score = 0;
    for (const [term, weight] of expanded) {
      const frequency = frequencies.get(term) ?? 0;
      if (!frequency) continue;
      const df = documentFrequency.get(term) ?? 0;
      const idf = Math.log(1 + (total - df + 0.5) / (df + 0.5));
      const lengthNorm = 1 - b + (b * document.tokens.length) / Math.max(averageLength, 1);
      score += weight * idf * ((frequency * (k1 + 1)) / (frequency + k1 * lengthNorm));
    }
    return { id: document.id, score };
  });

  return hits
    .filter((hit) => hit.score > 0)
    .sort((a, b2) => b2.score - a.score || a.id.localeCompare(b2.id))
    .slice(0, limit);
}
