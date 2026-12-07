/**
 * 0.21 §1 — INVARIANTE 3 CONTRA O ORÁCULO DA 0.20.0.
 *
 * O Eixo H byte-idêntico não se aplica a esta linha (a forma muda de propósito).
 * A prova substituta, exigida pelo despacho 2026-09-11 e reafirmada a 2026-09-25:
 * para o mesmo input, o CONJUNTO DE IDS CITÁVEIS tem de ser idêntico ao da 0.20.0.
 * O oráculo (`__snapshots__/citable-ids-0.20.0.json`) foi gerado ANTES da §1 a
 * partir do dist/ da forma antiga (ramo 0.21 @ cb36422, pino KG v1.12.0) — nove
 * casos, incluindo os cinco da medição do §5, as duas fixtures do EPIC e os modos
 * review/test-plan. Muda a forma; o conjunto não.
 *
 * 0.22.0: o oráculo passou a `citable-ids-0.22.0.json` (append-only; ver abaixo).
 * 0.23.0: o oráculo passou a `citable-ids-0.23.0.json` (append-only sobre a 0.22.0).
 * 0.24.0: o oráculo EM VIGOR é `citable-ids-0.24.0.json` (append-only sobre a 0.23.0).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { handlePrepareCodegenContext, type PrepareCodegenContextInput } from "./prepare-codegen-context.js";

interface GoldenCase {
  input: PrepareCodegenContextInput & { selection_mode?: "discover" };
  status: string;
  requirements?: number;
  citable_ids?: string[];
}
/**
 * 0.22.0 — `citable-ids-0.22.0.json`: o de 0.20.0 com o caso «API pública/L3 + activadores»
 * RE-BASELINADO pela decisão 0006 (135 → 278 ids, +143, −0, mesmos 89 requisitos), ratificado
 * pelo programme lead a 2026-09-28 contra o KG v2.0.0.
 *
 * 0.23.0 — `citable-ids-0.23.0.json`: o de 0.22.0 com os 9 casos crescidos por 10 requisitos
 * novos no catálogo base do KG v2.1.0 (Manual v1.17.1): AUT-011/012/013, PRI-006/007,
 * OPS-016/017, GOV-015/016/017 (+3 a +5 ids citáveis por caso, −0 em todos). Ao contrário do
 * caso 0006 (fatias trazidas pela cadeia do dado), este crescimento é activação NORMAL de
 * requisitos novos do catálogo. Ratificado pelo programme lead a 2026-09-30 contra o KG v2.1.0,
 * com a lista COMPLETA de ids (não só deltas) em
 * docs/acceptance-runs/2026-09-30-v0.23.0-oracle-rebaseline-9-casos.json — ver também
 * docs/acceptance-runs/2026-09-30-v0.23.0-rebaseline-para-ratificacao.md.
 * Append-only: os oráculos de 0.20.0 e 0.22.0 ficam; as duas linhagens provam-se abaixo.
 *
 * 0.24.0 — `citable-ids-0.24.0.json`: o de 0.23.0 com o caso «API pública/L3 + activadores» crescido pelo
 * ENC-010, requisito novo do catálogo base no KG v3.1.0 (Manual v1.19.0): 94 → 95 requisitos, 283 → 284 ids,
 * −0; os outros 8 casos idênticos. Ratificado pelo programme lead a 2026-12-07 contra o KG v3.1.0 —
 * docs/acceptance-runs/2026-12-07-v0.24.0-rebaseline-para-ratificacao.md.
 */
type Oracle = {
  generated_from: string;
  rebaselined?: { version: string; ratified_by: string; ratified_on: string; cases: Record<string, { removed: number }> };
  cases: Record<string, GoldenCase>;
};
const golden = JSON.parse(readFileSync(new URL("./__snapshots__/citable-ids-0.24.0.json", import.meta.url), "utf-8")) as Oracle;
const golden023 = JSON.parse(readFileSync(new URL("./__snapshots__/citable-ids-0.23.0.json", import.meta.url), "utf-8")) as Oracle;
const golden022 = JSON.parse(readFileSync(new URL("./__snapshots__/citable-ids-0.22.0.json", import.meta.url), "utf-8")) as Oracle;
const golden020 = JSON.parse(readFileSync(new URL("./__snapshots__/citable-ids-0.20.0.json", import.meta.url), "utf-8")) as Oracle;

describe("linhagem do oráculo — 0.22.0 sobre 0.20.0 (append-only, re-baselinagem ratificada)", () => {
  it("mesmos casos; só os casos ratificados mudam, e só crescem (−0); os restantes são idênticos", () => {
    expect(Object.keys(golden022.cases).sort()).toEqual(Object.keys(golden020.cases).sort());
    expect(golden022.rebaselined?.ratified_by).toBe("programme lead");
    const ratified = new Set(Object.keys(golden022.rebaselined?.cases ?? {}));
    expect([...ratified]).toEqual(["API pública/L3 + activadores"]);
    for (const [name, c] of Object.entries(golden022.cases)) {
      const before = golden020.cases[name]!;
      const now = new Set(c.citable_ids ?? []);
      if (ratified.has(name)) {
        expect((before.citable_ids ?? []).filter((id) => !now.has(id)), `${name}: nada removido`).toEqual([]);
        expect(now.size, name).toBeGreaterThan((before.citable_ids ?? []).length);
        expect(c.requirements, name).toBe(before.requirements);
      } else {
        expect([...now].sort(), name).toEqual([...(before.citable_ids ?? [])].sort());
      }
    }
  });
});

describe("linhagem do oráculo — 0.23.0 sobre 0.22.0 (append-only, re-baselinagem ratificada)", () => {
  it("mesmos 9 casos; todos crescem (−0 em todos); nada de fora do catálogo novo verificado", () => {
    expect(Object.keys(golden023.cases).sort()).toEqual(Object.keys(golden022.cases).sort());
    expect(golden023.rebaselined?.ratified_by).toBe("programme lead");
    expect(golden023.rebaselined?.kg).toBe("v2.1.0");
    const ratified = new Set(Object.keys(golden023.rebaselined?.cases ?? {}));
    expect([...ratified].sort()).toEqual(Object.keys(golden022.cases).sort());
    const knownNewIds = new Set([
      "AUT-011", "AUT-012", "AUT-013", "PRI-006", "PRI-007", "OPS-016", "OPS-017", "GOV-015", "GOV-016", "GOV-017"
    ]);
    for (const [name, c] of Object.entries(golden023.cases)) {
      const before = golden022.cases[name]!;
      const beforeIds = new Set(before.citable_ids ?? []);
      const now = new Set(c.citable_ids ?? []);
      expect([...beforeIds].filter((id) => !now.has(id)), `${name}: nada removido`).toEqual([]);
      expect(now.size, name).toBeGreaterThan(beforeIds.size);
      const extras = [...now].filter((id) => !beforeIds.has(id));
      expect(extras.filter((id) => !knownNewIds.has(id)), `${name}: só requisitos novos verificados do catálogo (KG v2.1.0)`).toEqual([]);
    }
  });
});

describe("linhagem do oráculo — 0.24.0 sobre 0.23.0 (append-only, re-baselinagem ratificada)", () => {
  it("mesmos 9 casos; só o caso ratificado muda, só cresce (+ENC-010, −0); os restantes são idênticos", () => {
    expect(Object.keys(golden.cases).sort()).toEqual(Object.keys(golden023.cases).sort());
    expect(golden.rebaselined?.ratified_by).toBe("programme lead");
    expect(golden.rebaselined?.kg).toBe("v3.1.0");
    const ratified = new Set(Object.keys(golden.rebaselined?.cases ?? {}));
    expect([...ratified]).toEqual(["API pública/L3 + activadores"]);
    for (const [name, c] of Object.entries(golden.cases)) {
      const before = golden023.cases[name]!;
      const beforeIds = new Set(before.citable_ids ?? []);
      const now = new Set(c.citable_ids ?? []);
      expect([...beforeIds].filter((id) => !now.has(id)), `${name}: nada removido`).toEqual([]);
      if (ratified.has(name)) {
        expect([...now].filter((id) => !beforeIds.has(id)), name).toEqual(["ENC-010"]);
        expect(c.requirements, name).toBe((before.requirements ?? 0) + 1);
      } else {
        expect([...now].sort(), name).toEqual([...beforeIds].sort());
        expect(c.requirements, name).toBe(before.requirements);
      }
    }
  });
});

/** Ids citáveis de qualquer nível: citation_map (full) ou ids_from sobre o próprio payload (dieted). */
function citableIds(payload: unknown): string[] {
  const p = payload as {
    citation_map?: Record<string, unknown>;
    citations?: Record<string, { ids_from?: string[]; ids?: string[] }>;
  };
  if (p.citation_map) return Object.keys(p.citation_map);
  const root = payload as Record<string, Record<string, unknown>>;
  const at = (path: string): string[] => {
    const keys = /^keys\(g2_context\.([a-z_]+)\[slice\]\)$/.exec(path);
    if (keys) return Object.values((root.g2_context?.[keys[1]!] ?? {}) as Record<string, Record<string, unknown>>).flatMap((e) => Object.keys(e));
    const list = /^([a-z0-9_]+)\.([a-z0-9_]+)\[\]\.([a-z0-9_]+)$/.exec(path);
    if (!list) throw new Error(`ids_from desconhecido: ${path}`);
    return ((root[list[1]!]?.[list[2]!] ?? []) as Array<Record<string, string>>).map((item) => item[list[3]!]!);
  };
  return Object.values(p.citations ?? {}).flatMap((g) => g.ids ?? (g.ids_from ?? []).flatMap(at));
}

describe("invariante 3 — conjunto de ids citáveis idêntico ao oráculo em vigor (0.24.0 = 0.23.0 + re-baselinagem ratificada)", () => {
  expect(golden.generated_from).toBe("cb36422");
  const cases = Object.entries(golden.cases).filter(([, c]) => c.status === "ready_for_codegen");
  expect(cases.length).toBeGreaterThanOrEqual(9);

  it.each(cases)("%s", (_name, c) => {
    const expected = [...c.citable_ids!].sort();
    let readyLevels = 0;
    for (const detail of ["lista", "standard", "full"] as const) {
      const r = handlePrepareCodegenContext({ ...c.input, detail });
      if (detail !== "full" && r.status === "needs_decomposition") {
        // 0.21.2 (decisão 0004): o payload MEDIDO passa o envelope — o bloqueio é declarado e o
        // full — sem envelope — continua a ser o oráculo do conjunto.
        const rc = (r as { requirement_ceiling?: { basis: string; projected_tk: number; promise_tk: number; selected: number } }).requirement_ceiling;
        expect(rc?.selected).toBe(c.requirements);
        expect(rc!.basis).toBe("measured_payload");
        expect(rc!.projected_tk).toBeGreaterThan(rc!.promise_tk);
        continue;
      }
      expect(r.status, detail).toBe("ready_for_codegen");
      readyLevels += 1;
      const ids = [...new Set(citableIds(r))].sort();
      expect(ids, `detail=${detail}`).toEqual(expected);
      expect((r as { activated_scope: { requirements: unknown[] } }).activated_scope.requirements.length).toBe(c.requirements);
    }
    expect(readyLevels).toBeGreaterThanOrEqual(1); // o full nunca bloqueia por tecto
  });
});
