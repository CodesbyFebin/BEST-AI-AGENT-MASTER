"use client";

import { useMemo, useState } from "react";
import { serializeCanonical, type CanonicalizationId } from "@/lib/ultimate/canonicalization";

export type ProofVerifierRecord = {
  evidenceId: string;
  entityId: string;
  recordedHash: string;
  recomputedHash: string;
  reproduces: boolean;
  canonicalization: CanonicalizationId | null;
  snapshot: unknown;
};

export type ProofSignature = {
  algorithm: "ed25519";
  keyId: string;
  publicKey: string;
  signature: string;
  digest: string;
  signedAt: string;
};

const bytesToHex = (bytes: Uint8Array) =>
  [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return `sha256:${bytesToHex(new Uint8Array(digest))}`;
}

function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function ProofVerifier({
  records,
  digest,
  signature
}: {
  records: ProofVerifierRecord[];
  digest: string;
  signature: ProofSignature | null;
}) {
  const [selectedId, setSelectedId] = useState(records[0]?.evidenceId ?? "");
  const [hashResult, setHashResult] = useState<string>("");
  const [signatureResult, setSignatureResult] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const selected = useMemo(
    () => records.find((record) => record.evidenceId === selectedId) ?? records[0] ?? null,
    [records, selectedId]
  );

  async function recompute() {
    if (!selected) return;
    setBusy(true);
    try {
      const version = selected.canonicalization ?? "js-sorted-compact-v1";
      const canonical = serializeCanonical(version, selected.snapshot);
      const computed = await sha256Hex(canonical);
      setHashResult(
        computed === selected.recordedHash
          ? `Reproduces under ${version}. Recomputed ${computed} matches the recorded receipt.`
          : `Does not reproduce under ${version}. Recorded ${selected.recordedHash}; recomputed ${computed}.`
      );
    } catch (error) {
      setHashResult(`Could not compute: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setBusy(false);
    }
  }

  async function verifySignature() {
    if (!signature) return;
    setBusy(true);
    try {
      const key = await crypto.subtle.importKey(
        "raw",
        base64ToBytes(signature.publicKey),
        { name: "Ed25519" },
        false,
        ["verify"]
      );
      const ok = await crypto.subtle.verify(
        "Ed25519",
        key,
        base64ToBytes(signature.signature),
        new TextEncoder().encode(digest)
      );
      setSignatureResult(
        ok
          ? "Signature is valid for the current registry digest."
          : "Signature does NOT match the current registry digest — the registry changed after signing."
      );
    } catch (error) {
      setSignatureResult(
        `This browser could not run Ed25519 verification: ${error instanceof Error ? error.message : String(error)}. ` +
          "Use scripts/proof-sign.mjs --verify instead."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="atlasSection">
      <div className="atlasControls">
        <label>
          <span>Pick an evidence receipt</span>
          <select value={selectedId} onChange={(event) => { setSelectedId(event.target.value); setHashResult(""); }}>
            {records.map((record) => (
              <option key={record.evidenceId} value={record.evidenceId}>
                {record.evidenceId} — {record.reproduces ? "reproduces" : "does not reproduce"}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="button buttonPrimary" onClick={recompute} disabled={busy || !selected}>
          Recompute SHA-256 in this browser
        </button>
      </div>

      {selected ? (
        <pre className="atlasCostOutput" style={{ whiteSpace: "pre-wrap" }}>
          {serializeCanonical(selected.canonicalization ?? "js-sorted-compact-v1", selected.snapshot)}
        </pre>
      ) : null}

      {hashResult ? <p role="status">{hashResult}</p> : null}

      <div className="atlasSection">
        <h3>Ed25519 registry signature</h3>
        {signature ? (
          <>
            <p>
              The registry digest is signed with an Ed25519 key. The public key is published below; the private key is
              not in this repository.
            </p>
            <p><code>publicKey: {signature.publicKey}</code></p>
            <p><code>digest: {digest}</code></p>
            <button type="button" className="button" onClick={verifySignature} disabled={busy}>
              Verify the signature in this browser
            </button>
            {signatureResult ? <p role="status">{signatureResult}</p> : null}
          </>
        ) : (
          <p>No signature has been published yet, so there is nothing to verify.</p>
        )}
      </div>
    </div>
  );
}
