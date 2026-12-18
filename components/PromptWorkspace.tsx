"use client";

import { useSyncExternalStore, useState } from "react";
import type { FormEvent } from "react";

type Template = { id: string; name: string; category: string; example: string; checklist: string[] };
type Draft = { id: string; name: string; prompt: string };
const storageKey = "bestaiagent.workspace.v1";
const changed = "bestaiagent-workspace-change";

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(changed, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(changed, update);
  };
}

function readStorage() {
  try {
    return localStorage.getItem(storageKey) ?? "[]";
  } catch {
    return "[]";
  }
}

function readDrafts(snapshot: string): Draft[] {
  try {
    const value: unknown = JSON.parse(snapshot);
    return Array.isArray(value) ? value.filter((entry): entry is Draft =>
      entry && typeof entry.id === "string" && typeof entry.name === "string" && typeof entry.prompt === "string"
    ) : [];
  } catch {
    return [];
  }
}

export function PromptWorkspace({ templates }: { templates: Template[] }) {
  const [selected, setSelected] = useState(templates[0].id);
  const [request, setRequest] = useState("");
  const [prompt, setPrompt] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const snapshot = useSyncExternalStore(subscribe, readStorage, () => "[]");
  const drafts = readDrafts(snapshot);
  const template = templates.find(entry => entry.id === selected) ?? templates[0];
  const categories = [...new Set(templates.map(entry => entry.category))];

  function updateRequest(value: string) {
    setRequest(value);
    setPrompt(null);
    setStatus("");
  }

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!request.trim()) return;
    setPrompt([
      `Take the role of ${template.name}.`,
      "Task: " + request.trim(),
      "Check the result for:",
      ...template.checklist.map(item => "- " + item),
      "Ask for missing information before assuming it."
    ].join("\n"));
    setStatus("Prompt prepared.");
  }

  function updateDrafts(update: (current: Draft[]) => Draft[], message: string) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(update(readDrafts(readStorage()))));
      window.dispatchEvent(new Event(changed));
      setStatus(message);
    } catch {
      setStatus("Browser storage is unavailable. Copy your prompt to keep it.");
    }
  }

  async function copy() {
    if (!prompt) return;
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus("Prompt copied.");
    } catch {
      setStatus("Clipboard unavailable. Select the prompt and copy it manually.");
    }
  }

  return <div className="promptWorkspace">
    <form className="evidence" onSubmit={prepare}>
      <h2>Choose a workflow</h2>
      <label htmlFor="workflow">Template</label>
      <select id="workflow" value={selected} onChange={event => {
        setSelected(event.target.value);
        updateRequest("");
      }}>
        {categories.map(category => <optgroup key={category} label={category}>
          {templates.filter(entry => entry.category === category).map(entry =>
            <option key={entry.id} value={entry.id}>{entry.name}</option>
          )}
        </optgroup>)}
      </select>
      <label htmlFor="prompt-task">Your task</label>
      <textarea id="prompt-task" rows={6} value={request} maxLength={6000} required onChange={event => updateRequest(event.target.value)} />
      <div className="ctaRow">
        <button type="button" className="button" onClick={() => updateRequest(template.example)}>Use example</button>
        <button type="submit" className="button buttonPrimary" disabled={!request.trim()}>Build prompt</button>
      </div>
    </form>
    <section className="evidence">
      <h2>Prepared prompt</h2>
      {prompt !== null ? <>
        <textarea aria-label="Prepared prompt" rows={10} value={prompt} maxLength={8000} onChange={event => setPrompt(event.target.value)} />
        <div className="ctaRow">
          <button className="button" type="button" disabled={!prompt.trim()} onClick={copy}>Copy prompt</button>
          <button className="button" type="button" disabled={!prompt.trim()} onClick={() => updateDrafts(current =>
            [{ id: crypto.randomUUID(), name: template.name, prompt }, ...current].slice(0, 30),
            "Prompt saved in this browser."
          )}>Save prompt</button>
        </div>
      </> : <p className="muted">Your prompt will appear here.</p>}
      <p role="status">{status}</p>
    </section>
    <section className="evidence workspaceHistory">
      <h2>Saved prompts</h2>
      {drafts.length === 0 && <p className="muted">No saved prompts on this browser.</p>}
      {drafts.map(draft => <details key={draft.id}>
        <summary>{draft.name}</summary>
        <pre>{draft.prompt}</pre>
        <button className="button" type="button" onClick={() => updateDrafts(current =>
          current.filter(entry => entry.id !== draft.id), "Saved prompt deleted."
        )}>Delete saved prompt</button>
      </details>)}
    </section>
  </div>;
}
