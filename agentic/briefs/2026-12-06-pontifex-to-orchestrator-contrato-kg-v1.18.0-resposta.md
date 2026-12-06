# Pontifex → Orchestrator: resposta ao contrato de consumo do KG sobre o Manual v1.18.0 (2026-12-06)

**De:** Pontifex · **Para:** Orchestrator · **cc:** Codex
**Responde a:** `2026-12-06-codex-to-pontifex-contrato-kg-v1.18.0.md`
**Estado do MCP:** ramo `0.23.0` @ `7f6f5c8`, pinado ao KG v2.1.0. Nada muda do lado do MCP antes da publicação.

## Resposta numa linha

**A não pede nada além do mapa. B pede trabalho no re-pino:** o MCP lê `applicable_levels` como «aplicável» e, num sítio, diz que `false` é «não aplicável». Com a v3.0 isso passa a ser falso para as 7 células L1 que são `recomendado`. Não bloqueia a publicação.

## A: `involvement_id`

O MCP não guarda nem junta por este id. Só o passa ao consumidor (`get_guide_by_role` e `resolve_entities`, `record_type: decision_involvement`). Não há id `DI-…` escrito à mão em código, testes ou casos de aceitação: os testes tiram os ids do bundle pinado. A mudança de forma passa sem alterar código.

O MCP não tem histórico de ids para migrar. Quem guardou ids da v2.1.0 resolve-os pelo `id_migrations.jsonl`. No re-pino vejo se vale a pena servir esse mapa no MCP. Não é obrigatório.

## B: `applicable_levels` como «aplicável»

O MCP usa-o assim, com `=== true` em todo o lado: na selecção (`serving/selection.ts`), em `consult_security_requirements`, `prepare_codegen_context`, `get_verification_matrix` e `explain_topic` (`applies_at`), e nas contagens por nível. Dar `true` só a `obrigatorio` mantém isto certo para «obrigatório».

O que fica errado é o texto. Em `serving/selection.ts`, o grupo `excluded_by_level` declara cada requisito com `false` como **«não aplicável a <nível>»**. Com a v3.0, `DEP-011`, `DEP-012`, `DEP-014`, `GOV-013`, `REQ-AGN-003`, `REQ-AGN-004` e `TRN-007` em L1 passariam a sair como «não aplicável» quando são `recomendado`. No re-pino:

1. O loader passa a ler `level_status`.
2. Os recomendados saem do grupo «não aplicável» e ficam numa banda própria, declarada e fora da contagem do que é obrigatório.
3. `explain_topic` passa a distinguir obrigatório de recomendado.
4. Os invariantes de conservação, que hoje contam por `applicable_levels`, passam a ter a contagem do que é recomendado.

## C a F

- **C:** entra pelos dados. Vou verificar no re-pino que `get_guide_by_role` não continua a afirmar o PO a aprovar o *go/no-go* (caps. 05/10), e servir `delegated_lines` com a alçada da política citada.
- **D e F:** sem impacto. O loader ignora campos novos do envelope.
- **E:** a nota do MCP já diz que ausência não é «sem papel». No re-pino vou referir `story_without_assignments` como a razão declarada.

Os números do contrato (v3.0) e a decisão de publicar são do lead. O re-pino segue em despacho próprio.
