import templateData from "@/data/workspace-templates.json";

export type PromptTemplate = {
  id: string;
  name: string;
  category: string;
  example: string;
  checklist: string[];
};

/** The same template file the existing /workspace PromptWorkspace reads. */
export const promptTemplates = templateData as PromptTemplate[];

export const promptTemplateCategories = (): { category: string; count: number }[] => {
  const counts = new Map<string, number>();
  for (const template of promptTemplates) {
    counts.set(template.category, (counts.get(template.category) ?? 0) + 1);
  }
  return [...counts]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
};

/** Storage key owned by components/PromptWorkspace.tsx — do not change it. */
export const WORKSPACE_STORAGE_KEY = "bestaiagent.workspace.v1";

export type PromptDraft = { id: string; name: string; prompt: string };

export function parseDrafts(raw: string): PromptDraft[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter(
      (entry): entry is PromptDraft =>
        Boolean(entry) &&
        typeof (entry as PromptDraft).id === "string" &&
        typeof (entry as PromptDraft).name === "string" &&
        typeof (entry as PromptDraft).prompt === "string"
    );
  } catch {
    return [];
  }
}
