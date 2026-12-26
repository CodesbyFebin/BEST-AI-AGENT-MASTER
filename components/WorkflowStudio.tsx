"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  STUDIO_KINDS,
  buildRunPlan,
  parseWorkflow,
  validateWorkflow,
  type RunPlan,
  type StudioCatalogItem,
  type StudioKind,
  type Workflow,
  type WorkflowStep
} from "@/lib/ultimate/studio";

const storageKey = "bestaiagent.studio.v1";

const subscribe = (update: () => void) => {
  window.addEventListener("storage", update);
  return () => window.removeEventListener("storage", update);
};

const readStorage = () => {
  try {
    return localStorage.getItem(storageKey) ?? "";
  } catch {
    return "";
  }
};

const serverSnapshot = () => "";

function writeStorage(workflow: Workflow) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(workflow));
  } catch {
    /* storage unavailable — the workflow still works in memory */
  }
}

function emptyWorkflow(): Workflow {
  return {
    schemaVersion: 1,
    id: "wf-draft",
    name: "",
    goal: "",
    steps: [],
    createdAt: new Date().toISOString()
  };
}

export function WorkflowStudio({ catalog }: { catalog: StudioCatalogItem[] }) {
  const stored = useSyncExternalStore(subscribe, readStorage, serverSnapshot);
  const [draft, setDraft] = useState<Workflow | null>(null);
  const [kind, setKind] = useState<StudioKind>("agent");
  const [ref, setRef] = useState("");
  const [plan, setPlan] = useState<RunPlan | null>(null);
  const [importText, setImportText] = useState("");
  const [message, setMessage] = useState("");

  const storedWorkflow = useMemo(
    () => (stored ? parseWorkflow(stored).workflow : null),
    [stored]
  );
  const fallback = useMemo(() => emptyWorkflow(), []);
  const workflow = draft ?? storedWorkflow ?? fallback;

  const setWorkflow = (next: Workflow) => {
    setDraft(next);
    writeStorage(next);
    setPlan(null);
  };

  const options = useMemo(
    () => catalog.filter((item) => item.type === kind).sort((a, b) => a.name.localeCompare(b.name)),
    [catalog, kind]
  );

  const validation = useMemo(() => validateWorkflow(workflow, catalog), [workflow, catalog]);

  function addStep() {
    const chosen = ref || options[0]?.id;
    if (!chosen) return;
    const step: WorkflowStep = { id: `step-${workflow.steps.length + 1}`, kind, ref: chosen };
    setWorkflow({ ...workflow, steps: [...workflow.steps, step] });
    setPlan(null);
  }

  function removeStep(id: string) {
    setWorkflow({ ...workflow, steps: workflow.steps.filter((step) => step.id !== id) });
    setPlan(null);
  }

  return (
    <div className="atlasSection">
      <div className="atlasControls">
        <label>
          <span>Workflow name</span>
          <input value={workflow.name} onChange={(event) => setWorkflow({ ...workflow, name: event.target.value })} />
        </label>
        <label>
          <span>Goal</span>
          <input value={workflow.goal} onChange={(event) => setWorkflow({ ...workflow, goal: event.target.value })} />
        </label>
      </div>

      <div className="atlasControls">
        <label>
          <span>Step kind</span>
          <select value={kind} onChange={(event) => { setKind(event.target.value as StudioKind); setRef(""); }}>
            {STUDIO_KINDS.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label>
          <span>Catalog record</span>
          <select value={ref} onChange={(event) => setRef(event.target.value)}>
            {options.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
        <button type="button" className="button" onClick={addStep}>Add step</button>
      </div>

      {workflow.steps.length ? (
        <ol>
          {workflow.steps.map((step) => {
            const item = catalog.find((candidate) => candidate.id === step.ref);
            return (
              <li key={step.id}>
                <strong>{step.kind}</strong> — {item ? <Link href={item.path}>{item.name}</Link> : step.ref}{" "}
                <button type="button" className="button" onClick={() => removeStep(step.id)}>Remove</button>
              </li>
            );
          })}
        </ol>
      ) : (
        <p>No steps yet. Add one to begin.</p>
      )}

      <p role="status">
        {validation.ok
          ? `Valid workflow: ${workflow.steps.length} step(s) resolve to public verified records.`
          : validation.errors.join(" ")}
        {validation.warnings.length ? ` ${validation.warnings.join(" ")}` : ""}
      </p>

      <div className="atlasControls">
        <button
          type="button"
          className="button buttonPrimary"
          disabled={!validation.ok}
          onClick={() => setPlan(buildRunPlan(workflow, catalog))}
        >
          Generate run plan
        </button>
        <button
          type="button"
          className="button"
          onClick={() => { setImportText(JSON.stringify(workflow, null, 2)); setMessage("Workflow JSON loaded below."); }}
        >
          Show export JSON
        </button>
      </div>

      {plan ? (
        <div className="atlasDetail">
          <h3>Run plan — {plan.workflowName}</h3>
          <p>{plan.statement}</p>
          <ol>
            {plan.steps.map((step) => (
              <li key={`${step.order}-${step.ref}`}>
                {step.kind}: {step.path ? <Link href={step.path}>{step.name}</Link> : step.name} · {step.evidenceCount} evidence receipt(s)
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <label>
        <span>Import / export JSON</span>
        <textarea
          rows={8}
          value={importText}
          onChange={(event) => setImportText(event.target.value)}
          placeholder="Paste a workflow JSON object here, then import."
        />
      </label>
      <button
        type="button"
        className="button"
        onClick={() => {
          const parsed = parseWorkflow(importText);
          if (parsed.workflow) {
            setWorkflow(parsed.workflow);
            setPlan(null);
            setMessage("Workflow imported.");
          } else {
            setMessage(`Import failed: ${parsed.error}`);
          }
        }}
      >
        Import JSON
      </button>
      {message ? <p role="status">{message}</p> : null}
    </div>
  );
}
