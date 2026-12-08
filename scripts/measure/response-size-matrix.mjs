/**
 * 0.26.0 — TAMANHO DAS RESPOSTAS, TOOL A TOOL, COM OS ARGUMENTOS POR OMISSÃO.
 *
 * PORQUÊ. Item 5 do backlog de 2026-12-08: o cliente que recebe uma resposta grande
 * grava-a em ficheiro e lê só parte, e perde o que precisava. Antes de tectos ou de mudar
 * omissões, mede-se. Este registo é só medição: não falha por tamanho, não aplica tectos.
 *
 * DESENHO. Cada tool é chamada só com os argumentos OBRIGATÓRIOS, com um valor
 * representativo (L2, um capítulo, um ficheiro alterado…); tudo o resto fica na omissão do
 * servidor. As tools sem obrigatórios mas que pedem conteúdo para fazer algo útil (p. ex.
 * `prepare_sbd_toe_codegen_context` sem `task`) também são medidas com o mínimo útil,
 * marcado como tal. Os tokens são estimativa (bytes/4), não contagem de um tokenizer.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startClient } from "../acceptance/client.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const outDir = path.resolve(repoRoot, opt("--out") ?? "docs/acceptance-runs");
const stamp = opt("--stamp") ?? new Date().toISOString().slice(0, 10);
const version = JSON.parse((await import("node:fs")).readFileSync(path.join(repoRoot, "package.json"), "utf8")).version;

/** Valor representativo para cada argumento obrigatório, por nome. */
const REQUIRED_VALUES = {
  question: "Como guardar segredos numa pipeline de CI?",
  query: "VAL-001",
  chapterId: "07-cicd-seguro",
  chapter: "07-cicd-seguro",
  changedFiles: ["src/auth/login.ts"],
  riskLevel: "L2",
  risk_level: "L2",
  kpi_values: { "CIC-K01": 90 },
  framework: "nis2",
  uri: "sbd://toe/agent-guide",
  requirement_ids: ["VAL-001"],
  record_type: "requirement",
  lens: "slice_implementation"
};

/** Chamadas extra «mínimo útil» para tools cujo obrigatório formal é vazio. */
const MINIMAL_USEFUL = {
  prepare_sbd_toe_codegen_context: { task: "Implementar login com sessões de utilizador", risk_level: "L2" },
  explain_sbd_toe_topic: { concern: "secrets" },
  get_sbd_toe_chapter_capability: { chapter: "07-cicd-seguro" }
};

/**
 * Chamadas «típicas» com uma preocupação declarada (auth), como um cliente de codegen as faz.
 * Ligam esta medição aos números do registo de determinismo (que usa estes argumentos).
 */
const TYPICAL = {
  prepare_sbd_toe_codegen_context: { task: "Implementar login com sessões de utilizador", risk_level: "L2", concerns: ["auth"] },
  select_sbd_toe_requirements: { risk_level: "L2", concerns: ["auth"] },
  consult_security_requirements: { risk_level: "L2", concerns: ["auth"] },
  get_threat_landscape: { risk_level: "L2", concerns: ["auth"] }
};

const c = await startClient(path.join(repoRoot, "dist/index.js"));
const rows = [];
for (const t of c.tools) {
  const req = t.inputSchema?.required ?? [];
  const args = {};
  const missing = [];
  for (const k of req) { if (k in REQUIRED_VALUES) args[k] = REQUIRED_VALUES[k]; else missing.push(k); }
  const variants = [{ kind: "obrigatórios", args }];
  if (MINIMAL_USEFUL[t.name]) variants.push({ kind: "mínimo útil", args: { ...args, ...MINIMAL_USEFUL[t.name] } });
  if (TYPICAL[t.name]) variants.push({ kind: "típica (concerns)", args: { ...args, ...TYPICAL[t.name] } });
  for (const v of variants) {
    if (missing.length) { rows.push({ tool: t.name, kind: v.kind, args: v.args, status: `sem valor para ${missing.join(",")}` }); continue; }
    const r = await c.tool(t.name, v.args);
    const text = r.ok ? r.text : (r.error ?? "");
    const bytes = Buffer.byteLength(text, "utf8");
    rows.push({ tool: t.name, kind: v.kind, args: v.args, status: r.ok ? "ok" : "erro", bytes, declared_tokens: r.data?.size_estimate?.approx_tokens, approx_tokens: Math.round(bytes / 4), error: r.ok ? undefined : String(text).slice(0, 160) });
  }
}
c.stop();

rows.sort((a, b) => (b.bytes ?? -1) - (a.bytes ?? -1));
const base = path.join(outDir, `${stamp}-v${version}-tamanho-respostas`);
writeFileSync(`${base}.json`, JSON.stringify({ version, stamp, method: "argumentos obrigatórios + omissões do servidor; tokens ≈ bytes/4", rows }, null, 2) + "\n");
const md = [
  `# Tamanho das respostas por tool — v${version} (${stamp})`,
  "",
  "Só medição (item 5 do backlog de 2026-12-08). Cada tool chamada com os argumentos obrigatórios e as omissões do servidor; «mínimo útil» acrescenta o argumento sem o qual a tool não faz trabalho útil; «típica (concerns)» é a chamada de um cliente de codegen com `concerns: [\"auth\"]`. Tokens ≈ bytes/4 (estimativa).",
  "",
  "| tool | chamada | estado | bytes | ≈ tokens | `size_estimate` declarado | argumentos |",
  "|---|---|---|---:|---:|---:|---|",
  ...rows.map((r) => `| \`${r.tool}\` | ${r.kind} | ${r.status} | ${r.bytes ?? "—"} | ${r.approx_tokens ?? "—"} | ${r.declared_tokens ?? "—"} | \`${JSON.stringify(r.args)}\` |`),
  ""
];
writeFileSync(`${base}.md`, md.join("\n"));
for (const r of rows) console.error(`${String(r.bytes ?? "—").padStart(8)}  ${r.tool} (${r.kind}) ${r.status}`);
