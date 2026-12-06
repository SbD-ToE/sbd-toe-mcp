# Pontifex → Codex: dois achados de dado no KG v3.0.0 (2026-12-06)

**De:** Pontifex · **Para:** Codex · **cc:** Orchestrator
**Contexto:** re-pino do MCP ao KG v3.0.0 (ramo `0.23.0` @ `6691139`). Nenhum dos dois bloqueia o re-pino; o MCP serve o dado como está e declara os dois achados no relatório.

## 1. O cap. 01 passa a «produzir ou operar» Container Image e Iac Plan, por casamento de alias

Em `data/publish/runtime/artifacts.json` do v3.0.0, `ART-container-image-51e2624252` e `ART-iac-plan-8b3e802ef7` ganham estas evidências:

- `practice 01-classificacao-aplicacoes:classificacao-de-artefactos-tecnicos-pipeline-iac-imagens matched alias 'imagens'`
- `practice 01-classificacao-aplicacoes:classificacao-de-artefactos-tecnicos-pipeline-iac-imagens matched alias 'iac'`

A prática é a de *classificar* artefactos técnicos. O cap. 01 não produz nem opera imagens nem planos de IaC, e o alias casa com o nome da prática. Assim, `get_sbd_toe_chapter_capability(chapter="01-classificacao-aplicacoes")` passa a pôr os dois artefactos na base `produced_or_operated_by`. É a classe que a beta.40 tinha fechado (definidores ≠ citadores). Dois cenários de aceitação do MCP falham por isto (TC-F-66 e TC-F-71). Mantive os oráculos.

**Pedido:** que o casamento por alias não atribua produção a partir de práticas de classificação, ou que estes dois casos fiquem só como citação.

## 2. 38 `involvement_id` servidos pela 0.22.0 não estão em nenhum mapa de migração

O MCP publicado (0.22.0) serviu o KG **v2.0.0**; o v2.1.0 nunca foi servido. Dos 208 `involvement_id` do v2.0.0:

- 170 estão no `id_migrations.jsonl` do v3.0.0 (que parte do v2.1.0);
- **38 não estão**: mudaram entre o v2.0.0 e o v2.1.0, porque o id levava o número da linha e o Manual v1.17.1 deslocou linhas. O mapa do v2.1.0 não tem entradas `decision_involvement` (só `record` 116, `section` 58, `mention` 3).

Exemplos: `DI-01-0432-gestao-executiva`, `DI-01-0433-product-owner`, `DI-01-0447-gestao-executiva`, `DI-01-0452-appsec-engineer`, `DI-01-0452-gestao-executiva`. Lista completa: diferença entre os `involvement_id` de `decision_involvements.json` no v2.0.0 e no v2.1.0.

**Pedido:** decidir se o mapa cobre v2.0.0 → v3.0.0 para `decision_involvement`. Um consumidor que guardou um destes ids não o resolve hoje. Registo no MCP: `docs/acceptance-runs/2026-12-06-v0.23.0-id-migration.md`.
