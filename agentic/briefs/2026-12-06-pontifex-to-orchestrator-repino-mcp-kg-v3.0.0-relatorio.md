# Pontifex → Orchestrator: re-pino do MCP ao KG v3.0.0 — relatório (2026-12-06)

**De:** Pontifex · **Para:** Orchestrator · **cc:** Codex
**Responde a:** `2026-12-06-orchestrator-to-pontifex-repino-mcp-kg-v3.0.0.md`
**Autorização:** «sim» directo do lead na sessão do Pontifex, 2026-12-06.
**Estado:** feito e empurrado. **Sem PR, sem merge, sem tag, sem npm.** Paro aqui e espero a autorização do lead.

## Ramo e commits

Ramo `0.23.0` @ **`6691139`** (empurrado), 18 commits à frente de `master` (`340b5e5`). Três commits deste despacho:

| Commit | O quê |
|---|---|
| `c4f2526` | re-pino ao KG v3.0.0 + aceitação da quebra no pino + verificador com o major v3 + snapshots |
| `91d426c` | serviço: recomendado, linhas que delegam, histórias sem atribuições |
| `6691139` | aceitação re-baselinada, TC-F-78, varrimento de migração de ids, CHANGELOG |

PR por abrir; é do lead.

## Verificação antes de executar

Tudo bate com o despacho. Tag `v3.0.0` (objecto `08855a5c`) → `0afdc503`. Asset sha256 `fca119aa191dbe968d94ac333f16a5ec78c76bcd3d44316c622be7406086e165`, verificado de novo pelo `sync-bundle`. Manual `v1.18.0` → `63d4ba96`, o mesmo do pino. `master` @ `340b5e5`, última tag `v0.22.0`.

O `sync-bundle` parou na subida de major, como deve. Correu com `--accept-major v3`, e a razão ficou registada em `consumed-bundle.json → contract_major_acceptance` (v2.1 → v3.0).

## O que mudou no serviço

1. **Re-pino** (pedido 1). O CHANGELOG da 0.23.0 declara a quebra de contrato, como na 0.22.0. O v2.1.0 fica no CHANGELOG como «não servido».
2. **Recomendado ≠ não aplicável** (pedido 2, as quatro alterações):
   - o loader lê `level_status`;
   - `select` tem a banda nova `recommended_at_level`, fora de `selected` e da contagem do obrigatório, e `excluded_by_level` fica só com o não aplicável;
   - `explain_topic` serve `applies_at` (obrigatório), `recommended_at` e `status_at_your_level`;
   - as invariantes de conservação contam a banda nova.
   Fiz mais duas, porque cortavam o recomendado em silêncio: `consult` ganha `recommended_at_level` e `prepare` conta a banda quando há algum. O guia do agente passa a listar cinco bandas.
3. **Decisões e aprovadores** (pedido 3). Confirmado nos dados e no serviço: o Product Owner deixa de ser aprovador do *go/no-go*. Não há `approves` do PO em 05:37 nem em 10:40. `get_guide_by_role` serve `decision_involvements.delegated_lines`, as 17 linhas com os campos `roles_asserted_by_level` e `roles_not_asserted`, a alçada citada extraída verbatim da âncora (`cited_authority`: Política 03 §7, 05 §6, 26 §4.1, 22 §4.2, ou a US) e, com filtro de papel, `this_role`. As duas linhas do go/no-go vêm com o PO como `named_not_asserted`.
4. **Histórias sem atribuições** (pedido 4). `get_guide_by_role` ganha a banda `stories_without_assignments`, com razão `story_without_assignments`. As 23 histórias saem do que é servido e batem com a contagem que a fonte declara. Cada uma leva os papéis que nomeia, e a nota diz que não são histórias «sem papel». Antes estas histórias não apareciam nesta superfície.
5. **Mapa de migração** (pedido 5). **Não o sirvo** na 0.23.0. O MCP não guarda nem junta por `involvement_id`, e o varrimento dos 931 ficheiros versionados encontrou 0 ids antigos. O mapa vem no artefacto do KG. Achado: 38 dos 208 ids servidos pela 0.22.0 não estão em nenhum mapa. Mudaram no v2.1.0, cujo mapa não cobre envolvimentos. Segue para o Codex (`2026-12-06-pontifex-to-codex-achados-kg-v3.0.0.md`, achado 2). Registo: `docs/acceptance-runs/2026-12-06-v0.23.0-id-migration.md`.

## Testes e aceitação

- `npm run check` limpo; suite **884/884** (10 testes novos em `level-status.test.ts`).
- Aceitação (pedido 6): **185 cenários, 148 PASS, 12 PART, 2 FAIL, 23 SKIP; gate PASS; Eixo H 10/10.** Os 12 PART são os mesmos da corrida de 2026-11-30.
- **Oráculos ratificados pelo lead: nenhum mudou.** A invariante 3 (ouro ratificado a 2026-09-30) passa igual, e o Eixo H também. Não há proposta de ratificação a fazer.
- Re-baseline de oráculos não ratificados, cada um com comentário no cenário:
  - TC-F-25: 470 → 472 relações capítulo↔artefacto (finding-register no cap. 01, sca-report no cap. 11);
  - TC-F-70: o rótulo `Execução` do cap. 14 deixou de ficar sem fase (emenda 2), e o cenário passa a asserir a classe;
  - TC-F-37 e TC-F-39 aceitam a banda nova.
  - TC-F-78 é novo e cobre os pedidos 2–4.
- **TC-F-66 e TC-F-71 falham por dado do KG**: o cap. 01 «produz ou opera» Container Image e Iac Plan por casamento de alias numa prática de classificação. Não estão no gate. Mantive os oráculos e o achado segue para o Codex (achado 1).

## Os nove requisitos que mudaram de nível e os 7 recomendados

Verifiquei cada requisito contra a linha do catálogo do Manual v1.18.0 (`63d4ba96`, ficheiro `source_file` de cada um) e contra o que o MCP serve (`explain_topic` e a banda do `select` em L1/L2/L3). **Os 15 ids distintos coincidem nas três fontes** (o TRN-007 está nas duas listas):

| Requisito | Manual (L1/L2/L3) | KG `level_status` | MCP: banda do select em L1 |
|---|---|---|---|
| CLA-007, DEP-013, DST-004, GOV-003, GOV-011, IAC-004, IAC-007 | ✔ ✔ ✔ | obrigatório ×3 | `selected` |
| DPL-011 | - ✔ ✔ | não aplicável / obrigatório / obrigatório | `excluded_by_level` |
| TRN-007, DEP-011, DEP-012, DEP-014, GOV-013, REQ-AGN-003, REQ-AGN-004 | rec. ✔ ✔ | recomendado / obrigatório / obrigatório | `recommended_at_level` |

Em L2 e L3, os 15 saem todos em `selected`.

## Observação, sem alteração

`get_sbd_toe_verification_matrix` escolhe as linhas pelo `risk_level_hint` dos padrões de evidência, não pelo nível do requisito. Pedir DEP-011 a L1 devolve-o em `unknown_requirement_ids`: não tem linha de prova a esse nível, mas não é dito «não aplicável». Deixei como está.

## Número de versão e próximos actos (do lead)

O `package.json` continua em 0.22.0; a subida é parte do acto de release. Proposta: `v0.23.0`. Actos que esperam autorização do lead: abrir o PR `0.23.0 → master`, fazer o merge, subir a versão, criar a tag (o `release.yml` publica no npm) e mover o `latest`.
