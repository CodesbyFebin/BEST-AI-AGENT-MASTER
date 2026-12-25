import { buildProofRegistry } from "@/lib/ultimate/proof";
import signatureData from "@/data/proof-signature.json";

export const dynamic = "force-static";

export async function GET() {
  const registry = buildProofRegistry();
  return Response.json({ ...registry, signature: signatureData });
}
