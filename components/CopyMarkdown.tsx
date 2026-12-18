"use client";

import { useState } from "react";

export function CopyMarkdown({ markdown }: { markdown: string }) {
  const [status, setStatus] = useState("");
  return <>
    <button className="button" type="button" onClick={async () => {
      try {
        await navigator.clipboard.writeText(markdown);
        setStatus("Markdown copied.");
      } catch {
        setStatus("Open the raw Markdown link to select and copy the text.");
      }
    }}>Copy Markdown</button>
    <span role="status" className="muted">{status}</span>
  </>;
}
