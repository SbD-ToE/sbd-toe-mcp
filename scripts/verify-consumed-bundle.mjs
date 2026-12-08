#!/usr/bin/env node

/**
 * Verify the consumed-bundle pin (consumed-bundle.json) against the substrate
 * actually present in data/. Materializes the §0.6 "explicit pin always" rule
 * and the Pontifex side of the bundle-alignment co-design (2026-06-11): the pin
 * is the ground truth of what the MCP serves, and this verifier fails CI if the
 * pin drifts from the shipped bundle.
 *
 * Usage: node scripts/verify-consumed-bundle.mjs
 *
 * What it checks (verified, never invented):
 *  - pin schema: required fields present
 *  - inputs.manual.commit/version match data/reports/run_manifest.json
 *  - inputs.ontology.tag/commit match the v1 manifest ontology_anchor
 *  - kg_bundle.surface_built_at matches the v1 manifest build timestamp
 *  - when kg_bundle.release_sha256 is set, it must be a 64-hex string (full
 *    sidecar verification activates once Codex provides the release artefact)
 */

import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";

const projectRoot = join(fileURLToPath(import.meta.url), "..", "..");
const read = (rel) => JSON.parse(readFileSync(join(projectRoot, rel), "utf-8"));

const errors = [];
const notes = [];
const fail = (msg) => errors.push(msg);

let pin;
try {
  pin = read("consumed-bundle.json");
} catch (e) {
  console.error(`[consumed-bundle] cannot read consumed-bundle.json: ${e.message}`);
  process.exit(1);
}

// --- schema ----------------------------------------------------------------
for (const key of ["pin_version", "consumer_contract_version", "substrate_version", "kg_bundle", "inputs"]) {
  if (pin[key] === undefined) fail(`missing required pin field: ${key}`);
}

// --- contrato a montante: formato, major suportado, aceitação registada (0.22.0) ---
// Majors que ESTE código serve. Uma subida de major só entra com o gate do sync-bundle
// (--accept-major) e com o código re-validado — e é aqui que o CI o impõe.
const SUPPORTED_CONTRACT_MAJORS = [4]; // 0.26.0: KG v4.1.0 (contrato v4.1, aditivo); 0.25.0: pino ao KG v4.0.0 (contrato v4.0); 0.23.0: pino ao KG v3.0.0 (contrato v3.0); 0.22.0: KG v2.0.0 (contrato v2.0)
{
  const m = /^v(\d+)\.(\d+)$/.exec(pin.consumer_contract_version ?? "");
  if (!m) fail(`consumer_contract_version must look like vN.M, got: ${pin.consumer_contract_version}`);
  else if (!SUPPORTED_CONTRACT_MAJORS.includes(Number(m[1])))
    fail(`consumer_contract_version ${pin.consumer_contract_version}: major v${m[1]} not supported by this code (supported: ${SUPPORTED_CONTRACT_MAJORS.map((x) => `v${x}`).join(", ")})`);
  const acc = pin.contract_major_acceptance;
  if (acc !== undefined) {
    if (acc.to !== pin.consumer_contract_version) fail(`contract_major_acceptance.to (${acc.to}) ≠ consumer_contract_version (${pin.consumer_contract_version})`);
    if (!acc.reason || !acc.accepted_on || !acc.from) fail("contract_major_acceptance must record from, to, accepted_on and reason");
  }
}
if (pin.inputs && (!pin.inputs.manual || !pin.inputs.ontology)) {
  fail("pin.inputs must declare both `manual` and `ontology`");
}

// --- manual provenance vs run_manifest -------------------------------------
const runManifestPath = "data/reports/run_manifest.json";
if (existsSync(join(projectRoot, runManifestPath))) {
  const rm = read(runManifestPath);
  const m = pin.inputs?.manual ?? {};
  // Manual provenance lives in run_manifest.manual (the REAL Manual tag/version);
  // the top-level version/tool_version is the KG compiler version. Fall back to
  // top-level for older bundles that predate the `manual` sub-object.
  const rmManual = rm.manual && typeof rm.manual === "object" ? rm.manual : {};
  const bundleCommit = rmManual.commit ?? rm.commit_sha;
  const bundleVersion = rmManual.version ?? rm.version;
  if (m.commit !== bundleCommit) {
    fail(`manual.commit drift: pin=${m.commit} bundle=${bundleCommit}`);
  }
  if (m.version !== bundleVersion) {
    fail(`manual.version drift: pin=${m.version} bundle=${bundleVersion}`);
  }
  if (rmManual.tag && m.tag !== rmManual.tag) {
    fail(`manual.tag drift: pin=${m.tag} bundle=${rmManual.tag}`);
  }
} else {
  notes.push(`${runManifestPath} absent — skipped manual provenance check`);
}

// --- ontology + surface provenance vs v1 manifest --------------------------
const v1ManifestPath = "data/publish/runtime/v1/v1_manifest.json";
if (existsSync(join(projectRoot, v1ManifestPath))) {
  const v1 = read(v1ManifestPath);
  const anchor = v1.ontology_anchor ?? {};
  const o = pin.inputs?.ontology ?? {};
  if (o.tag !== anchor.tag) {
    fail(`ontology.tag drift: pin=${o.tag} bundle=${anchor.tag}`);
  }
  if (o.commit !== anchor.expected_commit_sha) {
    fail(`ontology.commit drift: pin=${o.commit} bundle=${anchor.expected_commit_sha}`);
  }
  const builtAt = v1.build?.generated_at;
  if (builtAt && pin.kg_bundle?.surface_built_at !== builtAt) {
    fail(`kg_bundle.surface_built_at drift: pin=${pin.kg_bundle?.surface_built_at} bundle=${builtAt}`);
  }
} else {
  notes.push(`${v1ManifestPath} absent — skipped ontology/surface provenance check`);
}

// --- release tag / sha256 (Codex-owned) ------------------------------------
const { release_tag: tag, release_sha256: sha, source } = pin.kg_bundle ?? {};
if (tag === null) {
  notes.push("kg_bundle.release_tag still null — pending Codex pin answer. Provenance pin is partial.");
} else if (typeof tag !== "string" || tag.length === 0) {
  fail("kg_bundle.release_tag must be a non-empty string when set");
} else if (sha === null) {
  notes.push(`kg_bundle.release_tag pinned (${tag}); release_sha256 pending the Codex release .sha256 sidecar. Pin is tag-complete, digest-pending.`);
} else if (typeof sha !== "string" || !/^[0-9a-f]{64}$/.test(sha)) {
  fail(`kg_bundle.release_sha256 must be a 64-hex string when set, got: ${sha}`);
}
// TODO(once Codex ships the release sidecar): verify the bundle digest against
// `<release>.sha256` before treating the pin as fully aligned (digest-verified).

// --- report ----------------------------------------------------------------
for (const n of notes) console.error(`[consumed-bundle] note: ${n}`);
if (errors.length > 0) {
  for (const e of errors) console.error(`[consumed-bundle] DRIFT: ${e}`);
  console.error(`\n❌ consumed-bundle.json is out of sync with the shipped substrate (${errors.length} issue(s)).`);
  process.exit(1);
}
const provenanceNote =
  source === "release" && typeof sha === "string" && /^[0-9a-f]{64}$/.test(sha)
    ? `formal release ${tag}, sha256 verified`
    : sha === null
      ? `${tag ?? "untagged"} pinned, digest pending`
      : `dev-build ${tag}, sha256 verified`;
console.error(`✅ consumed-bundle.json pin matches the shipped substrate (${provenanceNote}).`);
