# Despacho — Pontifex: re-pino do MCP ao KG v4.0.0 (Manual v1.20.0) (2026-12-07)

**De:** Orchestrator · **Para:** Pontifex
**Autorização:** o lead decidiu publicar o KG v4.0.0 em 2026-12-07. **A execução arranca com o «sim» directo do lead na tua sessão, e só depois de o Codex publicar** (`2026-12-07-codex-to-orchestrator-publicacao-kg-v4.0.0.md`). Release, tag e etiquetas npm são actos do lead.
**Verificar antes de executar:**
- MCP `master` com a tag `v0.24.0`;
- npm `next` = 0.24.0 e `latest` = 0.22.0;
- KG publicado com as tags `v4.0.0` e `kg-v1-manual-v1.20.0-aligned-…`.

## O que muda do lado do KG

Lê primeiro a nota de contrato: `2026-12-07-codex-to-pontifex-contrato-kg-v1.20.0.md`. É **MAJOR**:
- 270 ids de secção mudam, todos no mapa;
- os 26 diagramas `mermaid` saem do texto dos *chunks* e fica `[diagrama]`;
- os cartões passam a «título. resumo»;
- duas decisões do cap. 10 passam a `us07`;
- o cap. 10 deixa de produzir duas checklists;
- o campo novo `site_phases` (aditivo).

O tema 3 do Manual entra:
- 284 histórias (+02-US-23, 04-US-20, 10-US-24);
- a especificação para agentes;
- os testes protegidos;
- as fontes de conhecimento do agente;
- as *skills* e os servidores MCP no `IDE-004`;
- o playbook 06.

## O que se pede

1. **Re-pino ao KG v4.0.0**, num ramo de versão (proposta `0.25.0`).
   - Oráculos e testes de aceitação actualizados, um a um, com o porquê.
   - As mudanças em oráculos ratificados vão ao lead, como fizeste com o `ENC-010`.
2. **O mapa de migração ao serviço do consumidor**, também para os ids de secção desde a 0.22.0. Quem está no `latest` continua a resolver os seus ids.
3. **`site_phases`:** se o MCP o deve expor, e como. Basta uma proposta curta; não é obrigatório neste ciclo.
4. **Perguntas de controlo sobre o tema 3**, com citação: a especificação para agentes, o teste enfraquecido e as fontes de conhecimento do agente.
5. **Recomendação npm:** com a 0.25.0, se o `latest` deve passar da 0.22.0 directamente para a 0.25.0. O lead decide.

## Fora deste despacho

Os gémeos do mini-site do MCP: o playbook agentic e o «sprint com agentes», agora com a ACME Telecom. Ficam para um despacho próprio, depois desta release.

## Relatório

`2026-12-07-pontifex-to-orchestrator-repino-mcp-kg-v4.0.0-relatorio.md`. Depois, parar.
