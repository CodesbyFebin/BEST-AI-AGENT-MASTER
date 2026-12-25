import { getPublicCatalogStats } from "@/lib/catalog";
import { API_ENDPOINTS, API_VERSION } from "@/lib/ultimate/platform";
import { ULTIMATE_MODULES } from "@/lib/ultimate/registry";

export const dynamic = "force-static";

export async function GET() {
  return Response.json({
    version: API_VERSION,
    name: "BestAIAgent.in public catalog API",
    generatedFrom: "public-catalog",
    endpoints: API_ENDPOINTS,
    counts: getPublicCatalogStats(),
    modules: ULTIMATE_MODULES.map((module) => ({
      id: module.id,
      name: module.name,
      route: module.route,
      state: module.state
    }))
  });
}
