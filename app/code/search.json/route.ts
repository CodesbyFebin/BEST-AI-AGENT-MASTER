import { publicCode } from "@/lib/public-code";

export const revalidate = false;
export function GET(request: Request) {
  const isPages = process.env.GITHUB_PAGES_STATIC === "1";
  const query = isPages ? "" : (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 160);
  const results = publicCode.filter(file => `${file.path} ${file.summary}`.toLowerCase().includes(query));
  return Response.json({ query, query_supported: !isPages, count: results.length, results });
}
