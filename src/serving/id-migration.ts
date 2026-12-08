/**
 * 0.24.0 — CONTRATO DE CONSUMO v3.1 (0.26.0: v4.1, mapa cumulativo e base declarada no artefacto) (KG v3.1.0): o mapa de migração de ids ao serviço do consumidor.
 *
 * O KG v3.0.0 mudou o esquema de `involvement_id` (o id deixou de levar o número da linha). Quem
 * guardou um id servido pela 0.22.0 (KG v2.0.0) ou anterior não o encontrava: o filtro devolvia
 * `total: 0`, sem dizer que o id existira. O KG v3.1.0 publica `id_migrations.jsonl` com as
 * linhas de `decision_involvement` desde o v1.12.0 e o campo `baseline_refs`: a lista das releases
 * em que o `old_id` tem esse sucessor. Um id com número de linha só é único dentro da sua release;
 * 8 `old_id` designam decisões diferentes em releases diferentes e têm uma linha por sucessor.
 *
 * Este módulo só lê e declara: não adivinha o sucessor de um id ambíguo, não inventa um id para um
 * envolvimento removido da fonte. A desambiguação é por `from_release` (a release de onde o id foi
 * lido), que filtra pelas linhas cujo `baseline_refs` a contém.
 */
import { existsSync, readFileSync } from "node:fs";
import { resolveAppPath } from "../config.js";

export const ID_MIGRATIONS_PATH = "data/publish/indexes/id_migrations.jsonl";

export interface IdMigrationRow {
  kind: string;
  old_id: string;
  new_id: string | null;
  cause: string;
  contract?: string;
  baseline_refs?: string[];
  /** Contrato v4.1: a base do mapa, declarada em cada linha. */
  base_release?: string;
  /** Contrato v4.1, linhas `cumulative`: o caminho do id; a causa que decide é a do último passo. */
  steps?: Array<{ release: string; cause: string }>;
  anchor_text?: string;
  source_path?: string;
}

export const PUBLICATION_MANIFEST_PATH = "data/publish/indexes/publication_manifest.json";

export interface IdMigrationsManifest {
  path?: string;
  base_release?: string;
  cumulative_refs?: string[];
  contract?: string;
}

let _manifest: IdMigrationsManifest | undefined;

/** A entrada `id_migrations` do `publication_manifest.json` (contrato v4.1). */
export function idMigrationsManifest(): IdMigrationsManifest {
  if (_manifest) return _manifest;
  const path = resolveAppPath(PUBLICATION_MANIFEST_PATH);
  if (!existsSync(path)) return (_manifest = {});
  const m = JSON.parse(readFileSync(path, "utf-8")) as { id_migrations?: IdMigrationsManifest };
  return (_manifest = m.id_migrations ?? {});
}

let _rows: IdMigrationRow[] | undefined;

export function loadIdMigrations(): IdMigrationRow[] {
  if (_rows) return _rows;
  const path = resolveAppPath(ID_MIGRATIONS_PATH);
  if (!existsSync(path)) return (_rows = []);
  const text: string = readFileSync(path, "utf-8");
  const rows = text
    .split("\n")
    .map((l: string) => l.trim())
    .filter((l: string) => l.length > 0)
    .map((l: string) => JSON.parse(l) as IdMigrationRow)
    .filter((r: IdMigrationRow) => typeof r.old_id === "string" && typeof r.kind === "string");
  _rows = rows;
  return rows;
}

/**
 * A base do mapa: linhas sem `baseline_refs` são relativas a ela. Até à 0.25.0 era uma constante
 * escrita à mão a cada re-pino (o artefacto não a declarava). Desde o contrato v4.1 (KG v4.1.0) vem
 * do próprio artefacto: `publication_manifest.id_migrations.base_release`, repetida em cada linha.
 * Sem ela não há valor de recurso: o servidor recusa resolver, porque uma base errada faz migrar ids
 * para o sítio errado sem aviso.
 */
export function mapBaseRelease(): string {
  const declared = idMigrationsManifest().base_release;
  if (typeof declared === "string" && declared.length > 0) return declared;
  if (loadIdMigrations().length === 0) return "";
  throw new Error(
    "id_migrations: o publication_manifest não declara `id_migrations.base_release` (contrato v4.1). " +
      "Sem a base o mapa não se pode aplicar; o bundle pinado não cumpre o contrato."
  );
}

/** As releases que o mapa cobre de forma cumulativa (contrato v4.1): ids lidos delas resolvem num passo. */
export function cumulativeRefs(): string[] {
  const refs = idMigrationsManifest().cumulative_refs;
  return Array.isArray(refs) ? [...refs] : [];
}

/** O que o id designa, por `kind` do mapa, para as notas. */
const KIND_NOUN: Record<string, string> = {
  decision_involvement: "envolvimento de decisão",
  section: "secção (chunk_id)",
  record: "registo de índice (mcp::/vec::)",
  mention: "menção de entidade",
  hint: "dica de relação",
  assignment: "atribuição de história",
  overlay_mapping: "mapeamento do overlay regulatório",
  practice: "prática",
  semantic_relation: "relação semântica",
  concept: "conceito semântico"
};
const nounOf = (kind: string): string => KIND_NOUN[kind] ?? kind;

export type MigrationStatus = "migrated" | "removed_in_source" | "ambiguous_across_releases" | "not_in_map";

export interface IdMigrationResolution {
  old_id: string;
  kind: string;
  asserted_from?: string;
  caveat?: string;
  status: MigrationStatus;
  /** O id atual a usar; só quando há exatamente um sucessor não nulo. */
  new_id?: string;
  cause?: string;
  /** Linhas `cumulative`: o caminho do id desde a release lida. */
  steps?: Array<{ release: string; cause: string }>;
  from_release?: string;
  /** Um sucessor por release, quando o id é ambíguo e `from_release` não o resolve. */
  candidates?: Array<{ new_id: string | null; cause: string; baseline_refs: string[]; anchor_text?: string }>;
  anchor_text?: string;
  source_path?: string;
  note: string;
}

const hasRefs = (r: IdMigrationRow): boolean => Array.isArray(r.baseline_refs) && r.baseline_refs.length > 0;
const refsOf = (r: IdMigrationRow): string[] => (hasRefs(r) ? r.baseline_refs! : [mapBaseRelease()]);
/** Numa linha `cumulative` a causa que decide é a do último passo (contrato v4.1). */
const decidingCause = (r: IdMigrationRow): string =>
  r.cause === "cumulative" && Array.isArray(r.steps) && r.steps.length > 0 ? r.steps[r.steps.length - 1]!.cause : r.cause;

/** Releases que o mapa cobre para um `kind` (para declarar `from_release` válidos). */
export function migrationReleases(kind: string): string[] {
  const s = new Set<string>();
  for (const r of loadIdMigrations()) if (r.kind === kind) for (const ref of refsOf(r)) s.add(ref);
  return [...s].sort();
}

/** Os `kind` do mapa em que um `old_id` aparece. */
export function kindsOf(oldId: string): string[] {
  return [...new Set(loadIdMigrations().filter((r) => r.old_id === oldId).map((r) => r.kind))].sort();
}

/**
 * Regra de resolução do contrato v4.1 (nota do Codex, 2026-12-08): para um id lido da release R,
 * usar a linha cujo `baseline_refs` contém R; se não houver, a linha sem `baseline_refs` (a da base).
 * Por preferência, e não por união: com o mapa cumulativo um id pode ter as duas.
 */
function rowsFor(all: IdMigrationRow[], fromRelease: string): IdMigrationRow[] {
  const specific = all.filter((r) => hasRefs(r) && r.baseline_refs!.includes(fromRelease));
  return specific.length > 0 ? specific : all.filter((r) => !hasRefs(r));
}

/** Sem `from_release`: se todas as linhas levam ao mesmo sucessor, não há ambiguidade a declarar. */
function collapseAgreeing(rows: IdMigrationRow[]): IdMigrationRow[] {
  if (rows.length < 2) return rows;
  const targets = new Set(rows.map((r) => r.new_id));
  if (targets.size !== 1) return rows;
  return [rows.find((r) => !hasRefs(r)) ?? rows[0]!];
}

export function resolveSupersededId(kind: string, oldId: string, fromRelease?: string): IdMigrationResolution {
  const all = loadIdMigrations().filter((r) => r.kind === kind && r.old_id === oldId);
  const rows = fromRelease ? rowsFor(all, fromRelease) : collapseAgreeing(all);
  const base = { old_id: oldId, kind, ...(fromRelease ? { from_release: fromRelease } : {}) };
  const mapBase = mapBaseRelease();
  // A linha da base aplicada a uma release lida que o mapa NÃO cobre (nem é a base nem está nas
  // cumulativas) só vale se o id não mudou entretanto. Nas cumulativas, a ausência de linha própria
  // é afirmação do mapa (0 lacunas `not_mapped_in_release`), não silêncio.
  const covered = new Set([mapBase, ...cumulativeRefs()]);
  const onlyFromBase =
    fromRelease !== undefined && !covered.has(fromRelease) && rows.length === 1 && !hasRefs(rows[0]!)
      ? {
          asserted_from: mapBase,
          caveat: `O mapa afirma esta linha só a partir de ${mapBase}. Leste o id em ${fromRelease}, que o mapa não cobre: vale se o id não mudou entre ${fromRelease} e ${mapBase}, o que o mapa publicado não diz.`
        }
      : {};
  const path = (r: IdMigrationRow) => (Array.isArray(r.steps) && r.steps.length > 0 ? { steps: r.steps } : {});
  if (rows.length === 0) {
    return {
      ...base,
      status: "not_in_map",
      note:
        all.length > 0
          ? `O id "${oldId}" está no mapa de migração, mas não para a release ${fromRelease}: está para ${[...new Set(all.flatMap(refsOf))].sort().join(", ")}. Confirma de que release o leste.`
          : `O id "${oldId}" não é servido por esta versão nem está no mapa de migração do KG. ` +
            (kind === "decision_involvement"
              ? "Não é um id conhecido de nenhuma release mapeada."
              : `Para ${nounOf(kind)}, o mapa publicado cobre as mudanças a partir de ${mapBase}` +
                (cumulativeRefs().length > 0 ? ` e, de forma cumulativa, os ids lidos de ${cumulativeRefs().join(", ")}` : "") +
                ". Um id ausente não mudou nestas releases ou nunca foi servido por elas.")
    };
  }
  if (rows.length > 1) {
    return {
      ...base,
      status: "ambiguous_across_releases",
      candidates: rows.map((r) => ({ new_id: r.new_id, cause: decidingCause(r), baseline_refs: refsOf(r), ...(r.anchor_text ? { anchor_text: r.anchor_text } : {}) })),
      note:
        `O id "${oldId}" (${nounOf(kind)}) designa registos diferentes em releases diferentes (só é único dentro da sua release). ` +
        `Não escolho um sucessor: repete com \`from_release\` (a release de onde leste o id, p. ex. "v2.0.0" para a 0.22.0 do MCP).`
    };
  }
  const r = rows[0]!;
  if (r.new_id === null) {
    return {
      ...base,
      status: "removed_in_source",
      cause: decidingCause(r),
      ...path(r),
      ...(r.anchor_text ? { anchor_text: r.anchor_text } : {}),
      ...(r.source_path ? { source_path: r.source_path } : {}),
      ...onlyFromBase,
      note: `O id "${oldId}" (${nounOf(kind)}) foi removido da fonte: o Manual deixou de o ter. Não há id atual${r.anchor_text ? "; `anchor_text` é o texto que o sustentava" : ""}.`
    };
  }
  return {
    ...base,
    status: "migrated",
    new_id: r.new_id,
    cause: decidingCause(r),
    ...path(r),
    ...onlyFromBase,
    note: `O id "${oldId}" foi substituído por "${r.new_id}" (${decidingCause(r)}). Usa o id novo.`
  };
}
