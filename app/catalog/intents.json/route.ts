import { rawDocPath } from "@/lib/discovery-docs";
import { absolute } from "@/lib/site";

export const dynamic = "force-static";
export function GET() {
  return Response.json({ version: 1, intents: [{
    id: "workspace.prepare-prompt",
    execution: "browser-local",
    transaction_schema: null,
    signers: [],
    summary: "Assemble an editable prompt from a workspace template. The browser makes no model or transaction call.",
    ui_url: absolute("/workspace"),
    markdown_url: absolute(rawDocPath("prepare-a-prompt")),
    input_schema: {
      type: "object",
      required: ["templateId", "task"],
      additionalProperties: false,
      properties: {
        templateId: { type: "string", minLength: 1 },
        task: { type: "string", minLength: 1, maxLength: 6000 }
      }
    }
  }] });
}
