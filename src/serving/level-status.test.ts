/**
 * 0.23.0 — CONTRATO DE CONSUMO v3.0 (KG v3.0.0, Manual v1.18.0).
 *
 * O booleano `applicable_levels` continua `true` só para `obrigatorio`, mas `false` deixou de
 * querer dizer «não aplicável»: pode ser `recomendado`. Antes do re-pino, a selecção dizia
 * «não aplicável a L1» de 7 requisitos que o Manual recomenda a L1. Estes testes fecham a
 * classe: em nenhuma superfície um recomendado sai como não aplicável, nem um não aplicável
 * como recomendado, e as linhas que delegam a aprovação não voltam a afirmar aprovadores.
 *
 * 0.24.0 (KG v3.1.0, Manual v1.19.0): DEP-011 e DEP-012 passam a obrigatórios em L1 (e ENC-003,
 * antes não aplicável). Os recomendados de L1 são agora 5. O exemplo de recomendado passa a DEP-014.
 */
import { describe, it, expect } from "vitest";
import { runSelection } from "./selection.js";
import { buildActivationVocabulary } from "./activation-vocabulary.js";
import { getOntologyData, levelStatusOf } from "../tools/ontology-loader.js";
import { handleExplainTopic } from "../tools/explain-topic.js";
import { _resolveConsultResult } from "../tools/consult-security-requirements.js";
import { handleGetGuideByRole } from "../tools/get-guide-by-role.js";

const LEVELS = ["L1", "L2", "L3"] as const;
const ontology = getOntologyData();
const recommendedAt = (level: (typeof LEVELS)[number]) =>
  ontology.requirements.filter((r) => levelStatusOf(r, level) === "recomendado").map((r) => r.requirement_id).sort();

describe("level_status — dados do pino", () => {
  it("todo o requisito declara level_status nos três níveis, e obrigatorio ⇔ applicable_levels true", () => {
    const offenders: string[] = [];
    for (const r of ontology.requirements) {
      for (const l of LEVELS) {
        const st = r.level_status?.[l];
        if (st === undefined) offenders.push(`${r.requirement_id}@${l}: sem level_status`);
        else if ((st === "obrigatorio") !== (r.applicable_levels[l] === true))
          offenders.push(`${r.requirement_id}@${l}: level_status=${st} mas applicable_levels=${r.applicable_levels[l]}`);
      }
    }
    expect(offenders, `\n${offenders.join("\n")}`).toEqual([]);
  });

  it("os recomendados do pino são os 6 de L1 do KG v4.1.0 (CNT-012 passa de «só L3» a recomendado em L1)", () => {
    // KG v3.1.0: 5 (DEP-011 e DEP-012 passaram a obrigatórios). KG v4.1.0 (Manual v1.22.0): + CNT-012.
    expect(recommendedAt("L1")).toEqual(["CNT-012", "DEP-014", "GOV-013", "REQ-AGN-003", "REQ-AGN-004", "TRN-007"]);
    expect(recommendedAt("L2")).toEqual([]);
    expect(recommendedAt("L3")).toEqual([]);
  });
});

describe("selecção — recomendado tem banda própria, fora de excluded_by_level", () => {
  it("varre concerns × níveis: nenhum recomendado em excluded_by_level, nenhum não aplicável em recommended_at_level", () => {
    const vocab = buildActivationVocabulary();
    const offenders: string[] = [];
    for (const entry of vocab.concerns.values) {
      for (const level of LEVELS) {
        const r = runSelection({ risk_level: level, concerns: [String(entry.value)] });
        for (const g of r.excluded_by_level)
          for (const id of g.requirement_ids) {
            const req = ontology.requirements.find((x) => x.requirement_id === id)!;
            if (levelStatusOf(req, level) !== "nao_aplicavel") offenders.push(`${entry.value}@${level}: ${id} em excluded_by_level é ${levelStatusOf(req, level)}`);
          }
        for (const g of r.recommended_at_level)
          for (const id of g.requirement_ids) {
            const req = ontology.requirements.find((x) => x.requirement_id === id)!;
            if (levelStatusOf(req, level) !== "recomendado") offenders.push(`${entry.value}@${level}: ${id} em recommended_at_level é ${levelStatusOf(req, level)}`);
          }
        const selected = new Set(r.selected.map((s) => s.requirement_id));
        for (const g of r.recommended_at_level)
          for (const id of g.requirement_ids) if (selected.has(id)) offenders.push(`${entry.value}@${level}: ${id} recomendado e seleccionado`);
      }
    }
    expect(offenders, `\n${offenders.join("\n")}`).toEqual([]);
  });

  it("por estrutura (categorias CNT, DEP, GOV, TRN, AGN) a L1, os recomendados aparecem todos na banda, com razão de recomendado", () => {
    const r = runSelection({ risk_level: "L1", categories: ["CNT", "DEP", "GOV", "TRN", "AGN"] } as Parameters<typeof runSelection>[0]);
    const ids = r.recommended_at_level.flatMap((g) => g.requirement_ids).sort();
    expect(ids).toEqual(recommendedAt("L1"));
    for (const g of r.recommended_at_level) expect(g.reason).toMatch(/RECOMENDADO a L1/);
    for (const g of r.excluded_by_level) expect(g.reason).toMatch(/level_status = nao_aplicavel/);
  });
});

describe("explain_topic e consult — recomendado declarado, não exigido", () => {
  it("explain_topic: DEP-014 é recomendado a L1, obrigatório a L2/L3; DEP-011 passou a obrigatório nos três", () => {
    const out = handleExplainTopic({ category: "DEP", risk_level: "L1", limit: 200 }) as unknown as {
      requirements: { values: Array<{ requirement_id: string; applies_at: string[]; recommended_at?: string[]; applies_to_your_level?: boolean; status_at_your_level?: string }> };
    };
    const dep014 = out.requirements.values.find((v) => v.requirement_id === "DEP-014")!;
    expect(dep014.applies_at).toEqual(["L2", "L3"]);
    expect(dep014.recommended_at).toEqual(["L1"]);
    expect(dep014.applies_to_your_level).toBe(false);
    expect(dep014.status_at_your_level).toBe("recomendado");
    const dep011 = out.requirements.values.find((v) => v.requirement_id === "DEP-011")!;
    expect(dep011.applies_at).toEqual(["L1", "L2", "L3"]);
    expect(dep011.recommended_at).toBeUndefined();
    expect(dep011.status_at_your_level).toBe("obrigatorio");
    const dep001 = out.requirements.values.find((v) => v.requirement_id === "DEP-001");
    if (dep001) expect(dep001.recommended_at).toBeUndefined();
  });

  it("consult L1 sem concerns declara os recomendados fora de requirements", () => {
    const res = _resolveConsultResult({ risk_level: "L1" }, ontology);
    expect(res.recommended_at_level?.requirement_ids).toEqual(recommendedAt("L1"));
    const inReqs = new Set(res.requirements.map((r) => r.requirement_id));
    for (const id of recommendedAt("L1")) expect(inReqs.has(id)).toBe(false);
  });

  it("consult L2 não traz banda de recomendados (não há nenhum)", () => {
    expect(_resolveConsultResult({ risk_level: "L2" }, ontology).recommended_at_level).toBeUndefined();
  });
});

describe("get_guide_by_role — linhas que delegam e histórias sem atribuições", () => {
  type GuideOut = {
    decision_involvements?: {
      values: Array<{ kind: string; anchor: string }>;
      delegated_lines?: { total: number; values: Array<{ anchor: string; cited_authority: string[]; roles_not_asserted: string[]; this_role?: string }> };
    };
    stories_without_assignments?: { total: number; published_total: number; declared_by_source?: number; values: Array<{ story_id: string; roles_named: string[] }> };
  };
  // KG v4.1.0: a linha do cap. 10 desceu de :40 para :38 (revisão do capítulo); o texto é o mesmo go/no-go.
  const goNoGo = ["05-dependencias-sbom-sca/aplicacao-lifecycle.md:37", "10-testes-seguranca/aplicacao-lifecycle.md:38"];

  it("o Product Owner deixa de ser aprovador do go/no-go (caps. 05 e 10): as linhas vêm como delegadas, papel não afirmado", () => {
    const out = handleGetGuideByRole({ risk_level: "L2", role: "product-owner" }) as unknown as GuideOut;
    const approves = (out.decision_involvements?.values ?? []).filter((v) => v.kind === "approves").map((v) => v.anchor);
    for (const a of goNoGo) expect(approves).not.toContain(a);
    const all = (ontology.decisionInvolvements ?? []).filter((d) => d.role_id === "product-owner" && d.kind === "approves").map((d) => d.anchor);
    for (const a of goNoGo) expect(all).not.toContain(a);
    const dl = out.decision_involvements?.delegated_lines;
    expect(dl).toBeDefined();
    for (const a of goNoGo) {
      const line = dl!.values.find((v) => v.anchor === a);
      expect(line, a).toBeDefined();
      expect(line!.this_role).toBe("named_not_asserted");
      expect(line!.cited_authority.length).toBeGreaterThan(0);
    }
  });

  it("sem filtro de papel serve todas as linhas que delegam, cada uma com a alçada citada", () => {
    const out = handleGetGuideByRole({ risk_level: "L2" }) as unknown as GuideOut;
    const dl = out.decision_involvements!.delegated_lines!;
    expect(dl.total).toBe(ontology.decisionDelegatedLines!.items.length);
    for (const v of dl.values) expect(v.cited_authority.length, v.anchor).toBeGreaterThan(0);
  });

  it("as histórias sem atribuições são declaradas — e a contagem servida bate com a da fonte", () => {
    const out = handleGetGuideByRole({ risk_level: "L2" }) as unknown as GuideOut;
    // KG v4.1.0: o Manual v1.23.0 deixa 0 histórias sem atribuições (Codex). A banda é omitida, e a
    // fonte não declara nenhuma. O resto do teste vale quando houver.
    const withAssignment = new Set(ontology.assignments.map((a) => a.user_story_id));
    const orphans = (ontology.userStories ?? []).filter((u) => u.id !== undefined && !withAssignment.has(u.id));
    if (orphans.length === 0) {
      expect(out.stories_without_assignments).toBeUndefined();
      expect(ontology.assignmentExtractionDeclarations?.summary["story_without_assignments"] ?? 0).toBe(0);
      return;
    }
    const band = out.stories_without_assignments!;
    expect(band.declared_by_source).toBe(band.published_total);
    expect(band.total).toBe(band.published_total);
    for (const v of band.values) expect(v.roles_named.length, v.story_id).toBeGreaterThan(0);
    const qa = handleGetGuideByRole({ risk_level: "L2", role: "qa" }) as unknown as GuideOut;
    expect(qa.stories_without_assignments!.values.every((v) => v.roles_named.includes("qa"))).toBe(true);
  });
});
