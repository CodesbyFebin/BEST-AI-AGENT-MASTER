import { rawDocPath } from "@/lib/discovery-docs";
import { absolute } from "@/lib/site";

export const dynamic = "force-static";
export function GET() {
  return Response.json({ version: 1, codes: [
    { code: "ROUTE_NOT_FOUND", http_status: 404, chain: null, remediation: "Check the requested path against the public reads manifest." },
    { code: "ORIGIN_UNAVAILABLE", http_status: 503, chain: null, remediation: "Retry with backoff and check the deployment if the problem persists." }
  ].map(error => ({ ...error, markdown_url: absolute(rawDocPath("use-public-feeds")) })), chain_errors: [] });
}
