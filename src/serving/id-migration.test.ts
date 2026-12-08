/**
 * 0.24.0 — CONTRATO DE CONSUMO v3.1 (KG v3.1.0): o mapa de migração ao serviço do consumidor.
 *
 * Quem guardou um `involvement_id` servido pela 0.22.0 publicada (KG v2.0.0) recebia `total: 0`
 * sem mais nada: o esquema do id mudou no v3.0.0. Estes testes fecham a classe contra os 208 ids
 * que a 0.22.0 servia de facto (fixture tirada do git, tag v0.22.0): cada um resolve-se, com
 * `from_release: "v2.0.0"`, para um id que esta versão serve ou para «removido da fonte», e
 * nenhum fica por resolver nem ambíguo. Sem `from_release`, os 8 ids que designam decisões
 * diferentes em releases diferentes são declarados ambíguos, nunca resolvidos por palpite.
 *
 * 0.26.0 — CONTRATO v4.1 (KG v4.1.0): o mapa passa a CUMULATIVO (um passo desde v2.0.0, v2.1.0,
 * v3.0.0 e v3.1.0, com `steps`) e declara a base no artefacto. Os 8 ids deixam de ser ambíguos:
 * o mapa leva-os, de todas as releases, ao mesmo estado actual.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cumulativeRefs, loadIdMigrations, mapBaseRelease, resolveSupersededId } from "./id-migration.js";
import { getOntologyData } from "../tools/ontology-loader.js";
import { handleResolveEntities } from "../tools/resolve-entities.js";

const served022 = (
  JSON.parse(readFileSync(new URL("./__fixtures__/served-0.22.0-involvement-ids.json", import.meta.url), "utf-8")) as { involvement_ids: string[] }
).involvement_ids;
const servedNow = new Set((getOntologyData().decisionInvolvements ?? []).map((d) => d.involvement_id));

const AMBIGUOUS = [
  "DI-01-0090-appsec-engineer",
  "DI-01-0090-grc-compliance",
  "DI-01-0772-appsec-engineer",
  "DI-01-0772-gestao-executiva",
  "DI-01-0821-appsec-engineer",
  "DI-01-0821-developer",
  "DI-01-0821-scrum-master",
  "DI-06-0755-appsec-engineer"
];

describe("mapa de migração — dados do pino (KG v4.1.0)", () => {
  it("está materializado e traz linhas de decision_involvement com baseline_refs", () => {
    const di = loadIdMigrations().filter((r) => r.kind === "decision_involvement");
    expect(di.length).toBeGreaterThan(0);
    expect(di.some((r) => (r.baseline_refs ?? []).includes("v2.0.0"))).toBe(true);
  });

  it("todo o new_id não nulo do mapa é um id que esta versão serve", () => {
    const orphans = loadIdMigrations()
      .filter((r) => r.kind === "decision_involvement" && r.new_id !== null)
      .filter((r) => !servedNow.has(r.new_id!))
      .map((r) => `${r.old_id} → ${r.new_id}`);
    expect(orphans, `\n${orphans.join("\n")}`).toEqual([]);
  });
});

describe("os 208 ids servidos pela 0.22.0 (KG v2.0.0)", () => {
  it("são 208, e nenhum é servido tal e qual por esta versão", () => {
    expect(served022).toHaveLength(208);
    expect(served022.filter((id) => servedNow.has(id))).toEqual([]);
  });

  it("com from_release v2.0.0, todos se resolvem: migrado para um id servido, ou removido da fonte", () => {
    const counts: Record<string, number> = {};
    const bad: string[] = [];
    for (const id of served022) {
      const r = resolveSupersededId("decision_involvement", id, "v2.0.0");
      counts[r.status] = (counts[r.status] ?? 0) + 1;
      if (r.status === "migrated" && !servedNow.has(r.new_id!)) bad.push(`${id}: new_id ${r.new_id} não servido`);
      if (r.status !== "migrated" && r.status !== "removed_in_source") bad.push(`${id}: ${r.status}`);
    }
    expect(bad, `\n${bad.join("\n")}`).toEqual([]);
    // Codex, publicação do KG v3.1.0: 134 same_decision + 20 anchor_text_changed = 154 migrados; 54 removidos.
    // Igual no KG v4.0.0: as linhas de decision_involvement com baseline_refs não mudaram.
    // KG v4.1.0 (mapa cumulativo, até ao estado actual): 137 / 71. Das 154 migrações, 17 levavam a
    // decisões que a revisão por capítulos (Manual v1.22.0) removeu, e passam a removidas; 31 levam
    // ao id renomeado (anchor_text_changed). Verificado contra o mapa do v4.0.0, id a id.
    expect(counts).toEqual({ migrated: 137, removed_in_source: 71 });
  });

  it("os 8 ids que eram dependentes da release: o mapa cumulativo leva-os ao mesmo destino de qualquer release", () => {
    for (const id of AMBIGUOUS) {
      const loose = resolveSupersededId("decision_involvement", id);
      const strict = resolveSupersededId("decision_involvement", id, "v2.0.0");
      expect(["migrated", "removed_in_source"], id).toContain(strict.status);
      expect(loose.status, id).toBe(strict.status);
      expect(loose.new_id, id).toBe(strict.new_id);
    }
  });

  it("nenhum old_id do mapa tem destinos diferentes por release (o caminho de ambiguidade fica sem caso real)", () => {
    const byKey = new Map<string, Set<string | null>>();
    for (const r of loadIdMigrations()) {
      const k = `${r.kind}|${r.old_id}`;
      if (!byKey.has(k)) byKey.set(k, new Set());
      byKey.get(k)!.add(r.new_id);
    }
    expect([...byKey].filter(([, v]) => v.size > 1).map(([k]) => k)).toEqual([]);
  });
});

describe("resolve_entities serve o mapa quando o id pedido não é servido", () => {
  type Out = { total: number; meta: { id_migration?: { resolutions: Array<{ old_id: string; status: string; new_id?: string }> } } };

  it("um id antigo dá total 0 E a resolução; o new_id lê o registo atual", () => {
    const old = served022.find((id) => resolveSupersededId("decision_involvement", id, "v2.0.0").status === "migrated")!;
    const out = handleResolveEntities({ record_type: "decision_involvement", filters: { involvement_id: old }, from_release: "v2.0.0" }) as unknown as Out;
    expect(out.total).toBe(0);
    const res = out.meta.id_migration!.resolutions;
    expect(res).toHaveLength(1);
    expect(res[0]!.status).toBe("migrated");
    const again = handleResolveEntities({ record_type: "decision_involvement", filters: { involvement_id: res[0]!.new_id } }) as unknown as Out;
    expect(again.total).toBe(1);
    expect(again.meta.id_migration).toBeUndefined();
  });

  it("um id que era ambíguo resolve-se sem from_release, com o mesmo resultado que com ela", () => {
    const loose = handleResolveEntities({ record_type: "decision_involvement", filters: { involvement_id: AMBIGUOUS[0] } }) as unknown as Out;
    const strict = handleResolveEntities({ record_type: "decision_involvement", filters: { involvement_id: AMBIGUOUS[0] }, from_release: "v2.0.0" }) as unknown as Out;
    expect(loose.meta.id_migration!.resolutions[0]!.status).not.toBe("ambiguous_across_releases");
    expect(loose.meta.id_migration!.resolutions[0]!.new_id).toBe(strict.meta.id_migration!.resolutions[0]!.new_id);
  });

  it("um filtro {in:[...]} misto resolve só os que faltam", () => {
    const current = [...servedNow][0]!;
    const out = handleResolveEntities({
      record_type: "decision_involvement",
      filters: { involvement_id: { in: [current, served022[0]] } },
      from_release: "v2.0.0"
    }) as unknown as Out;
    expect(out.total).toBe(1);
    expect(out.meta.id_migration!.resolutions.map((r) => r.old_id)).toEqual([served022[0]]);
  });

  it("um id que nunca existiu é declarado fora do mapa", () => {
    const out = handleResolveEntities({ record_type: "decision_involvement", filters: { involvement_id: "DI-99-9999-ninguem" } }) as unknown as Out;
    expect(out.meta.id_migration!.resolutions[0]!.status).toBe("not_in_map");
  });
});

/**
 * 0.25.0 — CONTRATO v4.0 (KG v4.0.0): 270 ids de secção mudam. O mapa do v4.0.0 cobre-as sem
 * `baseline_refs`, isto é, relativas à base (v3.1.0). Dos 334 `chunk_id` que a 0.22.0 servia e o
 * v4.0.0 já não serve, 267 estão nesse mapa: resolvem-se, com a ressalva de que o mapa só os afirma
 * desde a base (verificado à parte contra a cadeia dos quatro mapas publicados: os 267 dão o mesmo
 * destino num passo e pela cadeia). Os outros 67 mudaram antes do v3.1.0 e o mapa pinado não os tem:
 * são declarados `not_in_map` com a lacuna dita, nunca resolvidos por palpite.
 */
/**
 * 0.26.0 — KG v4.1.0: o mapa cumulativo cobre os 67 que faltavam. Os 334 resolvem-se num passo
 * (`steps` dá o caminho), sem ressalva da base: v2.0.0 está em `cumulative_refs`.
 */
describe("ids de secção (chunk_id) da 0.22.0 contra o mapa do KG v4.1.0 (cumulativo)", () => {
  const gone = (
    JSON.parse(readFileSync(new URL("./__fixtures__/served-0.22.0-gone-chunk-ids.json", import.meta.url), "utf-8")) as { gone: string[] }
  ).gone;
  const servedChunks = new Set(
    readFileSync(new URL("../../data/publish/indexes/mcp_chunks.jsonl", import.meta.url), "utf-8")
      .split("\n")
      .filter((l) => l.trim())
      .map((l) => (JSON.parse(l) as { chunk_id: string }).chunk_id)
  );

  it("a base vem do artefacto (manifesto), igual em todas as linhas: v4.0.0; cumulativo desde v2.0.0", () => {
    expect(mapBaseRelease()).toBe("v4.0.0");
    expect(new Set(loadIdMigrations().map((r) => r.base_release))).toEqual(new Set(["v4.0.0"]));
    expect(cumulativeRefs()).toEqual(["v2.0.0", "v2.1.0", "v3.0.0", "v3.1.0"]);
  });

  it("334 ids desaparecidos: todos se resolvem num passo (276 migrados, 58 removidos), nenhum fora do mapa", () => {
    expect(gone).toHaveLength(334);
    const counts: Record<string, number> = {};
    const bad: string[] = [];
    for (const id of gone) {
      const r = resolveSupersededId("section", id, "v2.0.0");
      counts[r.status] = (counts[r.status] ?? 0) + 1;
      if (r.status === "migrated" && !servedChunks.has(r.new_id!)) bad.push(`${id} → ${r.new_id} não servido`);
      if (r.caveat) bad.push(`${id}: ressalva da base, mas v2.0.0 é cumulativa`);
      if (!r.steps?.length) bad.push(`${id}: sem steps`);
      if (r.status === "not_in_map") bad.push(`${id}: fora do mapa`);
      if (r.status === "ambiguous_across_releases") bad.push(`${id}: ambíguo`);
    }
    expect(bad, `\n${bad.join("\n")}`).toEqual([]);
    // Codex (nota de contrato v4.1): dos 67 que faltavam, 11 migrados + 56 removidos; dos 267, 2
    // foram entretanto removidos da fonte (58 = 56 + 2).
    expect(counts).toEqual({ migrated: 276, removed_in_source: 58 });
  });

  it("todo o new_id de secção do mapa é um chunk_id que esta versão serve", () => {
    const orphans = loadIdMigrations()
      .filter((r) => r.kind === "section" && r.new_id !== null && !servedChunks.has(r.new_id))
      .map((r) => `${r.old_id} → ${r.new_id}`);
    expect(orphans, `\n${orphans.join("\n")}`).toEqual([]);
  });
});

describe("resolve_entities(record_type=\"id_migration\")", () => {
  type Out = { total: number; entities: Array<{ kind: string }>; meta: { id_migration?: { resolutions: Array<{ kind: string; status: string; new_id?: string }> } }; coverage?: { total: number } };
  it("sem old_id lista o mapa, filtrável por kind", () => {
    const out = handleResolveEntities({ record_type: "id_migration", filters: { kind: "section" }, limit: 5 }) as unknown as Out;
    expect(out.total).toBe(loadIdMigrations().filter((r) => r.kind === "section").length);
    expect(out.entities.every((e) => e.kind === "section")).toBe(true);
    expect(out.meta.id_migration).toBeUndefined();
  });

  it("um chunk_id antigo resolve-se para um chunk_id servido; um id de decisão também, pelo mesmo caminho", () => {
    const sec = gone022Resolvable();
    const out = handleResolveEntities({ record_type: "id_migration", filters: { old_id: sec } }) as unknown as Out;
    const r = out.meta.id_migration!.resolutions;
    expect(r).toHaveLength(1);
    expect(r[0]!.kind).toBe("section");
    const di = handleResolveEntities({ record_type: "id_migration", filters: { old_id: "DI-01-0036-appsec-engineer" }, from_release: "v2.0.0" }) as unknown as Out;
    expect(di.meta.id_migration!.resolutions[0]!.status).toBe("migrated");
  });

  it("as duas decisões do cap. 10 passam a us07 (same_decision, depois anchor_text_changed)", () => {
    const rows = loadIdMigrations().filter((r) => r.kind === "decision_involvement" && /^DI-10-cap-2f8c361d05-/.test(r.old_id));
    // KG v4.1.0: a âncora mudou na revisão do cap. 10 (anchor_text_changed); o mapa cumulativo leva ao id actual.
    expect(rows.map((r) => r.new_id).sort()).toEqual(["DI-10-us07-7899470668-appsec-engineer", "DI-10-us07-7899470668-tech-lead"]);
    for (const r of rows) expect(servedNow.has(r.new_id!)).toBe(true);
  });
});

function gone022Resolvable(): string {
  const gone = (
    JSON.parse(readFileSync(new URL("./__fixtures__/served-0.22.0-gone-chunk-ids.json", import.meta.url), "utf-8")) as { gone: string[] }
  ).gone;
  return gone.find((id) => resolveSupersededId("section", id).status === "migrated")!;
}
