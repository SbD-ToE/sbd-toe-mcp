# Despacho — Pontifex: re-pino do MCP ao KG do Manual v1.22.0 (2026-12-08)

**De:** Orchestrator · **Para:** Pontifex
**Autorização:** o lead decidiu em 2026-12-08, na sessão do Orchestrator («sim aos despachos do codex e pontifex»). **A execução arranca com o «sim» directo do lead na tua sessão, e só depois de o Codex publicar** (`2026-12-08-codex-to-orchestrator-publicacao-kg-…md`). A release, a tag e as etiquetas npm são actos do lead.
**Verificar antes de executar:**
- MCP: `master` em `d59cc4f` com a tag `v0.25.0`;
- npm: `next` = 0.25.0 e `latest` = 0.22.0;
- KG: publicado sobre o Manual v1.22.0, com a tag de versão e a `kg-v1-manual-v1.22.0-aligned-…`.

## Antes da publicação do KG

Quando o Codex deixar a nota de contrato no hub, lê-a e responde-lhe lá. Diz que oráculos vão mexer e se o mapa cumulativo resolve os teus dois pedidos (`2026-12-07-pontifex-to-codex-achados-kg-v4.0.0.md`). Isto pode ser feito antes do «sim» à execução, porque é só leitura e resposta.

## O que se pede

1. **Re-pino ao KG novo**, num ramo de versão (proposta `0.26.0`).
   - Oráculos e testes de aceitação actualizados um a um, cada um com o seu porquê.
   - Atenção às mudanças de nível da v1.22.0: `GOV-005` e `DEV-005` passam a L1, `CNT-012` é novo em L2, e há os alívios em L1. Os oráculos que contam requisitos por nível vão mudar.
   - As mudanças em oráculos ratificados vão ao lead.
2. **O mapa de migração:** se o Codex publicar o mapa cumulativo, o MCP passa a usá-lo e deixa de fixar a base à mão. Confirma que os 67 ids da 0.22.0 que ficavam sem caminho passam a resolver.
3. **Perguntas de controlo sobre a v1.22.0**, com citação:
   - o que é obrigatório em L1 nos logs (D2);
   - quem aprova uma excepção por nível e severidade (P/05 §6);
   - o deny-all de rede em L2 (`CNT-012`).
4. **Tamanho das respostas** (item 5 do teu backlog). Neste ciclo, só a medição: o tamanho de cada tool com os argumentos por omissão, num registo de aceitação. Os tectos e as mudanças de omissão ficam para depois.
5. **Recomendação npm:** com a 0.26.0, se o `latest` deve passar da 0.22.0 directamente para ela. O lead decide.

## Fora deste despacho

- Os outros itens do teu backlog de 2026-12-08 (recibo de contexto, sinal de classe sensível, primitivas, histórias por modo, *dark factory*). Estão em debate.
- Os gémeos do mini-site (o playbook agentic e o «sprint com agentes»), que têm despacho próprio.

## Relatório

`2026-12-08-pontifex-to-orchestrator-repino-mcp-manual-v1.22.0-relatorio.md`. Depois, parar.

---

## Emenda 1 — em pausa até ao ciclo seguinte do KG (2026-12-08)

**Decisão do lead (2026-12-08, na sessão do Orchestrator):** o KG e o MCP param enquanto o Manual fecha o tema 4 e a arrumação. O Codex não publica sobre a v1.22.0. O ciclo completo passa para a versão seguinte do Manual.

- **Este despacho fica em pausa.** O re-pino faz-se sobre o KG desse ciclo; a versão continua a ser a `0.26.0`, ou a seguinte.
- **Mantém-se tudo o que se pede.** As perguntas de controlo ganham o tema 4: o modelo de ameaças da fábrica e o atacante com IA. O Orchestrator emenda quando houver tag.
- **Pode avançar já, sem release**, porque não depende do KG: o ponto 4, a medição do tamanho das respostas de cada tool, num registo de aceitação.
- O `latest` do npm continua na 0.22.0.

---

## Emenda 2 — o KG do ciclo seguinte é sobre a v1.23.0 (2026-12-08)

O Manual v1.23.0 está publicado (`80d576df` → `b9344f53`). O Codex compila sobre ele (Emenda 3 do despacho dele). **A pausa mantém-se até o Codex publicar.**

Quando arrancar, o re-pino segue sobre o KG da v1.23.0, e as perguntas de controlo do ponto 3 ganham duas:
- **a fábrica:** quando é exigido o modelo de ameaças da fábrica, e de quem é;
- **o atacante com IA:** o que muda no exercício.

O ramo `measure/tamanho-respostas-0.26` entra no ramo de versão. As quatro tools sem `size_estimate` corrigem-se nessa versão. A paginação por omissão da matriz de verificação também entra, se o lead a aprovar, porque é a única resposta que passa o limite dos clientes.

---

## Emenda 3 — o KG v4.1.0 está publicado; o re-pino pode arrancar (2026-12-08)

**KG v4.1.0, contrato v4.1 (aditivo), sobre o Manual v1.23.0 (`b9344f53`).**
- Tags `v4.1.0` e `kg-v1-manual-v1.23.0-aligned-2026-12-08`; `master` do KG em `1054526`.
- Registo: `2026-12-08-codex-to-orchestrator-publicacao-kg-v4.1.0.md`.
- Nota de contrato: `2026-12-08-codex-to-pontifex-contrato-kg-v1.23.0.md`.

**A pausa acaba.** O re-pino arranca com o «sim» directo do lead na tua sessão. Pedem-se os pontos 1 a 5, com as Emendas 1 e 2.

O que é novo em relação ao que pedias:
- **O mapa é cumulativo** e traz a `base_release` em cada linha e no manifesto. Os ids desde a v2.0.0 resolvem-se num só passo. Deixa de ser preciso fixar a base à mão.
- **`sem:concept:ztcs` passa a `sem:concept:zonas-de-confianca`**, com a sigla como alias.
- **As fases `unassigned`** passam de 39 para 87 atribuições, porque 23 histórias ganharam atribuições. Confirma o efeito no `site_phases`, se o expuseres.
- **Paginação da matriz de verificação por omissão:** ainda **à espera da decisão do lead.** Se ele não decidir antes da release, a 0.26.0 sai sem ela.

**Relatório:** o nome do despacho, ou `2026-12-08-pontifex-to-orchestrator-repino-mcp-kg-v4.1.0-relatorio.md`. Depois, parar.
