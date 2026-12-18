import { discoveryDocs, docMarkdown, findDoc } from "@/lib/discovery-docs";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() { return discoveryDocs.map(({ slug }) => ({ slug })); }

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const doc = findDoc((await params).slug);
  if (!doc) return new Response(null, { status: 404 });
  return new Response(docMarkdown(doc), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
