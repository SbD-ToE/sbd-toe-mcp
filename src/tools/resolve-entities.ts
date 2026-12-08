/**
 * resolve_entities
 *
 * Low-level entity resolver over the published SbD-ToE deterministic artefacts.
 *
 * Three independent sources, each with its own provenance:
 *
 *   - runtime_v0 — `data/publish/runtime/*.json` (existing requirement /
 *     control / threat / artifact / signal / antipattern record types).
 *   - runtime_v1 — `data/publish/runtime/v1/*` (AppSec Core v1 slices,
 *     control objectives, mechanisms, practices, artifacts and relations).
 *   - overlay   — `data/publish/overlay/*` (regulatory frameworks,
 *     obligations, mappings and playbooks).
 *
 * The routing is decided by `record_type`. Each branch loads only what it
 * needs, so an absent overlay or a missing runtime/v1 directory affects only
 * the corresponding record types.
 */

import {
  RuntimeV1AssetMissingError,
  getG2Runtime,
  type AppSecRelation,
  type AppSecSlice,
  type ArtifactV1,
  type ControlObjectiveV1,
  type G2RuntimeData,
  type MechanismV1,
  type PracticeV1
} from "./g2-runtime-loader.js";
import { servedKgReleaseTag, servingServerVersion } from "../version-info.js";
import { getOntologyData } from "./ontology-loader.js";
import {
  getRegulatoryOverlay,
  type RegulatoryFramework,
  type RegulatoryMapping,
  type RegulatoryObligation,
  type RegulatoryOverlayData,
  type RegulatoryPlaybook
} from "./regulatory-overlay-loader.js";
import { ID_MIGRATIONS_PATH, cumulativeRefs, kindsOf, mapBaseRelease, loadIdMigrations, migrationReleases, resolveSupersededId } from "../serving/id-migration.js";
import type { Affordance } from "../serving/protocol-envelope.js";
import { resolveEntitiesAffordances } from "../serving/affordances.js";
import {
  describeRequirementCitation,
  describeRequirementGap,
  type RequirementCitationNote,
  type RequirementGap
} from "../serving/requirement-id.js";

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

interface ComparisonOp {
  gte?: number;
  lte?: number;
  in?: unknown[];
}

function isComparisonOp(v: unknown): v is ComparisonOp {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
  const keys = Object.keys(v);
  return keys.some((k) => k === "gte" || k === "lte" || k === "in");
}

export interface McpProvenance {
  /** 0.20.0-beta.23: versão do SERVIDOR que produziu esta resposta (≠ `kg`, o conhecimento servido). */
  server: string;
  /** Compact version stamp: kg release_tag of the served pin (0.13.0). */
  kg: string;
  content_type: "canonical" | "derived" | "inferred";
  produced_by: string;
  source_data: string;
  note: string;
}

export interface ResolveEntitiesResult {
  /** 0.17.0 (never-silent): chaves de filtro que NÃO existem no esquema do record_type. */
  unknown_filter_fields?: string[];
  /** 0.19.3 (ronda 6, item 6): record_type fora do enum — declarado, nunca total:0 silencioso. */
  unknown_record_type?: string;
  valid_record_types?: string[];
  /** Campos válidos DERIVADOS dos próprios registos (união de chaves; dot-notation = 1º segmento). */
  valid_fields?: string[];
  provenance: McpProvenance;
  record_type: string;
  entities: unknown[];
  total: number;
  limit: number;
  /** 0.23.0: índice (base 0) do primeiro registo desta página. */
  offset?: number;
  meta: {
    filtersApplied: Record<string, unknown>;
    note: string;
    /** Present when a requirement_id filter names a legacy REQ-<CAT>-NNN citation the bundle cannot resolve (declared, never silent). */
    declared_gap?: RequirementGap;
    /** Present when a requirement_id filter names a cited, unpublished base-form id (illustrative example / non-requirement token) — informative, not a gap. */
    citation_note?: RequirementCitationNote;
  };
  /** RF-H advisory band — adjacent tools the caller likely needs next (advisory; may be absent). */
  next?: Affordance[];
}

/**
 * 0.23.0 — a ÚNICA lista dos tipos v0. O tipo, as colecções servidas e o conjunto que valida o
 * `record_type` derivam daqui; estavam escritos em três sítios, e foi assim que
 * `decision_involvement` ficou anunciado por uma tool e recusado por esta.
 */
export const RUNTIME_V0_RECORD_TYPES = [
  "requirement",
  "control",
  "practice",
  "assignment",
  "user_story",
  "role",
  "phase",
  "artifact",
  "threat",
  "evidence_pattern",
  "signal",
  "antipattern",
  "requirement_control_link",
  "signal_evidence_link",
  "antipattern_requirement_link",
  "antipattern_threat_link",
  "decision_involvement"
] as const;

type RuntimeV0RecordType = (typeof RUNTIME_V0_RECORD_TYPES)[number];

type RuntimeV1RecordType =
  | "appsec_slice"
  | "control_objective"
  | "mechanism"
  | "appsec_practice"
  | "appsec_artifact"
  | "appsec_relation";

type OverlayRecordType =
  | "regulatory_framework"
  | "regulatory_obligation"
  | "regulatory_mapping"
  | "regulatory_playbook";

const RUNTIME_V1_RECORD_TYPES: ReadonlySet<RuntimeV1RecordType> = new Set([
  "appsec_slice",
  "control_objective",
  "mechanism",
  "appsec_practice",
  "appsec_artifact",
  "appsec_relation"
]);

const OVERLAY_RECORD_TYPES: ReadonlySet<OverlayRecordType> = new Set([
  "regulatory_framework",
  "regulatory_obligation",
  "regulatory_mapping",
  "regulatory_playbook"
]);

/**
 * 0.25.0 — o mapa de migração do KG como tipo próprio. Qualquer id antigo (secção/`chunk_id`, registo
 * `mcp::`/`vec::`, menção, dica, envolvimento de decisão) resolve-se aqui pelo `old_id`; sem `old_id`,
 * lista as linhas do mapa (paginado, filtrável por `kind`, `cause`, `new_id`).
 */
export const ID_MIGRATION_RECORD_TYPE = "id_migration";

/** Todos os `record_type` que esta tool resolve (v0 + v1 + overlay + mapa de migração). */
export function validRecordTypes(): string[] {
  return [...RUNTIME_V0_RECORD_TYPES, ...RUNTIME_V1_RECORD_TYPES, ...OVERLAY_RECORD_TYPES, ID_MIGRATION_RECORD_TYPE].sort();
}

export function isRuntimeV1RecordType(value: string): value is RuntimeV1RecordType {
  return RUNTIME_V1_RECORD_TYPES.has(value as RuntimeV1RecordType);
}

export function isOverlayRecordType(value: string): value is OverlayRecordType {
  return OVERLAY_RECORD_TYPES.has(value as OverlayRecordType);
}

let _runtimeV0Cache: unknown[] | undefined;

function withRecordType(record_type: string, items: unknown[]): unknown[] {
  return items.map((item) =>
    typeof item === "object" && item !== null
      ? { record_type, ...(item as Record<string, unknown>) }
      : item
  );
}

function loadRuntimeV0Items(): unknown[] {
  if (_runtimeV0Cache) return _runtimeV0Cache;

  const ontology = getOntologyData();
  // Record<…> sobre a lista única: um tipo acrescentado à lista sem colecção não compila.
  const collections: Record<RuntimeV0RecordType, unknown[]> = {
    requirement: ontology.requirements,
    control: ontology.controls,
    practice: ontology.practices ?? [],
    assignment: ontology.assignments,
    user_story: ontology.userStories,
    role: ontology.roles,
    phase: ontology.phases ?? [],
    artifact: ontology.artifacts ?? [],
    threat: ontology.threats,
    evidence_pattern: ontology.evidencePatterns ?? [],
    signal: ontology.signals ?? [],
    antipattern: ontology.antipatterns ?? [],
    requirement_control_link: ontology.requirementControlLinks ?? [],
    signal_evidence_link: ontology.signalEvidenceLinks ?? [],
    antipattern_requirement_link: ontology.antipatternRequirementLinks ?? [],
    antipattern_threat_link: ontology.antipatternThreatLinks ?? [],
    // handover 2026-11-15, achado 1: filtrável por role_id, bundle_id, kind.
    decision_involvement: ontology.decisionInvolvements ?? []
  };

  _runtimeV0Cache = RUNTIME_V0_RECORD_TYPES.flatMap((record_type) =>
    withRecordType(record_type, collections[record_type])
  );
  return _runtimeV0Cache;
}

function clearRuntimeV0CacheForTests(): void {
  _runtimeV0Cache = undefined;
}

export const __internal = {
  clearRuntimeV0CacheForTests
};

function selectV1Items(
  recordType: RuntimeV1RecordType,
  data: G2RuntimeData
): unknown[] {
  switch (recordType) {
    case "appsec_slice":
      return withRecordType(recordType, data.slices as unknown as AppSecSlice[]);
    case "control_objective":
      return withRecordType(recordType, data.controlObjectives as unknown as ControlObjectiveV1[]);
    case "mechanism":
      return withRecordType(recordType, data.mechanisms as unknown as MechanismV1[]);
    case "appsec_practice":
      return withRecordType(recordType, data.practices as unknown as PracticeV1[]);
    case "appsec_artifact":
      return withRecordType(recordType, data.artifacts as unknown as ArtifactV1[]);
    case "appsec_relation":
      return withRecordType(recordType, data.relations as unknown as AppSecRelation[]);
  }
}

function selectOverlayItems(
  recordType: OverlayRecordType,
  data: RegulatoryOverlayData
): unknown[] {
  switch (recordType) {
    case "regulatory_framework":
      return withRecordType(recordType, data.frameworks as unknown as RegulatoryFramework[]);
    case "regulatory_obligation":
      return withRecordType(recordType, data.obligations as unknown as RegulatoryObligation[]);
    case "regulatory_mapping":
      return withRecordType(recordType, data.mappings as unknown as RegulatoryMapping[]);
    case "regulatory_playbook":
      return withRecordType(recordType, data.playbooks as unknown as RegulatoryPlaybook[]);
  }
}

function resolvePath(obj: unknown, path: string): unknown {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function matchesFilter(item: unknown, key: string, filterValue: unknown): boolean {
  const fieldVal = resolvePath(item, key);

  if (isComparisonOp(filterValue)) {
    if ("gte" in filterValue && filterValue.gte !== undefined) {
      const n = typeof fieldVal === "number" ? fieldVal : Number.NaN;
      if (Number.isNaN(n) || n < filterValue.gte) return false;
    }
    if ("lte" in filterValue && filterValue.lte !== undefined) {
      const n = typeof fieldVal === "number" ? fieldVal : Number.NaN;
      if (Number.isNaN(n) || n > filterValue.lte) return false;
    }
    if ("in" in filterValue && Array.isArray(filterValue.in)) {
      if (!filterValue.in.includes(fieldVal)) return false;
    }
    return true;
  }

  if (Array.isArray(fieldVal)) {
    return fieldVal.includes(filterValue);
  }

  return fieldVal === filterValue;
}

function matchesAllFilters(item: unknown, filters: Record<string, unknown>): boolean {
  for (const [key, value] of Object.entries(filters)) {
    if (!matchesFilter(item, key, value)) return false;
  }
  return true;
}

const DEFAULT_NOTE =
  "Entities resolved from the published deterministic runtime bundle. Filters support dot-notation for nested fields, {gte,lte} for numeric comparisons, {in:[...]} for membership and direct array membership checks.";

export function _resolveEntities(
  args: Record<string, unknown>,
  items: unknown[],
  options: { note?: string } = {}
): Omit<ResolveEntitiesResult, "provenance"> {
  const recordType = args["record_type"];
  if (typeof recordType !== "string" || recordType.trim().length === 0) {
    throw Object.assign(
      new Error('Missing required parameter: "record_type".'),
      { rpcError: { code: -32602, message: 'Missing required parameter: "record_type".' } }
    );
  }

  const rawLimit = args["limit"];
  const limit =
    typeof rawLimit === "number" && rawLimit > 0
      ? Math.min(Math.round(rawLimit), MAX_LIMIT)
      : DEFAULT_LIMIT;

  // 0.23.0: `offset` — a segunda página que esta superfície não tinha. Fora do intervalo ⇒ página
  // vazia com o total inteiro (nunca erro, nunca total errado).
  const rawOffset = args["offset"];
  const offset = typeof rawOffset === "number" && rawOffset > 0 ? Math.floor(rawOffset) : 0;

  const rawFilters = args["filters"];
  const filters: Record<string, unknown> =
    typeof rawFilters === "object" && rawFilters !== null && !Array.isArray(rawFilters)
      ? (rawFilters as Record<string, unknown>)
      : {};

  // 0.17.0 (never-silent, achado 2 da ronda 2): valida as CHAVES de filtro contra o
  // esquema real do record_type — derivado da união de chaves dos próprios registos
  // (nada hardcoded; dot-notation valida o 1º segmento: applicable_levels.L2 ✓).
  let unknownFilterFields: string[] = [];
  let validFieldsForType: string[] = [];
  if (filters && typeof filters === "object" && Object.keys(filters as object).length > 0) {
    const fieldSet = new Set<string>();
    // 0.21 (achado colateral da §1): o esquema deriva-se dos registos DESTE record_type —
    // a cache v0 junta todos os tipos e os 100 primeiros itens eram requirements/controls,
    // pelo que um filtro válido de evidence_pattern (maps_to_control_id) era anunciado como
    // desconhecido ao mesmo tempo que era APLICADO (o total dizia uma coisa, o aviso outra).
    const ofType = (items as Array<Record<string, unknown>>).filter(
      (it) => it && typeof it === "object" && (!("record_type" in it) || it["record_type"] === recordType)
    );
    for (const it of ofType.slice(0, 100)) {
      for (const k of Object.keys(it)) fieldSet.add(k);
    }
    validFieldsForType = [...fieldSet].sort();
    unknownFilterFields = Object.keys(filters as Record<string, unknown>).filter(
      (k) => !fieldSet.has(k.split(".")[0] ?? k)
    );
  }

  const matched = items.filter((item) => {
    if (typeof item !== "object" || item === null) return false;
    const rt = (item as Record<string, unknown>)["record_type"];
    if (rt !== recordType) return false;
    return matchesAllFilters(item, filters);
  });

  const STRIP_FIELDS = new Set(["confidence", "warnings", "evidence", "record_type"]);
  const ARRAY_CAP = 8;
  const entities = matched.slice(offset, offset + limit).map((item) => {
    if (typeof item !== "object" || item === null) return item;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(item as Record<string, unknown>)) {
      if (STRIP_FIELDS.has(key)) continue;
      if (value === null || (Array.isArray(value) && value.length === 0)) continue;
      out[key] = Array.isArray(value) && value.length > ARRAY_CAP ? value.slice(0, ARRAY_CAP) : value;
    }
    return out;
  });

  return {
    ...(unknownFilterFields.length > 0
      ? {
          unknown_filter_fields: unknownFilterFields,
          valid_fields: validFieldsForType,
        }
      : {}),
    record_type: recordType,
    entities,
    total: matched.length,
    limit,
    offset,
    meta: {
      filtersApplied: filters,
      note: options.note ?? DEFAULT_NOTE + (unknownFilterFields.length > 0 ? " AVISO: unknown_filter_fields presentes — o total NÃO reflecte esses campos; usa valid_fields." : ""),
    }
  };
}

const RUNTIME_V0_PROVENANCE: McpProvenance = {
  kg: servedKgReleaseTag(),
      server: servingServerVersion(),
  content_type: "canonical",
  produced_by: "direct_runtime_lookup",
  source_data: "data/publish/runtime/*.json",
  note: "Entities are canonical deterministic runtime records, projected only for response compactness."
};

const RUNTIME_V1_PROVENANCE: McpProvenance = {
  kg: servedKgReleaseTag(),
      server: servingServerVersion(),
  content_type: "canonical",
  produced_by: "direct_runtime_v1_lookup",
  source_data: "data/publish/runtime/v1/*",
  note:
    "Entities are AppSec Core v1 records loaded from data/publish/runtime/v1/ with manifest-checked counts. " +
    "Names are surfaced only when manual_rastreabilidade.jsonl publishes them — never invented."
};

const OVERLAY_PROVENANCE_PUBLISHED: McpProvenance = {
  kg: servedKgReleaseTag(),
      server: servingServerVersion(),
  content_type: "canonical",
  produced_by: "direct_overlay_lookup",
  source_data: "data/publish/overlay/*",
  note:
    "Regulatory overlay records are loaded from data/publish/overlay/. The overlay is an external normative cross-check, not an SbD-ToE compliance claim."
};

const OVERLAY_PROVENANCE_ABSENT: McpProvenance = {
  kg: servedKgReleaseTag(),
      server: servingServerVersion(),
  content_type: "canonical",
  produced_by: "direct_overlay_lookup",
  source_data: "data/publish/overlay/* (absent)",
  note:
    "Regulatory overlay artefacts are not published in this deployment. No regulatory record types are available."
};

function emptyOverlayResult(
  recordType: string,
  args: Record<string, unknown>,
  absentReason: string
): ResolveEntitiesResult {
  const rawLimit = args["limit"];
  const limit =
    typeof rawLimit === "number" && rawLimit > 0
      ? Math.min(Math.round(rawLimit), MAX_LIMIT)
      : DEFAULT_LIMIT;
  const rawFilters = args["filters"];
  const filters: Record<string, unknown> =
    typeof rawFilters === "object" && rawFilters !== null && !Array.isArray(rawFilters)
      ? (rawFilters as Record<string, unknown>)
      : {};
  return {
    provenance: OVERLAY_PROVENANCE_ABSENT,
    record_type: recordType,
    entities: [],
    total: 0,
    limit,
    meta: {
      filtersApplied: filters,
      note: `Overlay regulatório ausente: ${absentReason}. Nenhum registo regulatório disponível.`
    }
  };
}

/**
 * COBERTURA DECLARADA (célula `pagination` da matriz).
 *
 * 0.20.0-beta.42: a superfície servia `total: 273` e devolvia 5 sem dizer que era uma fatia.
 * 0.23.0: passa a haver segunda página. O schema só tinha `limit` (tecto 200), e um conjunto
 * maior — os 210 envolvimentos de decisão, os 316 vínculos requisito→controlo — não se lia
 * inteiro por caminho nenhum. `offset` + `coverage.nextOffset`, a mesma convenção das outras
 * tools paginadas: seguir `nextOffset` até `null` devolve o todo, e `total` é sempre o inteiro.
 */
function withCoverage<T extends { entities?: unknown[]; total?: number; limit?: number; offset?: number }>(payload: T): T {
  const returned = Array.isArray(payload.entities) ? payload.entities.length : 0;
  const total = typeof payload.total === "number" ? payload.total : returned;
  const offset = typeof payload.offset === "number" ? Math.min(payload.offset, total) : 0;
  const end = offset + returned;
  const hasMore = end < total;
  return {
    ...payload,
    coverage: {
      returned,
      total,
      truncated: returned < total,
      ...(typeof payload.limit === "number" ? { limit: payload.limit } : {}),
      offset,
      nextOffset: hasMore ? end : null,
      hasMore,
      pagination: "offset",
      note: hasMore
        ? `Estás a ver ${returned} de ${total} (registos ${offset + 1}–${end}). Para o resto, repete a chamada com ` +
          `\`offset: ${end}\` e segue \`coverage.nextOffset\` até ser \`null\`; ou estreita com \`filters\`. ` +
          "Se leres estes como se fossem todos, lês uma fatia."
        : returned < total
          ? `${returned} de ${total} — última página (registos ${returned === 0 ? "nenhum" : `${offset + 1}–${end}`}); o resto está nas páginas anteriores.`
          : `${returned} de ${total} — o conjunto veio completo.`
    }
  };
}

export function handleResolveEntities(args: Record<string, unknown>): ResolveEntitiesResult {
  // RF-H: append the advisory band around the deterministic resolution (pure, ≤3).
  return { ...resolveEntitiesCore(args), next: resolveEntitiesAffordances() };
}

function resolveEntitiesCore(
  args: Record<string, unknown>
): ResolveEntitiesResult {
  const recordType = args["record_type"];
  if (typeof recordType !== "string" || recordType.trim().length === 0) {
    // Defer the structured error to _resolveEntities so the message stays consistent.
    const result = _resolveEntities(args, []);
    return { provenance: RUNTIME_V0_PROVENANCE, ...result };
  }

  if (recordType === ID_MIGRATION_RECORD_TYPE) {
    const rows = loadIdMigrations().map((r) => ({ record_type: ID_MIGRATION_RECORD_TYPE, ...r }));
    const result = _resolveEntities(args, rows, {
      note:
        "Linhas do mapa de migração de ids publicado pelo KG (data/publish/indexes/id_migrations.jsonl). Filtra por old_id para resolver um id antigo; por kind (section, record, mention, hint, decision_involvement), cause ou new_id para ler o mapa."
    });
    const oldIdFilter = result.meta.filtersApplied["old_id"];
    const asked =
      typeof oldIdFilter === "string"
        ? [oldIdFilter]
        : isComparisonOp(oldIdFilter) && Array.isArray(oldIdFilter.in)
          ? oldIdFilter.in.filter((v): v is string => typeof v === "string")
          : [];
    if (asked.length > 0) {
      const fromRelease = typeof args["from_release"] === "string" && args["from_release"].trim() ? args["from_release"].trim() : undefined;
      const kindFilter = typeof result.meta.filtersApplied["kind"] === "string" ? (result.meta.filtersApplied["kind"] as string) : undefined;
      const resolutions = [...new Set(asked)].flatMap((id) => {
        const kinds = kindFilter ? [kindFilter] : kindsOf(id);
        return (kinds.length > 0 ? kinds : ["section"]).map((k) => resolveSupersededId(k, id, fromRelease));
      });
      result.meta = {
        ...result.meta,
        id_migration: {
          source: ID_MIGRATIONS_PATH,
          map_base_release: mapBaseRelease(),
          cumulative_refs: cumulativeRefs(),
          resolutions,
          note:
            "Resolução de cada old_id pedido. Para ler o registo atual, usa o new_id na tool que serve esse tipo. " +
            "Um id ambíguo só se resolve com from_release. Ids lidos de map_base_release ou de cumulative_refs resolvem num passo (steps dá o caminho); de outra release, a linha da base leva caveat."
        }
      } as typeof result.meta;
    }
    return withCoverage({ provenance: { ...RUNTIME_V0_PROVENANCE, produced_by: "id_migration_lookup", source_data: ID_MIGRATIONS_PATH }, ...result });
  }

  if (isRuntimeV1RecordType(recordType)) {
    const data = getG2Runtime();
    const items = selectV1Items(recordType, data);
    const result = _resolveEntities(args, items, {
      note:
        "AppSec Core v1 records. Filters support dot-notation, {gte,lte}, {in:[...]} and array membership. Provenance: data/publish/runtime/v1/*."
    });
    return withCoverage({ provenance: RUNTIME_V1_PROVENANCE, ...result });
  }

  if (isOverlayRecordType(recordType)) {
    const overlay = getRegulatoryOverlay();
    if (overlay.status === "absent") {
      return emptyOverlayResult(
        recordType,
        args,
        overlay.absentReason ?? "overlay artefacts not published"
      );
    }
    const items = selectOverlayItems(recordType, overlay);
    const result = _resolveEntities(args, items, {
      note:
        "Regulatory overlay records. Filters support dot-notation, {gte,lte}, {in:[...]} and array membership. Provenance: data/publish/overlay/*."
    });
    return withCoverage({ provenance: OVERLAY_PROVENANCE_PUBLISHED, ...result });
  }


  // 0.19.3 (ronda 6, item 6): record_type VALIDADO contra o enum — valor desconhecido
  // devolve resposta DECLARADA com a lista dos válidos (mesmo tratamento dos filtros,
  // 0.17.0). Morre o total:0 silencioso; caso de teste: "ctrl_acore_alignment".
  const RUNTIME_V0_SET = new Set<string>(RUNTIME_V0_RECORD_TYPES);
  if (!RUNTIME_V0_SET.has(recordType)) {
    const valid = validRecordTypes();
    return {
      provenance: RUNTIME_V0_PROVENANCE,
      record_type: recordType,
      entities: [],
      total: 0,
      meta: {
        filtersApplied: {},
        unknown_record_type: recordType,
        valid_record_types: valid,
        note: `record_type desconhecido: "${recordType}". Válidos: ${valid.join(", ")}.`
      }
    } as unknown as ResolveEntitiesResult;
  }

  const result = _resolveEntities(args, loadRuntimeV0Items());
  // Gap (b), Codex handover 2026-08-29: an exact requirement_id filter that matches
  // nothing but names a citation the corpus carries is a DECLARED gap, not an empty page.
  const requirementIdFilter = result.meta.filtersApplied["requirement_id"];
  if (recordType === "requirement" && result.total === 0 && typeof requirementIdFilter === "string") {
    const knownRequirementIds = new Set(getOntologyData().requirements.map((r) => r.requirement_id));
    const gap = describeRequirementGap(requirementIdFilter, knownRequirementIds);
    if (gap) {
      result.meta = { ...result.meta, note: `${gap.note} ${result.meta.note}`, declared_gap: gap };
    } else {
      const citation = describeRequirementCitation(requirementIdFilter, knownRequirementIds);
      if (citation) result.meta = { ...result.meta, note: `${citation.note} ${result.meta.note}`, citation_note: citation };
    }
  }
  // 0.24.0 (contrato v3.1): um `involvement_id` que esta versão não serve pode ser um id de uma
  // release anterior. Declara-se o que o mapa de migração do KG diz dele, em vez de `total: 0` mudo.
  const involvementFilter = result.meta.filtersApplied["involvement_id"];
  if (recordType === "decision_involvement" && involvementFilter !== undefined) {
    const asked =
      typeof involvementFilter === "string"
        ? [involvementFilter]
        : isComparisonOp(involvementFilter) && Array.isArray(involvementFilter.in)
          ? involvementFilter.in.filter((v): v is string => typeof v === "string")
          : [];
    const served = new Set((getOntologyData().decisionInvolvements ?? []).map((d) => d.involvement_id));
    const missing = [...new Set(asked)].filter((id) => !served.has(id));
    if (missing.length > 0) {
      const fromRelease = typeof args["from_release"] === "string" && args["from_release"].trim() ? args["from_release"].trim() : undefined;
      const resolutions = missing.map((id) => resolveSupersededId("decision_involvement", id, fromRelease));
      result.meta = {
        ...result.meta,
        id_migration: {
          source: ID_MIGRATIONS_PATH,
          releases_covered: migrationReleases("decision_involvement"),
          resolutions,
          note:
            "Ids pedidos que esta versão não serve, resolvidos pelo mapa de migração publicado pelo KG. " +
            "Para ler o registo atual, repete o filtro com o `new_id`. Um id ambíguo só se resolve com `from_release`."
        }
      } as typeof result.meta;
    }
  }
  return withCoverage({ provenance: RUNTIME_V0_PROVENANCE, ...result });
}

export { RuntimeV1AssetMissingError };
