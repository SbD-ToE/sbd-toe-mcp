/**
 * 0.24.0 — CONTRATO DE CONSUMO v3.1 (KG v3.1.0): o mapa de migração ao serviço do consumidor.
 *
 * Quem guardou um `involvement_id` servido pela 0.22.0 publicada (KG v2.0.0) recebia `total: 0`
 * sem mais nada: o esquema do id mudou no v3.0.0. Estes testes fecham a classe contra os 208 ids
 * que a 0.22.0 servia de facto (fixture tirada do git, tag v0.22.0): cada um resolve-se, com
 * `from_release: "v2.0.0"`, para um id que esta versão serve ou para «removido da fonte», e
 * nenhum fica por resolver nem ambíguo. Sem `from_release`, os 8 ids que designam decisões
 * diferentes em releases diferentes são declarados ambíguos, nunca resolvidos por palpite.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MAP_BASE_RELEASE, loadIdMigrations, resolveSupersededId } from "./id-migration.js";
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

describe("mapa de migração — dados do pino (KG v3.1.0)", () => {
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
    expect(counts).toEqual({ migrated: 154, removed_in_source: 54 });
  });

  it("os 8 ids dependentes da release: sem from_release são ambíguos, com from_release v2.0.0 resolvem-se", () => {
    for (const id of AMBIGUOUS) {
      const loose = resolveSupersededId("decision_involvement", id);
      expect(loose.status, id).toBe("ambiguous_across_releases");
      expect(loose.new_id, id).toBeUndefined();
      expect(loose.candidates!.length, id).toBeGreaterThan(1);
      const strict = resolveSupersededId("decision_involvement", id, "v2.0.0");
      expect(["migrated", "removed_in_source"], id).toContain(strict.status);
    }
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

  it("um id ambíguo sem from_release é declarado ambíguo, sem sucessor escolhido", () => {
    const out = handleResolveEntities({ record_type: "decision_involvement", filters: { involvement_id: AMBIGUOUS[0] } }) as unknown as Out;
    expect(out.meta.id_migration!.resolutions[0]!.status).toBe("ambiguous_across_releases");
    expect(out.meta.id_migration!.resolutions[0]!.new_id).toBeUndefined();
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
describe("ids de secção (chunk_id) da 0.22.0 contra o mapa do KG v4.0.0", () => {
  const gone = (
    JSON.parse(readFileSync(new URL("./__fixtures__/served-0.22.0-gone-chunk-ids.json", import.meta.url), "utf-8")) as { gone: string[] }
  ).gone;
  const servedChunks = new Set(
    readFileSync(new URL("../../data/publish/indexes/mcp_chunks.jsonl", import.meta.url), "utf-8")
      .split("\n")
      .filter((l) => l.trim())
      .map((l) => (JSON.parse(l) as { chunk_id: string }).chunk_id)
  );

  it("a base do mapa é a release anterior ao pino (v3.1.0)", () => {
    expect(MAP_BASE_RELEASE).toBe("v3.1.0");
  });

  it("334 ids desaparecidos: 267 resolvem-se (com a ressalva da base), 67 ficam declarados fora do mapa", () => {
    expect(gone).toHaveLength(334);
    const counts: Record<string, number> = {};
    const bad: string[] = [];
    for (const id of gone) {
      const r = resolveSupersededId("section", id, "v2.0.0");
      counts[r.status] = (counts[r.status] ?? 0) + 1;
      if (r.status === "migrated" && !servedChunks.has(r.new_id!)) bad.push(`${id} → ${r.new_id} não servido`);
      if (r.status === "migrated" || r.status === "removed_in_source") {
        if (r.asserted_from !== "v3.1.0" || !r.caveat) bad.push(`${id}: sem a ressalva da base`);
      }
      if (r.status === "not_in_map" && !/Lacuna declarada ao KG/.test(r.note)) bad.push(`${id}: not_in_map sem lacuna declarada`);
      if (r.status === "ambiguous_across_releases") bad.push(`${id}: ambíguo`);
    }
    expect(bad, `\n${bad.join("\n")}`).toEqual([]);
    expect((counts.migrated ?? 0) + (counts.removed_in_source ?? 0)).toBe(267);
    expect(counts.not_in_map).toBe(67);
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

  it("as duas decisões do cap. 10 passam a us07 (same_decision)", () => {
    const rows = loadIdMigrations().filter((r) => r.kind === "decision_involvement" && /^DI-10-cap-2f8c361d05-/.test(r.old_id));
    expect(rows.map((r) => r.new_id).sort()).toEqual(["DI-10-us07-2f8c361d05-appsec-engineer", "DI-10-us07-2f8c361d05-tech-lead"]);
    for (const r of rows) expect(servedNow.has(r.new_id!)).toBe(true);
  });
});

function gone022Resolvable(): string {
  const gone = (
    JSON.parse(readFileSync(new URL("./__fixtures__/served-0.22.0-gone-chunk-ids.json", import.meta.url), "utf-8")) as { gone: string[] }
  ).gone;
  return gone.find((id) => resolveSupersededId("section", id).status === "migrated")!;
}
