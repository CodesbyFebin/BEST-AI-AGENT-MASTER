"use client";

import { useState } from "react";
import Link from "next/link";
import type { CompareProEntry } from "@/lib/ultimate/compare-pro";

export function CompareMatrix({ entries }: { entries: CompareProEntry[] }) {
  const [activeSlug, setActiveSlug] = useState(entries[0]?.slug ?? "");
  const [onlyRecorded, setOnlyRecorded] = useState(false);

  const active = entries.find((entry) => entry.slug === activeSlug) ?? entries[0] ?? null;

  if (!active) return <p>No evidence-ready comparison is published yet.</p>;

  const rows = onlyRecorded ? active.fields.filter((field) => field.recorded) : active.fields;

  return (
    <div className="atlasSection">
      <div className="atlasControls">
        <label>
          <span>Comparison</span>
          <select value={activeSlug} onChange={(event) => setActiveSlug(event.target.value)}>
            {entries.map((entry) => (
              <option key={entry.slug} value={entry.slug}>{entry.title}</option>
            ))}
          </select>
        </label>
        <label>
          <span>
            <input
              type="checkbox"
              checked={onlyRecorded}
              onChange={(event) => setOnlyRecorded(event.target.checked)}
            />{" "}
            Hide fields with no recorded value
          </span>
        </label>
      </div>

      <h3>{active.title}</h3>
      <p className="atlasResultsCaption">
        {Math.round(active.coverage * 100)}% of the listed fields have a recorded value on at least one side.
      </p>

      <table>
        <thead>
          <tr>
            <th scope="col">Field</th>
            <th scope="col"><Link href={active.a.path}>{active.a.name}</Link></th>
            <th scope="col"><Link href={active.b.path}>{active.b.name}</Link></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((field) => (
            <tr key={field.field}>
              <th scope="row">{field.field}</th>
              <td>{field.a}</td>
              <td>{field.b}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {!rows.length ? <p>Every field is unrecorded on both sides, so there is nothing to show.</p> : null}

      {active.notes.length ? (
        <>
          <h4>Comparison notes</h4>
          <ul>
            {active.notes.map((note) => <li key={note}>{note}</li>)}
          </ul>
        </>
      ) : null}
    </div>
  );
}
