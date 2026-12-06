import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { handleResolveEntities, validRecordTypes } from "./resolve-entities.js";

type Paged = { total: number; entities: unknown[]; coverage: { returned: number; total: number; offset: number; nextOffset: number | null; hasMore: boolean; pagination: string } };
const call = (args: Record<string, unknown>) => handleResolveEntities(args) as unknown as Paged;

// 0.23.0 — a segunda página. O resolvedor só tinha `limit` (tecto 200) e conjuntos maiores não se
// liam inteiros por caminho nenhum. Regra da casa: toda a tool que devolve lista pagina sem perder
// cobertura (página + cursor + totais).
describe("resolve_entities — paginação por offset, sem perda de cobertura", () => {
  it("para TODOS os record_type: seguir nextOffset devolve o conjunto inteiro, sem repetições, e o total nunca muda", () => {
    for (const record_type of validRecordTypes()) {
      const whole = call({ record_type, limit: 1 }).total;
      const seen: string[] = [];
      let offset: number | null = 0;
      let pages = 0;
      while (offset !== null) {
        const page = call({ record_type, limit: 200, offset });
        expect(page.total).toBe(whole);
        expect(page.coverage.pagination).toBe("offset");
        expect(page.coverage.offset).toBe(offset);
        expect(page.coverage.hasMore).toBe(page.coverage.nextOffset !== null);
        for (const e of page.entities) seen.push(JSON.stringify(e));
        offset = page.coverage.nextOffset;
        expect(++pages).toBeLessThan(200);
      }
      expect(seen.length, record_type).toBe(whole);
    }
  });

  it("um conjunto acima do tecto de 200 lê-se inteiro (envolvimentos de decisão)", () => {
    const first = call({ record_type: "decision_involvement", limit: 200 });
    expect(first.total).toBeGreaterThan(200); // senão o teste não prova nada
    expect(first.coverage.nextOffset).toBe(200);
    const second = call({ record_type: "decision_involvement", limit: 200, offset: 200 });
    expect(second.entities).toHaveLength(first.total - 200);
    expect(second.coverage.nextOffset).toBeNull();
    const ids = new Set([...first.entities, ...second.entities].map((e) => (e as { involvement_id: string }).involvement_id));
    expect(ids.size).toBe(first.total);
  });

  it("a paginação respeita os filtros e o offset fora do intervalo dá página vazia com o total inteiro", () => {
    const filters = { role_id: "appsec-engineer" };
    const all = call({ record_type: "decision_involvement", filters, limit: 200 });
    const a = call({ record_type: "decision_involvement", filters, limit: 30 });
    const b = call({ record_type: "decision_involvement", filters, limit: 30, offset: a.coverage.nextOffset! });
    expect([...a.entities, ...b.entities]).toEqual(all.entities.slice(0, 60));
    const beyond = call({ record_type: "decision_involvement", filters, offset: 10_000 });
    expect(beyond.entities).toHaveLength(0);
    expect(beyond.total).toBe(all.total);
    expect(beyond.coverage.nextOffset).toBeNull();
  });
});

// 0.23.0 — foi assim que o defeito do handover 2026-11-15 nasceu: uma tool anunciava
// `resolve_entities(record_type="decision_involvement")` e o resolvedor não conhecia o tipo.
describe("todo o record_type que o servidor anuncia é um record_type que o resolvedor serve", () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) return name === "__snapshots__" ? [] : walk(full);
      return /\.(ts|md)$/.test(name) && !/\.test\.ts$/.test(name) ? [full] : [];
    });

  it("varre o código servido e os prompts: nenhum record_type literal fora do conjunto válido", () => {
    const root = path.resolve(__dirname, "../..");
    const files = [...walk(path.join(root, "src")), ...walk(path.join(root, "prompts"))]
      // o histórico verbatim das descrições antigas não é superfície viva
      .filter((f) => !f.endsWith("surface-history.ts"));
    const valid = new Set(validRecordTypes());
    const offenders: string[] = [];
    let seen = 0;
    for (const file of files) {
      const text = readFileSync(file, "utf-8");
      for (const m of text.matchAll(/record_type(?:=|: ?)\\?["']([a-z_0-9]+)["']/g)) {
        seen += 1;
        if (!valid.has(m[1]!)) offenders.push(`${path.relative(root, file)}: ${m[1]}`);
      }
    }
    expect(seen).toBeGreaterThan(20);
    expect(offenders).toEqual([]);
  });
});
