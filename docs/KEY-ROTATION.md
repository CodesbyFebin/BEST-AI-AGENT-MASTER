# Signing key lifecycle

Signing identities for the evidence envelopes and the Proof Registry digest are
listed in `data/proof-key-history.json`. Exactly one entry may be `active`.

The verifier (`scripts/evidence-envelopes.mjs --verify`) enforces this: it
refuses to run unless the pinned `KEY_ID` in the script is the single active
entry, its public key matches the pinned `TRUSTED_KEY`, and no revoked entry
shares that public key.

## States

| Status | Meaning |
| --- | --- |
| `active` | The current signing identity. Only one at a time. |
| `retired` | Rotated out. May not sign again. Still valid for old signatures. |
| `revoked` | Compromised or withdrawn. Must never be trusted. |

## Current state

| keyId | Status | Public key |
| --- | --- | --- |
| `bestaiagent-proof-2026-12` | retired | `sRRC8IqFec1Rifv7ETFWF/jXR7JGRAebZ7dRdrgLrRA=` |
| `bestaiagent-proof-2026-12-r2` | active | `MADdfMcRCX89dnG+xkeuSidQGelMzVpjgPMT+n5leYQ=` |

`bestaiagent-proof-2026-12` was retired when the Proof Registry digest changed
(the evidence canonicalization fix, commit `917ae3d`). Its private half was
discarded after the first signing and cannot sign again.

## Rotation

The pinned checkpoint in `scripts/evidence-envelopes.mjs` (`TRUSTED_KEY`,
`TRUSTED_ROOT`, `TRUSTED_COUNT`, `KEY_ID`) must move in the same commit as the
new signing identity — otherwise `--verify` fails closed.

1. Generate a new key and write it with restrictive permissions:

   ```bash
   node scripts/evidence-envelopes.mjs --generate --key-out /path/to/new-key.pem
   ```

   The `--key-out` write uses `mode: 0o600` and `flag: "wx"` — it will not
   overwrite an existing file and is not group/world readable.

2. Mark the old entry `retired` (with `retiredAt` and `supersededBy`) and add
   the new entry as `active` in `data/proof-key-history.json`.

3. Update the pinned constants in `scripts/evidence-envelopes.mjs` to the new
   key id, public key and root digest.

4. Re-sign and verify:

   ```bash
   node scripts/evidence-envelopes.mjs --generate --key /path/to/new-key.pem
   node scripts/evidence-envelopes.mjs --verify
   npm run test:unit
   ```

5. Delete the private key file. It must never be committed.

## Revocation

If a key is suspected compromised, set its entry's `status` to `revoked` in
`data/proof-key-history.json` and add a `revokedAt` and `reason`. Then:

- `--verify` refuses to run against a manifest signed by that key (the active
  identity check fails, and the revoked-public-key check fires).
- Every signature made by that key must be treated as invalid, including old
  ones. Re-sign the envelope set with a new active key and re-pin.

A revoked key must never be re-activated — add a new key instead.

## What this does not solve

The checkpoint is pinned **inside the repository**. An attacker who can rewrite
`scripts/evidence-envelopes.mjs` can change the pinned key in the same commit.
That is a code-review control, not an external trust anchor. A truly
independent anchor (e.g. a signed release tag or a published digest elsewhere)
is still open.
