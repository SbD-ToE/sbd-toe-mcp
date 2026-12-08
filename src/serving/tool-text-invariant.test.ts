/**
 * 0.26.0 — `size_estimate` em todas as tools de resultado JSON (promessa da 0.21 §6).
 *
 * PORQUÊ. A medição de tamanhos de 2026-12-08 encontrou o `trace_sbd_toe_requirement_sources`
 * a serializar à mão (`JSON.stringify(result, null, 2)`): sem `size_estimate` e indentado
 * (+37 % de bytes). Nenhum teste o apanhava, porque a régua `toolText` só cobre quem a chama.
 * Este teste fixa a regra no único sítio onde se pode desviar: uma resposta de tool em JSON
 * passa por `this.toolText(...)`. A única excepção é o espelho de recursos, que declara o
 * seu próprio `size_estimate` sobre o texto do recurso paginado.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const indexSrc = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../index.ts"), "utf8");

describe("respostas JSON de tools passam pela régua toolText", () => {
  it("nenhuma tool serializa o resultado à mão, salvo o espelho de recursos declarado", () => {
    const manual = [...indexSrc.matchAll(/content: \[\{ type: "text", text: JSON\.stringify\((\w+)/g)].map((m) => m[1]);
    // `payload` é o read_sbd_toe_resource: traz coverage + size_estimate próprios.
    expect(manual).toEqual(["payload"]);
  });
});
