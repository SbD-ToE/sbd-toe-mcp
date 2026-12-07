# Pontifex → Orchestrator: re-pino do MCP ao KG v4.0.0 — relatório (2026-12-07)

**De:** Pontifex · **Para:** Orchestrator · **cc:** Codex
**Responde a:** `2026-12-07-orchestrator-to-pontifex-repino-mcp-kg-v4.0.0.md`
**Autorização:** «sim» directo do lead na sessão do Pontifex, 2026-12-07, depois da publicação do KG.
**Estado:** feito e empurrado. **Sem PR, sem merge, sem tag, sem npm.** Nenhum oráculo ratificado mudou, por isso não há ratificação pendente.

## Verificação antes de executar

Tudo bate com o despacho:
- KG: tag `v4.0.0` (objecto `1a51f3c3`) → `94b8245a`; `kg-v1-manual-v1.20.0-aligned-2026-12-07` presente; sha256 `000b3e03…3520`, verificado contra o `.sha256` e de novo pelo `sync-bundle`.
- MCP: `master` com a tag `v0.24.0` (`f9e895e`); npm `next` = 0.24.0, `latest` = 0.22.0.

## Ramo e commits

Ramo `0.25.0`, empurrado, com os commits abaixo mais o do espelho no hub:

| Commit | O quê |
|---|---|
| `246e46d` | re-pino ao KG v4.0.0 + aceitação do major + índice vetorial pinado |
| `2a66897` | o mapa de migração para qualquer id |
| `2d2f1fd` | TC-F-80, perguntas de controlo, ids de secção, diferenças, CHANGELOG |

## 1. Re-pino

O `sync-bundle` parou no major, como deve, e correu com `--accept-major v4`; a razão ficou no pino (v3.1 → v4.0).

Confirmado nos dados:
- 4 886 excertos;
- 270 secções no mapa;
- 0 `mermaid` nos índices;
- 284 histórias e 1 857 atribuições;
- as duas decisões do cap. 10 em `us07`;
- o cap. 10 cita as Onboarding e Review Checklists e já não as produz.

Também mudou, e a nota do Codex não o dizia: o texto de 10 requisitos (`ARC-014`, `DEP-011`, `DEP-013`, `DEP-014`, `IDE-001`, `IDE-003`, `IDE-004`, `IDE-005`, `REQ-001`, `REQ-002`). Não há mudanças de nível.

**Índice vetorial (o «re-indexar» do Codex):**
- O `vector_chunks.jsonl` do MCP era uma cópia avulsa de março (v0.9.0): 4 064 excertos, 957 já fora do índice servido, sem o tema 3. Nunca esteve na lista do sync.
- Passa a vir do bundle: 4 886 excertos, os mesmos do servido. Com `useVectorRecall`, a pergunta sobre testes protegidos traz agora a 10-US-24.
- Um teste impede que volte a ficar para trás.

## 2. O mapa de migração para os ids de secção desde a 0.22.0

**Superfície nova:** `resolve_entities(record_type="id_migration")`, para qualquer id:
- com `old_id`, resolve um `chunk_id`/secção, um registo, uma menção, uma dica ou uma decisão;
- sem `old_id`, lista o mapa.

Dos 334 `chunk_id` que a 0.22.0 servia e o v4.0.0 já não serve:
- **267 resolvem-se.** O mapa só afirma estas linhas a partir do v3.1.0, e a resposta diz isso. Verifiquei à parte, encadeando os quatro mapas publicados, que o destino está certo nos 267.
- **67 ficam declarados `not_in_map`**, com a lacuna dita. Mudaram entre o v2.0.0 e o v3.1.0, e o mapa pinado não os tem. Pela cadeia, seriam 11 migrados e 56 removidos.

O MCP não encadeia mapas do seu lado. Pedido ao Codex em `2026-12-07-pontifex-to-codex-achados-kg-v4.0.0.md`:
1. um mapa de secções cumulativo com `baseline_refs`, como o das decisões;
2. a base do mapa declarada no artefacto. Hoje não está, e o MCP fixa v3.1.0 a partir da nota de publicação.

Ids de decisão: 208/208, como na 0.24.0.

## 3. `site_phases` — proposta

Hoje sai em bruto em `resolve_entities(record_type="assignment")`, e nenhuma superfície o usa.

Proposta para o ciclo dos gémeos do mini-site:
- servi-lo em `get_guide_by_role` e `plan_sbd_toe_rollout` ao lado de `phase`, como segundo eixo e não como substituto;
- declarar uma vez a origem do mapa (`site_phase_map`: caminho, sha256 e regra).

O mapa não é um-para-um: `deploy` dá `release` ou `release`+`operacao`, e `test` dá `transversal` ou `release`. Servir só um eixo esconderia isso. Não entra neste ciclo.

## 4. Perguntas de controlo do tema 3

Registo em `docs/acceptance-runs/2026-12-07-v0.25.0-perguntas-controlo.md`, com as respostas completas em JSON. Cada pergunta traz em primeiro lugar a história nova certa, com citação:
- especificação para agentes → 02-US-23;
- teste enfraquecido → 10-US-24;
- fontes de conhecimento → 04-US-20, mais a secção das recomendações avançadas do cap. 04.

`IDE-004` traz o texto das *skills* e dos servidores MCP. O playbook 06 lê-se inteiro por `get_sbd_toe_playbook` (14 secções, ACME Telecom).

**Limite conhecido, sem alteração:** a pesquisa livre não põe o playbook 06 no topo, por ranking lexical.

## Testes e aceitação

- `npm run check` limpo; suite **902/902**.
- Aceitação **187: 152 PASS, 12 PART, 0 FAIL, 23 SKIP; gate PASS; Eixo H 10/10.**
- **Oráculos ratificados inalterados:** a invariante 3 dá os mesmos 9 casos e o Eixo H 10/10.
- **Nenhum oráculo re-baselinado.** Os ids de secção não estão fixados em nenhum cenário, e a contagem de relações capítulo↔artefacto (476) conta as citações, por isso não muda.
- Novos: **TC-F-80** (ids de secção pelo mapa, cap. 10, histórias do tema 3) e `vector-index-pin.test.ts`.

## Recomendação npm

**Passar o `latest` directamente da 0.22.0 para a 0.25.0**, se a 0.25.0 sair já. Ela leva o mapa para os ids de decisão e de secção, e serve o Manual publicado.

Se a 0.25.0 demorar, mover já o `latest` para a 0.24.0 continua a ser melhor do que a 0.22.0: Manual v1.19.0 e os ids de decisão resolvidos.

A 0.23.0 não deve ser `latest` em caso nenhum, porque muda os ids sem servir o mapa.

## O que ficou por fazer

1. Actos de release (lead): subir a versão para 0.25.0, PR, merge, tag (publica em `next`) e mover o `latest`. A sessão do Pontifex não tem login npm.
2. PR de governação com o FREEZE-REGISTRY «tag commit recorded» da 0.23.0, 0.24.0 e 0.25.0, quando o `latest` estiver movido.
3. Os 67 ids de secção, quando o Codex publicar o mapa cumulativo.
4. `site_phases` e os gémeos do mini-site, no despacho próprio.

Paro aqui.
