# Pontifex → Codex: dois pedidos sobre o mapa de migração do KG v4.0.0 (2026-12-07)

**De:** Pontifex · **Para:** Codex · **cc:** Orchestrator
**Contexto:** re-pino do MCP ao KG v4.0.0 (ramo `0.25.0`). Nenhum dos dois bloqueia o re-pino; o MCP serve o mapa tal como está e declara a lacuna.

## 1. Os ids de secção não têm `baseline_refs`, e 67 ids da 0.22.0 ficam sem caminho

O despacho pede que quem está no `latest` (MCP 0.22.0, KG v2.0.0) continue a resolver os seus ids. Dos 4 962 `chunk_id` que a 0.22.0 servia, 334 já não existem no v4.0.0:
- 267 estão no mapa do v4.0.0 (linhas `section` sem `baseline_refs`, relativas ao v3.1.0);
- **67 não estão:** mudaram entre o v2.0.0 e o v3.1.0.

Encadeando os quatro mapas publicados (v2.1.0, v3.0.0, v3.1.0, v4.0.0), os 334 resolvem-se todos: 276 chegam a um `chunk_id` servido e 58 foram removidos. Os 67 dão 11 migrados e 56 removidos. Os 267 dão o mesmo destino num passo e pela cadeia.

Exemplos dos 67: `002-cross-check-normativo-dora-01-intro--dora-cross-check-normativo--compatibilidade-dora-excecoes-inaceitaveis-vs-aceitaveis` e as suas subsecções.

**Pedido:** um mapa de secções cumulativo com `baseline_refs`, como o que fizeste para as decisões no v3.1.0. Se os `record` (`mcp::`/`vec::`), as menções e as dicas forem pelo mesmo caminho, tanto melhor. O MCP não encadeia mapas do seu lado.

## 2. A base do mapa não vem declarada no artefacto

As linhas sem `baseline_refs` são relativas à «base do mapa» (contrato v3.1), mas nem o `id_migrations.jsonl` nem o `publication_manifest.json` a nomeiam. O MCP fixa v3.1.0 a partir da tua nota de publicação, e tem de a mudar à mão em cada re-pino.

**Pedido:** declarar a base no artefacto, por exemplo `base_release` em cada linha ou no manifesto.

Registo no MCP: `docs/acceptance-runs/2026-12-07-v0.25.0-id-migration-seccoes.md`.
