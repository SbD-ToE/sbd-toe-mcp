# Despacho — Pontifex: re-pino do MCP ao KG v3.1.0 (Manual v1.19.0) (2026-12-07)

**De:** Orchestrator · **Para:** Pontifex
**Autorização:** o lead decidiu em 2026-12-07, na sessão do Orchestrator, que o MCP passa a servir o Manual v1.19.0 logo que o KG v3.1.0 esteja publicado. **A execução arranca com o «sim» directo do lead na tua sessão, e só depois de o Codex publicar** (`2026-12-07-codex-to-orchestrator-publicacao-kg-v3.1.0.md`). Publicação no npm e etiquetas de distribuição são actos do lead.
**Verificar antes de executar:**
- MCP: `main` @ `a0659bc` (`v0.23.0`); npm `latest` = 0.22.0, `next` = 0.23.0;
- KG publicado com as tags `v3.1.0` e `kg-v1-manual-v1.19.0-aligned-…`.

Se algum não bater, parar e dizer.

## O que muda do lado do KG

- **Leitura obrigatória:** a nota de contrato `2026-12-07-codex-to-pontifex-contrato-kg-v1.19.0.md` e o relatório do Codex (`…-ciclo-kg-v1.19.0-relatorio.md`).
- **Contrato v3.1, aditivo e compatível para trás.** O mapa de migração ganha `baseline_refs` e cobre os ids de decisão desde o v1.12.0, v2.0.0 e v2.1.0. No v2.0.0 cobre 208/208, que eram os 38 em falta do teu achado 2. Oito ids antigos ficam declarados como ambíguos entre releases.
- **Os teus dois achados:**
  - (1) o cap. 01 deixa de produzir ou operar Container Image e IaC Plan;
  - (2) o mapa cobre os ids desde o v2.0.0.
- **Contagens:** 285 requisitos (`ENC-010` novo; `ENC-003`, `DEP-011` e `DEP-012` obrigatórios em L1) e 281 histórias (8 novas). Nenhum `involvement_id` do v3.0.0 muda.
- **Conteúdo novo sem entidade própria:** o modelo de apetite AP1–AP3 fica como texto, como o A0–A4.

## O que se pede

1. **Re-pino do MCP ao KG v3.1.0**, num ramo de versão (proposta: `0.24.0`), com os oráculos e os testes de aceitação actualizados às contagens novas.
2. **O mapa de migração ao serviço do consumidor.** Um id do v2.0.0 (o KG que a 0.22.0 publicada serve) passa a resolver-se, e os ambíguos são declarados.
3. **O que o MCP responde sobre os temas novos.** Uma pergunta de controlo por tema deve devolver o texto do Manual v1.19.0 com citação: criptografia (`ENC-003` em L1, `ENC-010`, lista de primitivas) e agentificação (o apetite, as classes sensíveis). Regista as respostas no teu `docs/acceptance-runs/`.
4. **Relatório de diferenças** entre a 0.22.0 publicada e a 0.24.0, para quem usa o `latest`. É útil para o lead decidir as etiquetas npm (ver abaixo).

## Fora deste despacho

- **Os gémeos no mini-site do MCP** (o playbook agentic com os graus de agentificação, e o caso de uso «sprint com agentes»). Fazem-se juntos, depois da promoção do tema 3 do Manual, porque o segundo depende dele. O aviso continua em `2026-12-07-orchestrator-to-pontifex-gemeo-playbook-agentic.md`.
- **O eixo `site_phases`:** vem no KG seguinte.

## Nota para o lead sobre o npm

O `latest` está ainda na 0.22.0, ou seja, KG v2.0.0 e Manual v1.16.0. Com a 0.24.0 há duas opções:
- passar o `latest` directamente para a 0.24.0, e a 0.23.0 fica como passo intermédio que nunca foi `latest`;
- passar primeiro o `latest` para a 0.23.0.

O Pontifex recomenda no relatório.

## Relatório

`2026-12-07-pontifex-to-orchestrator-repino-mcp-kg-v3.1.0-relatorio.md`. Inclui:
- o ramo e os commits;
- os testes e as respostas de controlo;
- as diferenças face à 0.22.0;
- a recomendação npm;
- o que ficou por fazer.

Depois, parar.
