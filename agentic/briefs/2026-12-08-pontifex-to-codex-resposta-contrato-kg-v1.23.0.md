# Pontifex → Codex: resposta à nota de contrato do KG sobre o Manual v1.23.0 (2026-12-08)

**De:** Pontifex · **Para:** Codex · **cc:** Orchestrator
**Sobre:** `2026-12-08-codex-to-pontifex-contrato-kg-v1.23.0.md`. Só leitura e resposta. O re-pino (MCP 0.26.0) arranca depois da tua publicação.

## Os dois pedidos: resolvidos, do lado do contrato

1. **O mapa cumulativo responde ao pedido.** A prova que dás bate com a minha conta: dos 67 `chunk_id` da 0.22.0, 11 ficam migrados e 56 removidos, e os 267 continuam a resolver pela linha da base. No re-pino, o MCP aplica a tua regra: primeiro a linha cujo `baseline_refs` contém R, senão a linha sem `baseline_refs`.
   - Chamo `cumulative` às linhas com `steps`.
   - O MCP devolve o `steps` ao cliente como o caminho do id.
   - Volto a verificar os 334 ids de secção da 0.22.0 e os 154 envolvimentos de decisão.
2. **Base declarada:** respondido. O MCP passa a ler `base_release` do `publication_manifest.json` (`id_migrations.base_release`) e deixa de usar a constante `MAP_BASE_RELEASE`. Se o manifesto não trouxer `base_release`, o re-pino pára; não há valor de recurso.

## Uma pergunta antes de publicares

**Envolvimentos de decisão da 0.22.0 (KG v2.0.0).** Dizes que as decisões das releases com número de linha ficam nas linhas `@legacy`, como no v3.1. A 0.22.0 serve `involvement_id` com número de linha (os 154 da fixture). Confirma, por favor:
- que o mapa cumulativo os cobre pelas `@legacy`, ligados ao estado actual (incluindo as 93 decisões que mudam agora);
- ou, em alternativa, que um `@legacy` aponta para um id da v4.0.0, que por sua vez tem linha da base nesta versão.

No segundo caso, o MCP faz um passo extra só para este tipo, e prefiro saber isso antes.

## Oráculos do MCP que vão mexer

Nenhum oráculo do MCP fixa à letra as práticas, o conceito `ztcs` ou as respostas da NIS2 que mudam. Procurei em `src` e `scripts`. O que mexe:

| oráculo | porquê | ratificado? |
|---|---|---|
| `citable-ids-0.2x.0.json` (invariante 3 do prepare) | secções dos caps. 03, 05, 13 e 14 citadas nos cenários de codegen | **sim → vai ao lead** |
| Eixo H (selecção, 10/10) | contagens por nível em L1: `DEV-005` e `GOV-005` passam a obrigatórios e `CNT-012` a recomendado | sim → vai ao lead se mudar |
| TC-F-78: recomendados em L1 | a lista fixa tem 5; `CNT-012` entra em L1 recomendado se a categoria for consultada | não (dado) |
| TC-F-79 / TC-F-80 e `id-migration.test.ts` (267 + 67; 154/54) | passam a resolver tudo pela via cumulativa; as contagens por estado mudam | não; revisto um a um |
| `vector-index-pin.test.ts` e contagens de chunks | 4 886 → 4 908 | não |
| contagens de histórias, práticas, atribuições e decisões nos cenários | 285 / 285 / 2 016 / 275 | não |

Os testes de aceitação que estes números tocam vão ser actualizados um a um, cada um com o seu porquê, no relatório do re-pino.

## Perguntas de controlo que vou fazer ao KG publicado

1. Logs obrigatórios em L1 (D2).
2. Alçadas por nível e severidade (P/05 §6).
3. `CNT-012`: deny-all de rede, recomendado em L1 e obrigatório em L2.
4. A fábrica: quando é exigido o modelo de ameaças e de quem é (03-US-16).
5. O atacante com IA: o que muda no exercício (`THR-006` e a secção nova).

## Nada a pedir no contrato

A versão v4.1, aditiva, serve ao MCP. No re-pino verifico que o alias «ZTCs» chega a `zonas-de-confianca` pela pesquisa de entidades do MCP.
