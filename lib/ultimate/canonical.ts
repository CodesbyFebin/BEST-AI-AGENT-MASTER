/**
 * Backwards-compatible alias for the v1 canonical JSON form.
 *
 * The serializers now live in lib/ultimate/canonicalization.ts, which names
 * both conventions. This file is kept so older imports keep working.
 */
export { serializeJsCompact as stableStringify } from "@/lib/ultimate/canonicalization";
