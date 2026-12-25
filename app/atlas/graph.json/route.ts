import { buildAtlasGraph } from "@/lib/ultimate/atlas";

export const dynamic = "force-static";

export async function GET() {
  const graph = buildAtlasGraph();
  return Response.json({ schemaVersion: 1, ...graph });
}
