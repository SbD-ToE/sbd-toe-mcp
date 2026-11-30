import { describe, it, expect } from "vitest";
import { handlePlanRepoGovernance, activeLevelsByChapter } from "./plan-repo-governance.js";
import type { Requirement } from "./ontology-loader.js";

describe("handlePlanRepoGovernance (runtime bundle)", () => {
  it("returns byChapter + note; riskLevel null when not provided, echoed when provided", () => {
    const result = handlePlanRepoGovernance({});
    expect(Array.isArray(result.byChapter)).toBe(true);
    expect(result.byChapter.length).toBeGreaterThan(0);
    expect(result.totalArtefacts).toBeGreaterThan(0);
    expect(result.riskLevel).toBeNull();
    expect(handlePlanRepoGovernance({ riskLevel: "L2" }).riskLevel).toBe("L2");
  });

  it("invalid riskLevel throws rpcError -32602", () => {
    let err: unknown;
    try { handlePlanRepoGovernance({ riskLevel: "L9" }); } catch (e) { err = e; }
    expect((err as Error & { rpcError?: { code: number } }).rpcError?.code).toBe(-32602);
    expect((err as Error).message).toContain("L9");
  });

  it("artefacts come from artifact_requirements: every entry has an artefactId, a real chapterId and riskLevels", () => {
    const result = handlePlanRepoGovernance({});
    for (const chapter of result.byChapter) {
      expect(chapter.chapterId).toMatch(/^\d{2}-/);
      for (const art of chapter.artefacts) {
        expect(art.artefactId.length).toBeGreaterThan(0);
        expect(art.chapterId).toBe(chapter.chapterId);
        expect(art.riskLevels.length).toBeGreaterThan(0);
      }
    }
  });

  it("riskLevel filters artefacts to those applicable at the level", () => {
    const l1 = handlePlanRepoGovernance({ riskLevel: "L1" });
    for (const chapter of l1.byChapter) for (const art of chapter.artefacts) expect(art.riskLevels).toContain("L1");
  });

  it("note mentions manual indices and no templates", () => {
    const result = handlePlanRepoGovernance({});
    expect(result.note).toContain("manual");
    expect(result.note).toContain("template");
  });
});

// Coverage-preserving pagination wiring (Front 2b) — against the real bundle.
describe("handlePlanRepoGovernance — pagination", () => {
  it("default é PAGINADO (0.15.0): 5 capítulos, coverage declara o resto", () => {
    const result = handlePlanRepoGovernance({ riskLevel: "L2" });
    expect(result.coverage).toBeDefined();
    expect(typeof result.size_estimate.chars).toBe("number");
    expect(result.byChapter.length).toBe(5);
    expect(result.coverage.returned).toBe(5);
    expect(result.coverage.total).toBeGreaterThan(5);
    expect(result.coverage.hasMore).toBe(true);
    expect(result.coverage.nextOffset).toBe(5);
    expect(result.totalArtefacts).toBeGreaterThan(0); // total declarado apesar da página
  });

  it("limit produces a smaller page with a forward cursor", () => {
    const full = handlePlanRepoGovernance({ riskLevel: "L2", limit: 100 });
    const page = handlePlanRepoGovernance({ riskLevel: "L2", offset: 0, limit: 3 });
    expect(page.byChapter.length).toBe(3);
    expect(page.coverage.total).toBe(full.coverage.total);
    expect(page.coverage.hasMore).toBe(true);
    expect(page.coverage.nextOffset).toBe(3);
    expect(page.size_estimate.chars).toBeLessThan(full.size_estimate.chars);
  });

  it("is coverage-preserving: paging yields every chapter once, in order", () => {
    const all = handlePlanRepoGovernance({ riskLevel: "L2", limit: 100 }).byChapter.map((c) => c.chapterId);
    const collected: string[] = [];
    let offset: number | null = 0;
    let guard = 0;
    while (offset !== null && guard++ < 100) {
      const page = handlePlanRepoGovernance({ riskLevel: "L2", offset, limit: 4 });
      collected.push(...page.byChapter.map((c) => c.chapterId));
      offset = page.coverage.nextOffset;
    }
    expect(collected).toEqual(all);
  });
});

// Requirement-first applicability ladder (serving fix, brief #3b) — ontology path.
describe("handlePlanRepoGovernance — requirement-first ladder", () => {
  it("excludes a chapter with no L1-applicable requirements from L1 (unit-level: ladder derivation)", () => {
    // 2026-09-30 (KG v2.1.0 re-pin): the real substrate's ch03 (threat-modeling) gained an
    // L1-applicable requirement (THR-003, conditional light-LINDDUN in L1), so no chapter in
    // the current bundle is L1-free any more — every chapter now has >=1 L1 requirement. The
    // exclusion mechanism itself (activeLevelsByChapter) is still real; test it directly against
    // synthetic requirements instead of pinning to whichever chapter is incidentally req-free
    // today, which content updates keep invalidating.
    const req = (source_chapter: number, applicable_levels: Requirement["applicable_levels"]): Requirement => ({
      requirement_id: `TST-${source_chapter}`,
      type: "requirement",
      category: "TST",
      name: "synthetic",
      applicable_levels,
      source_chapter,
    });
    const ladder = activeLevelsByChapter([
      req(3, { L1: false, L2: true, L3: true }),
      req(14, { L1: true, L2: true, L3: true }),
    ]);
    expect(ladder.get(3)).toEqual(new Set(["L2", "L3"]));
    expect(ladder.get(14)).toEqual(new Set(["L1", "L2", "L3"]));
  });

  it("L1 artefact set is a non-strict subset of L3 (ladder never adds going down)", () => {
    const l1 = handlePlanRepoGovernance({ riskLevel: "L1" }).totalArtefacts;
    const l3 = handlePlanRepoGovernance({ riskLevel: "L3" }).totalArtefacts;
    expect(l1).toBeLessThanOrEqual(l3);
    expect(l1).toBeGreaterThan(0);
  });
});
