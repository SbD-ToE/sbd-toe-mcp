/**
 * 0.25.0 — o índice vetorial vem do bundle pinado, como os outros índices.
 *
 * Desde a v0.9.0 (março de 2026), `data/publish/indexes/vector_chunks.jsonl` era uma cópia avulsa:
 * não estava em `bundle-files.json`, e nenhum re-pino a refez. Na 0.24.0 tinha 4 064 chunks, 957 dos
 * quais já não existiam no índice servido. Quem pedia `useVectorRecall` recebia excertos e ids de um
 * Manual antigo. O KG publica o índice vetorial em cada bundle; estes testes fecham a classe.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf-8");
const chunkIds = (rel: string) =>
  read(rel)
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => (JSON.parse(l) as { chunk_id: string }).chunk_id);

describe("índice vetorial pinado", () => {
  it("está em bundle-files.json (materializado pelo sync, não avulso)", () => {
    const manifest = JSON.parse(read("bundle-files.json")) as { entries: Array<{ path: string; optional?: boolean }> };
    const entry = manifest.entries.find((e) => e.path === "data/publish/indexes/vector_chunks.jsonl");
    expect(entry).toBeDefined();
    expect(entry!.optional).not.toBe(true);
  });

  it("cobre exatamente os chunks do índice servido", () => {
    const served = new Set(chunkIds("data/publish/indexes/mcp_chunks.jsonl"));
    const vector = chunkIds("data/publish/indexes/vector_chunks.jsonl");
    expect(vector.filter((id) => !served.has(id))).toEqual([]);
    expect(new Set(vector).size).toBe(served.size);
  });
});
