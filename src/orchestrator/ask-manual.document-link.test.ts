import { describe, expect, it } from "vitest";
import { searchManualQuestion } from "./ask-manual.js";
import { documentHeading, isPublishedDocument, loadChunkIndex } from "../serving/chunk-index.js";

// 0.23.0 — handover 2026-11-15 (consumidor → Pontifex), achado 3: o título de uma política e a
// sua secção saíam como resultados sem ligação; o parentesco inferia-se de ids de excerto seguidos.
describe("search_sbd_toe_manual — cada excerto nomeia o seu documento", () => {
  it("o caso do consumidor: título e secção da política de excepções saem ligados pelo document_id", async () => {
    const r = await searchManualQuestion("Política de gestão de exceções de segurança alçadas por nível e severidade", false, 5, { vectorMode: "off" });
    const doc = "020-assets-policies-05-policy-gestao-excecoes";
    const lines = r.text.split("\n").filter((l) => l.startsWith("Documento: "));
    expect(lines.filter((l) => l.includes(doc)).length).toBeGreaterThanOrEqual(2);
    expect(r.text).toContain(`Documento: ${doc} — «Política de Gestão de Exceções de Segurança»`);
    const group = r.text.split("\n").find((l) => l.startsWith(`- ${doc}: `));
    expect(group).toBeDefined();
    expect((group!.match(/\[M\d+\]/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });

  it("todo o excerto de mcp_chunks leva a linha Documento, com um document_id publicado", async () => {
    const r = await searchManualQuestion("requisitos de autenticação", false, 5, { vectorMode: "off" });
    const blocks = r.text.split("\n\n").filter((b) => /^\[M\d+\]/.test(b) && b.includes("Fonte: mcp_chunks"));
    expect(blocks.length).toBeGreaterThan(0);
    for (const b of blocks) {
      const m = /^Documento: (\S+) — /m.exec(b);
      expect(m).not.toBeNull();
      expect(isPublishedDocument(m![1]!)).toBe(true);
    }
  });

  it("o título só se serve quando o documento tem uma raiz de secção única — nunca se elege uma", () => {
    const roots = new Map<string, Set<string>>();
    for (const c of loadChunkIndex()) roots.set(c.document_id, (roots.get(c.document_id) ?? new Set()).add(c.section_path.split(" / ")[0] ?? ""));
    const multi = [...roots].filter(([, s]) => s.size > 1).map(([id]) => id);
    expect(multi.length).toBeGreaterThan(0); // o bundle pinado tem documentos sem H1
    for (const id of multi) expect(documentHeading(id)).toBeUndefined();
    expect(documentHeading("020-assets-policies-05-policy-gestao-excecoes")).toBe("Política de Gestão de Exceções de Segurança");
  });
});
