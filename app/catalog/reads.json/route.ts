import { rawDocPath } from "@/lib/discovery-docs";
import { absolute } from "@/lib/site";

export const dynamic = "force-static";
export function GET() {
  return Response.json({ version: 1, reads: [
    { id: "catalog.list", path: "/catalog.json", query_parameters: [], docs: "Published evidence-gated entities and comparisons." },
    { id: "directory.search-index", path: "/search-index.json", query_parameters: [], docs: "Static search index. Filter results in your client." },
    { id: "code.search", path: "/code/search.json", query_parameters: [{ name: "q", type: "string", maxLength: 160, optional: true }], docs: "Filters the allowlisted code index on Node.js. GitHub Pages serves the unfiltered index." }
  ].map(({ path, ...read }) => ({
    ...read, method: "GET", url: absolute(path), markdown_url: absolute(rawDocPath("use-public-feeds"))
  })) });
}
