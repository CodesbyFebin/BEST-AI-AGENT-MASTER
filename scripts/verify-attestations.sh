#!/usr/bin/env bash
set -euo pipefail
repo=CodesbyFebin/BEST-AI-AGENT-MASTER
workflow="$repo/.github/workflows/ci.yml"
for subject in data/evidence-envelopes.json dependency-sbom.json; do
  test -f "$subject"
  gh attestation verify "$subject" --repo "$repo" --signer-workflow "$workflow" --deny-self-hosted-runners
done
