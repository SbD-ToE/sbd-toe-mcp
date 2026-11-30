---
ai_disclosure:
  tool: "Claude Sonnet 5 (Claude Code)"
  role: "drafting under Pontifex persona, operator-reviewed"
  date: "2026-09-30"
---

# Fechado — re-pino ao KG v2.1.0 + re-baseline pré-0008 — 2026-09-30

**Ramo:** `0.23.0`. **Autorização:** lead directo nesta sessão (2026-09-30), despacho do Orchestrator
registado em `SecurityByDesign-TheoryOfEverything/agentic/decisions/2026-09-30-autorizacao-mcp-0.23.0-composicao-l3-contexto-regulatorio.md`.

## O que foi feito

1. **Re-pino mecânico ao KG v2.1.0** — `bundle-files.json` + `package.json` ganharam as 4 entradas
   novas do overlay regulatório; `consumed-bundle.json` actualizado (release v2.1.0, sha256
   `577cafb82a545dfbca9460247ac961ff2916b14e0f39199d94cb31be28910956`, contrato v2.1 aditivo, Manual
   v1.17.1 × ontologia v2.11). Verificado com `npm run check`.
2. **Bug corrigido em `scripts/sync-bundle.mjs`:** `contract_major_acceptance.to` ficava preso ao
   major anterior no primeiro sync aditivo a seguir a uma aceitação de major — causava drift falso no
   `verify-consumed-bundle.mjs`. Corrigido na raiz (não é código da 0008).
3. **Re-baseline completo da suite** contra os 10 requisitos novos do catálogo (274→284, 0 removidos,
   verificado contra o PR #25 do Codex): vitest, testes de budget/decomposição/adjacência/payload-ceilings,
   snapshot dourados, e o oráculo da invariante 3 (9 casos).
4. **Oráculo da invariante 3 ratificado pelo lead** (2026-09-30, contra o KG v2.1.0) — lista COMPLETA
   de ids antes/depois em `docs/acceptance-runs/2026-09-30-v0.23.0-oracle-rebaseline-9-casos.{md,json}`.
   `citable-ids-0.23.0.json` criado (append-only sobre `citable-ids-0.22.0.json`); linhagem 0.22.0↔0.20.0
   intacta e agora também 0.23.0↔0.22.0 provada em teste.
5. **TC-F-37/TC-F-50 redesenhadas** (aprovado pelo lead via Orchestrator): a sonda fixa `privacy@L1`
   deixou de ter exemplo real (PRI-006/007 + THR-003 ganharam L1 — confirmado por varrimento: 0
   combinações concern×nível vazias hoje). Substituídas por varrimento genérico (24 concerns × 3
   níveis, chamadas reais), mesma forma do `src/serving/cross-surface-invariant.test.ts` (que já prova
   o mecanismo genericamente e não regrediu).
6. Achado à parte registado, não corrigido (fora do âmbito): discrepância pré-existente ~0.16% entre
   `measured_tk` e o preço real só em lotes irredutíveis do tecto de custo —
   `prepare-codegen-context.decomposition.test.ts`, comentário inline.

## Estado final

| verificação | resultado |
|---|---|
| `npm run check` | verde |
| `npm test` | **863/863** |
| `npm run check:npm-package` | OK |
| acceptance | **0 FAIL em todos os eixos**; gate (Axis E) PASS |
| Eixo H | 10/10 |
| determinismo | 0 divergências |

## Próximo passo

Nada da promessa 0008 em si foi implementado ainda (parâmetro `regulatory_contexts`, tool
`get_sbd_toe_regulatory_coverage`, vocabulário, guardas, matriz de custo antes/depois). Começa a seguir,
sobre esta baseline verde e ratificada.

## Ficheiros-chave desta ronda

- `docs/acceptance-runs/2026-09-30-v0.23.0-rebaseline-para-ratificacao.md`
- `docs/acceptance-runs/2026-09-30-v0.23.0-oracle-rebaseline-9-casos.{md,json}`
- `src/tools/__snapshots__/citable-ids-0.23.0.json`
