/**
 * Agent Studio's data model. Pure functions, no imports — the component that
 * uses it runs in the browser.
 *
 * What "execution" means here is stated once and not blurred: Studio validates
 * a workflow against the verified catalog and emits a deterministic run plan.
 * It does not call a model, and no step is marked as having run.
 */

export type StudioKind = "agent" | "model" | "mcp-server" | "framework";

export type StudioCatalogItem = {
  id: string;
  name: string;
  type: string;
  path: string;
  evidenceCount: number;
};

export type WorkflowStep = {
  id: string;
  kind: StudioKind;
  ref: string;
};

export type Workflow = {
  schemaVersion: 1;
  id: string;
  name: string;
  goal: string;
  steps: WorkflowStep[];
  createdAt: string;
};

export type ValidationResult = {
  ok: boolean;
  errors: string[];
  warnings: string[];
};

export type RunPlanStep = {
  order: number;
  kind: StudioKind;
  ref: string;
  name: string;
  path: string;
  evidenceCount: number;
};

export type RunPlan = {
  workflowId: string;
  workflowName: string;
  goal: string;
  steps: RunPlanStep[];
  statement: string;
};

export const STUDIO_KINDS: StudioKind[] = ["agent", "model", "mcp-server", "framework"];

export function validateWorkflow(workflow: Workflow, catalog: StudioCatalogItem[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!workflow.name.trim()) errors.push("Workflow needs a name.");
  if (!workflow.steps.length) errors.push("Workflow needs at least one step.");

  const seenStepIds = new Set<string>();
  const seenRefs = new Set<string>();

  workflow.steps.forEach((step, index) => {
    const position = index + 1;
    if (!step.id) errors.push(`Step ${position} has no id.`);
    if (seenStepIds.has(step.id)) errors.push(`Step ${position} repeats step id "${step.id}".`);
    seenStepIds.add(step.id);

    const item = catalog.find((candidate) => candidate.id === step.ref);
    if (!item) {
      errors.push(`Step ${position} references "${step.ref}", which is not a public verified record.`);
      return;
    }
    if (item.type !== step.kind) {
      errors.push(`Step ${position} says "${step.kind}" but "${step.ref}" is a ${item.type}.`);
    }
    if (seenRefs.has(step.ref)) warnings.push(`Step ${position} repeats "${step.ref}".`);
    seenRefs.add(step.ref);
  });

  return { ok: errors.length === 0, errors, warnings };
}

export function buildRunPlan(workflow: Workflow, catalog: StudioCatalogItem[]): RunPlan {
  const steps: RunPlanStep[] = workflow.steps.map((step, index) => {
    const item = catalog.find((candidate) => candidate.id === step.ref);
    return {
      order: index + 1,
      kind: step.kind,
      ref: step.ref,
      name: item?.name ?? step.ref,
      path: item?.path ?? "",
      evidenceCount: item?.evidenceCount ?? 0
    };
  });

  return {
    workflowId: workflow.id,
    workflowName: workflow.name,
    goal: workflow.goal,
    steps,
    statement:
      "This is a run plan. Every step resolves to a public catalog record with its evidence count. " +
      "Nothing was executed: Studio runs entirely in the browser and makes no model call."
  };
}

export function parseWorkflow(input: string): { workflow: Workflow | null; error: string | null } {
  try {
    const value: unknown = JSON.parse(input);
    if (!value || typeof value !== "object") return { workflow: null, error: "Workflow must be a JSON object." };
    const candidate = value as Partial<Workflow>;
    if (typeof candidate.name !== "string" || !Array.isArray(candidate.steps)) {
      return { workflow: null, error: "Workflow needs a name and a steps array." };
    }
    const steps: WorkflowStep[] = [];
    for (const raw of candidate.steps) {
      if (!raw || typeof raw !== "object") return { workflow: null, error: "Each step must be an object." };
      const step = raw as Partial<WorkflowStep>;
      if (typeof step.id !== "string" || typeof step.ref !== "string") {
        return { workflow: null, error: "Each step needs a string id and ref." };
      }
      if (!STUDIO_KINDS.includes(step.kind as StudioKind)) {
        return { workflow: null, error: `Unknown step kind: ${String(step.kind)}` };
      }
      steps.push({ id: step.id, kind: step.kind as StudioKind, ref: step.ref });
    }
    return {
      workflow: {
        schemaVersion: 1,
        id: typeof candidate.id === "string" ? candidate.id : `wf-${Date.now()}`,
        name: candidate.name,
        goal: typeof candidate.goal === "string" ? candidate.goal : "",
        steps,
        createdAt: typeof candidate.createdAt === "string" ? candidate.createdAt : new Date().toISOString()
      },
      error: null
    };
  } catch (error) {
    return { workflow: null, error: error instanceof Error ? error.message : "Could not parse JSON." };
  }
}
