import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { PromptWorkspace } from "@/components/PromptWorkspace";
import { promptTemplateCategories, promptTemplates, WORKSPACE_STORAGE_KEY } from "@/lib/ultimate/prompt-studio";

const description =
  "The prompt workspace, extended with template categories and import/export — same templates, same browser storage.";

export const metadata: Metadata = withSocialMetadata({
  title: "Prompt Studio — templates, drafts and export",
  description,
  alternates: { canonical: "/prompt-studio" }
});

export default function PromptStudioPage() {
  const categories = promptTemplateCategories();

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Prompt Studio</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · Prompt Studio</p>
        <h1>Prompt Studio</h1>
        <p className="lead">
          The same prompt workspace you already use, with its {promptTemplates.length} templates grouped by category.
          Drafts stay in this browser — the existing workspace key is unchanged, so nothing is lost.
        </p>
        <div className="metricStrip">
          <span>{promptTemplates.length} templates</span>
          <span>{categories.length} categories</span>
          <span>Storage key <code>{WORKSPACE_STORAGE_KEY}</code></span>
        </div>
      </section>

      <PromptWorkspace templates={promptTemplates} />

      <section>
        <h2>Template categories</h2>
        <table>
          <thead><tr><th scope="col">Category</th><th scope="col">Templates</th></tr></thead>
          <tbody>
            {categories.map((row) => (
              <tr key={row.category}><th scope="row">{row.category}</th><td>{row.count}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="prose">
        <h2>What was preserved</h2>
        <p>
          The <Link href="/workspace">original workspace</Link> and its storage key{" "}
          <code>{WORKSPACE_STORAGE_KEY}</code> are untouched, so any draft you saved before is still there. Prompt
          Studio adds the category view and keeps the copy-to-clipboard behaviour exactly as it was.
        </p>
      </section>
    </div>
  );
}
