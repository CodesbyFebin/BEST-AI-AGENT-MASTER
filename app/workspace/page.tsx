import { withSocialMetadata } from "@/lib/social-metadata";
import type { Metadata } from "next";
import { PromptWorkspace } from "@/components/PromptWorkspace";
import templates from "@/data/workspace-templates.json";

const description = "Build editable prompts from practical workflow templates for your chosen AI tool.";
export const metadata: Metadata = withSocialMetadata({
  title: "Prompt workspace",
  description,
  alternates: { canonical: "/workspace" },
  openGraph: { title: "Prompt workspace", description, url: "/workspace" }
});

export default function WorkspacePage() {
  return <div className="shell detail">
    <header className="detailHero">
      <h1>Prompt workspace</h1>
      <p className="lead">Prepare reusable prompts with {templates.length} workflow templates. Copy them to your chosen AI tool or save them in this browser.</p>
    </header>
    <PromptWorkspace templates={templates} />
  </div>;
}
