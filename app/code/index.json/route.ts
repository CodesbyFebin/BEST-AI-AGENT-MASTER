import { publicCode } from "@/lib/public-code";

export const dynamic = "force-static";
export function GET() { return Response.json({ version: 1, files: publicCode }); }
