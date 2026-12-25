import { getPublicEntityPath, publicEntities } from "@/lib/catalog";
import { API_VERSION } from "@/lib/ultimate/platform";

export const dynamic = "force-static";

export async function GET() {
  const entities = publicEntities.map((entity) => ({
    ...entity,
    path: getPublicEntityPath(entity)
  }));
  return Response.json({ version: API_VERSION, count: entities.length, entities });
}
