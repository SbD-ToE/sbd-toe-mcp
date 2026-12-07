/**
 * 0.24.0 — CONTRATO DE CONSUMO v3.1 (KG v3.1.0): o mapa de migração de ids ao serviço do consumidor.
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
  anchor_text?: string;
  source_path?: string;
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
 * A base do mapa: linhas sem `baseline_refs` são relativas a ela (contrato v3.1). O artefacto não a
 * declara; vem da nota de publicação do Codex (KG v4.0.0: «base de comparação v3.1.0»). Muda a cada
 * re-pino — o teste `id-migration.test.ts` confirma-a contra o pino.
 */
export const MAP_BASE_RELEASE = "v3.1.0";

/** O que o id designa, por `kind` do mapa, para as notas. */
const KIND_NOUN: Record<string, string> = {
  decision_involvement: "envolvimento de decisão",
  section: "secção (chunk_id)",
  record: "registo de índice (mcp::/vec::)",
  mention: "menção de entidade",
  hint: "dica de relação"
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
  from_release?: string;
  /** Um sucessor por release, quando o id é ambíguo e `from_release` não o resolve. */
  candidates?: Array<{ new_id: string | null; cause: string; baseline_refs: string[]; anchor_text?: string }>;
  anchor_text?: string;
  source_path?: string;
  note: string;
}

const refsOf = (r: IdMigrationRow): string[] => (Array.isArray(r.baseline_refs) && r.baseline_refs.length > 0 ? r.baseline_refs : [MAP_BASE_RELEASE]);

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
 * Uma linha sem `baseline_refs` só é afirmada pelo mapa a partir da base. Pedida com uma `from_release`
 * anterior, aplica-se (o id antigo é o mesmo texto) mas declara-se: só vale se o id não mudou entre essa
 * release e a base, e o mapa não o diz.
 */
function appliesFrom(r: IdMigrationRow, fromRelease: string): boolean {
  return refsOf(r).includes(fromRelease) || !(Array.isArray(r.baseline_refs) && r.baseline_refs.length > 0);
}

export function resolveSupersededId(kind: string, oldId: string, fromRelease?: string): IdMigrationResolution {
  const all = loadIdMigrations().filter((r) => r.kind === kind && r.old_id === oldId);
  const rows = fromRelease ? all.filter((r) => appliesFrom(r, fromRelease)) : all;
  const base = { old_id: oldId, kind, ...(fromRelease ? { from_release: fromRelease } : {}) };
  const onlyFromBase =
    fromRelease !== undefined && fromRelease !== MAP_BASE_RELEASE && rows.length === 1 && !(rows[0]!.baseline_refs?.length)
      ? {
          asserted_from: MAP_BASE_RELEASE,
          caveat: `O mapa afirma esta linha só a partir de ${MAP_BASE_RELEASE}. Leste o id em ${fromRelease}: vale se o id não mudou entre ${fromRelease} e ${MAP_BASE_RELEASE}, o que o mapa publicado não diz.`
        }
      : {};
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
              : `Para ${nounOf(kind)}, o mapa publicado só cobre mudanças a partir de ${MAP_BASE_RELEASE}: um id lido de uma release anterior pode ter mudado antes, sem entrada. Lacuna declarada ao KG.`)
    };
  }
  if (rows.length > 1) {
    return {
      ...base,
      status: "ambiguous_across_releases",
      candidates: rows.map((r) => ({ new_id: r.new_id, cause: r.cause, baseline_refs: refsOf(r), ...(r.anchor_text ? { anchor_text: r.anchor_text } : {}) })),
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
      cause: r.cause,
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
    cause: r.cause,
    ...onlyFromBase,
    note: `O id "${oldId}" foi substituído por "${r.new_id}" (${r.cause}). Usa o id novo.`
  };
}
