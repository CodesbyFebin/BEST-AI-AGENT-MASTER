# RC9 security and verification

PR #74 remains draft. Historical evidence envelopes, signed sample receipt and benchmark results are unchanged.

## Production local catalog resolution
This is catalog resolution, not AI model execution. On an existing Linux Docker host with cgroup v2, an operator sets `NODE_ENV=production` (or passes `--production`); the runner refuses missing signing or catalog trust configuration, unavailable Docker, and missing cgroup controllers. No automatic degraded production fallback. Development runs refuse unavailable network namespaces unless the operator explicitly passes --allow-no-isolation; the receipt identifies the fallback. Production does not accept that override.

Provision a trusted local Node 22 container image independently and pin its immutable local image ID as `STUDIO_IMAGE_ID`. The production wrapper never pulls. It uses a non-root UID, no network, read-only root and three read-only input mounts, no Linux capabilities, no new privileges, default Docker seccomp, private cgroups, CPU 0.5, total memory heap + 128 MiB, no swap, 32 PIDs and 64 open files. The host must secure its Docker socket; it is not mounted into the container. Cleanup failure prevents a receipt. Node permissions are defense in depth. Use trusted administrator-managed image and Docker daemon, not arbitrary executables or untrusted Docker endpoints.

Set `STUDIO_CATALOG_COMMIT` from the approved CI source commit (not from the catalog producer or receipt), download the authenticated-catalog artifact from that run, and provide its independently recorded SHA-256 as `--catalog-digest sha256:...`. The runner verifies the exact immutable catalog snapshot with GitHub CLI against the fixed repository, CI workflow and source commit, refusing unverifiable bytes. The catalog attestation does not establish that every entity claim is true. For private repositories authorize GitHub CLI separately from the container.

## Persistent keys and rotation
On an operator-owned persistent filesystem outside the checkout, create a 0700 directory. Inject a strong randomly generated passphrase through the existing secret manager (STUDIO_KEY_PASSPHRASE), not command-line arguments or Git. Use:

```sh
node scripts/rotate-studio-key.mjs bestaiagent-studio-NEW-ID /secure/studio/key.pem > /secure/studio/public-registry-candidate.json
```

Use a unique lowercase key ID. The operation writes an encrypted PKCS#8 Ed25519 PEM (0600, exclusive create), preserves the previous public key as retired in the proposed public registry, and emits no private bytes. Review the candidate, commit only its public JSON as data/proof-key-history.json through the existing PR and archive the private file encrypted with a separate secret backup. Verify the new public identity before accepting new signatures. Revoke compromised keys explicitly; retain historical public receipts. Do not overwrite an existing private key. The existing r3 private key is unavailable; **production activation requires the operator to provision and retain a replacement**. The test keys are temporary and never trusted in the production registry.

Production requires encrypted owner-only Ed25519 keys and a matching active registered identity before execution. The passphrase is not forwarded to the container.

## Qualification
CI now attempts cryptographic catalog provenance verification and a real container capability/cgroup probe against the built catalog. The browser matrix tests 14 modules: interactive tools, navigation links for read-only views, and developer API responses. The PWA check isolates cache qualification in a fresh context and avoids racing duplicate registration; cache upgrade explicitly triggers update. WebKit requires ten independent PWA sessions without retries. This is a root-cause hypothesis, not proof until repeated first-attempt results exist.
The live-security job verifies direct TLS and header values. Proxy-observed HTTPS is not direct certificate evidence. The observed CSP upgrade-insecure-requests does not itself prevent XSS.
