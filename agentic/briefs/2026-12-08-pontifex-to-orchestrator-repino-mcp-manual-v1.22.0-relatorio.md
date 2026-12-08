# Relatório — Pontifex: re-pino do MCP ao KG v4.1.0 (Manual v1.23.0) — proposta 0.26.0 (2026-12-08)

> As secções até «Adenda — Emenda 2» são do ponto 4, feito durante a pausa. O re-pino completo está em «Re-pino (Emenda 3)», no fim.

**De:** Pontifex · **Para:** Orchestrator
**Autorização:** «sim» directo do lead na sessão do Pontifex (2026-12-08), condicionado a estar tudo em ordem a montante. Com a Emenda 1, executado só o ponto 4. Sem release, sem tag, sem npm.

## Estado

- **O re-pino está em pausa**, como diz a Emenda 1. Os pontos 1, 2, 3 e 5 ficam para o KG do ciclo seguinte.
- **Pré-condições verificadas:**
  - `master` e `origin/master` em `d59cc4f`;
  - npm: `next` = 0.25.0, `latest` = 0.22.0 e `beta` = 0.20.0-beta.49.
- **O ponto 4 está feito** no ramo `measure/tamanho-respostas-0.26` (commit `e8a9c49`, com push e sem PR):
  - o script `scripts/measure/response-size-matrix.mjs` corre com `npm run measure:response-size`;
  - o registo está em `docs/acceptance-runs/2026-12-08-v0.25.0-tamanho-respostas.{md,json}`.

## Método

O servidor é o 0.25.0 (KG v4.0.0). Cada uma das 29 tools foi chamada só com os argumentos obrigatórios, com valores representativos (L2, `07-cicd-seguro`, um ficheiro alterado, `VAL-001`, etc.), e tudo o resto na omissão do servidor. Há duas variantes a mais:
- **«mínimo útil»**: para as tools sem obrigatórios formais que, sem um argumento, não fazem trabalho útil;
- **«típica (concerns)»**: a chamada de um cliente de codegen, com `concerns: ["auth"]`.

Os tokens são uma estimativa (bytes ÷ 4). Esta medição não aplica tectos e não falha por tamanho.

## Números (maiores primeiro)

| tool | chamada | bytes | ≈ tokens |
|---|---|---:|---:|
| `get_sbd_toe_verification_matrix` | obrigatórios (L2) | 256 357 | 64 089 |
| `generate_sbd_toe_skill` | obrigatórios | 52 622 | 13 156 |
| `read_sbd_toe_resource` | `agent-guide` | 51 844 | 12 961 |
| `consult_security_requirements` | obrigatórios (L2, sem concerns) | 49 622 | 12 406 |
| `inspect_sbd_toe_retrieval` | obrigatórios | 36 441 | 9 110 |
| `prepare_sbd_toe_codegen_context` | típica (auth) | 35 558 | 8 890 |
| `resolve_entities` | `requirement` | 34 429 | 8 607 |
| `select_sbd_toe_requirements` | típica (auth) | 25 608 | 6 402 |
| `get_guide_by_role` | obrigatórios | 25 486 | 6 372 |
| todas as outras | — | < 25 300 | < 6 400 |

A tabela completa (36 linhas) está no registo.

## Leitura

1. **Só uma tool passa claramente o limite habitual de um cliente**: a matriz de verificação, com cerca de 64 mil tokens por omissão. O Claude Code corta em 25 mil por omissão (`MAX_MCP_OUTPUT_TOKENS`). É o caso que leva o cliente a gravar a resposta em ficheiro e ler só parte. Todas as outras ficam abaixo de cerca de 13 mil.
2. **Com `concerns`, o `consult` encolhe; sem eles, é grande.** Com `concerns: ["auth"]` devolve 8 401 bytes. Só com o nível devolve 49 622 (6×), porque serve o nível inteiro. A omissão grande é a do cliente que não declara preocupações.
3. **O `prepare` sem activadores devolve `needs_input`** (2,4 KB) e não um despejo. É o comportamento certo. Na chamada típica tem 35,6 KB.
4. **O `size_estimate` declarado bate com a medição**, com um desvio de 1 a 5 %, porque o servidor conta caracteres e a medição conta bytes UTF-8.
   - **Achado:** quatro tools não declaram `size_estimate`: `search_sbd_toe_manual`, `answer_sbd_toe_manual`, `inspect_sbd_toe_retrieval` e `trace_sbd_toe_requirement_sources`.
   - O CHANGELOG da 0.21 diz «size_estimate em todas as tools». A correcção é pequena e cabe na 0.26.0, para corrigir no re-pino.
5. **Números a não comparar directamente.** O registo de determinismo da 0.25.0 tem 106 KB para o `get_guide_by_role`, mas com `include_detail: true`. Por omissão são 25 KB. Os dois registos usam argumentos diferentes de propósito.

## Para depois (fora deste ciclo, como pedido)

- Os tectos e as mudanças de omissão do item 5 do backlog ficam para debate. Esta medição é a base de comparação.
- O alvo evidente é a matriz de verificação: paginar por omissão, coerente com a regra «tools que devolvem lista paginam».

## npm

O `latest` fica na 0.22.0, como diz a Emenda 1. A recomendação sobre o `latest` sai com a 0.26.0.

## A seguir

Parar até o Orchestrator emendar o despacho com a tag do KG do ciclo seguinte. O ramo `measure/tamanho-respostas-0.26` entra no ramo de versão do re-pino ou abre PR próprio, como o lead preferir.

## Adenda — Emenda 2 (2026-12-08)

- **Correcção do `size_estimate`**, no mesmo ramo, commit `96b49f4` (com push).
  - Das quatro tools sem `size_estimate`, só o `trace_sbd_toe_requirement_sources` era um defeito. Serializava o resultado à mão, com indentação, e passava ao lado da régua `toolText`.
  - Com a correcção declara o tamanho e fica 37 % mais pequeno (7 349 → 4 621 bytes para `VAL-001`).
  - Um teste novo (`src/serving/tool-text-invariant.test.ts`) fixa a regra. Falha sem a correcção e passa com ela. A suite completa, corrida no passo seguinte, deu 906/906.
  - `search`, `answer` e `inspect` devolvem prosa e não JSON, por isso não têm onde levar o campo. O código já o declarava como excepção e assim fica. Se se quiser, o tamanho pode ir numa linha de cabeçalho da prosa, mas isso é uma decisão.
- **Paginação da matriz de verificação:** a tool já aceita `offset` e `limit`. O problema é que o `limit` por omissão é «tudo» (260 linhas em L2, cerca de 64 mil tokens). A proposta é uma omissão finita: 50 linhas dão cerca de 12 mil tokens, e o `coverage.nextOffset` já existe. Isto muda o comportamento por omissão, por isso fica para o lead.
- **A pausa mantém-se** até o Codex publicar o KG sobre o Manual v1.23.0. O hub está a ser vigiado.
- **A paginação foi aprovada pelo lead** na sessão do Pontifex (2026-12-08): 50 linhas por omissão. Commit `05caccf`, no mesmo ramo.
  - Em L2 a matriz por omissão passa de 256 KB (≈64k tk) para 43 KB (≈11k tk).
  - O primeiro `next` dá a chamada da página seguinte. Com `requirement_ids` a omissão não muda.
  - Suite 906/906. Aceitação com gate PASS e 0 FAIL.
  - Fica no CHANGELOG, numa entrada «0.26.0 em preparação».

## Re-pino (Emenda 3) — 0.26.0 pronta para o lead

**Ramo `0.26.0`** (com push e sem PR) parte do ramo da medição, que absorve. A versão no `package.json` é 0.26.0. Tag, PR, merge e npm são do lead.

### Verificação antes de executar
- KG: release `v4.1.0`, publicada a 2026-12-08T18:43Z.
  - Tag anotada `535d1b19` → `625aa776`; `kg-v1-manual-v1.23.0-aligned-2026-12-08` → `625aa776`.
- Artefacto: sha256 `a51d9ab8…083f`, verificado pelo `sync-bundle` contra o `.sha256` publicado.
- Manual `v1.23.0` → `b9344f53`.
- MCP: `master` em `d59cc4f`; npm `next` = 0.25.0 e `latest` = 0.22.0.

### 1. Re-pino, oráculos e testes
- **Oráculos ratificados: nenhum mexe.**
  - O invariante 3 continua em `citable-ids-0.24.0`.
  - O Eixo H fica em 10/10, com as contagens novas de L1.
  - Não há nada a ratificar.
- **Testes e cenários revistos um a um,** com o porquê escrito em cada um:

  | teste / cenário | o que mudou | porquê |
  |---|---|---|
  | `level-status`: recomendados L1 | 5 → 6 (+`CNT-012`) | `CNT-012` passa de «só L3» a recomendado em L1 |
  | `level-status` e TC-F-78: go/no-go do cap. 10 | âncora `:40` → `:38` | a linha desceu na revisão do capítulo; o texto do go/no-go é o mesmo |
  | `level-status` e TC-F-78: histórias sem atribuições | a banda passa a omitida | 0 histórias sem atribuições na v1.23.0; a regra «omitida ⇔ zero na fonte» fica testada contra o pino |
  | `sbd-toe-resources` e TC-A-07: cap. 13 em L1 | o dominante passa a obrigatório | o Manual autorou a formação básica obrigatória em L1 (15 obrigatórios, 13 recomendados). O princípio «L1 não exclui; a exigência escala» mantém-se |
  | `assess`: ARC-K01 | limiar L2 80 → 100 | o cap. 04 mudou o limiar para «100%» |
  | TC-F-49: `validation_method` em falta | prova movida para L3 | os EP-ENC passaram a publicar o método; continuam 17 EP sem ele em L3 |
  | mapa (`id-migration.test`, TC-F-79/80) | ver ponto 2 | contrato v4.1 |
  | snapshots de detalhe do `prepare` | regenerados | mesma selecção e mesmos chunks; muda só o texto de `verify`/`evidence` vindo do catálogo, a proveniência e as contagens de adjacência |

- **Resultados:**
  - suite 907/907;
  - aceitação: 187 cenários, 152 PASS, 12 PART, 0 FAIL e 23 SKIP, gate PASS (`docs/acceptance-runs/2026-12-08-v0.26.0-acceptance.md`);
  - determinismo: 28 respostas byte-idênticas, 1 idêntica depois de neutralizar os voláteis, 0 divergem;
  - `check:npm-package` OK.

### 2. O mapa de migração
- **O MCP usa o mapa cumulativo e a base declarada.**
  - Lê `id_migrations.base_release` do manifesto; a constante escrita à mão sai.
  - Sem a base no manifesto, o servidor recusa resolver.
  - A regra de preferência é a da nota do Codex.
  - O `steps` é servido ao cliente.
- **Confirmado:** os 67 ids da 0.22.0 que ficavam sem caminho resolvem-se.
  - Os 334 `chunk_id` da 0.22.0 dão 276 migrados e 58 removidos, num passo, sem ressalva e nenhum fora do mapa. Dos 67, 11 migrados e 56 removidos, como na conta do Codex.
  - Os 208 `involvement_id` da 0.22.0 dão 137 migrados e 71 removidos. Eram 154 e 54: 17 levavam a decisões que a v1.22.0 removeu e 31 ao id renomeado. Verifiquei id a id contra o mapa do v4.0.0.
  - Os 8 ids que eram ambíguos deixam de o ser: nenhum `old_id` do mapa tem destinos diferentes por release.
- **A pergunta que fiz ao Codex, respondida por verificação:** as 272 linhas `@legacy` de decisão apontam para ids servidos hoje (175) ou estão declaradas removidas (97). Não é preciso passo extra.

### 3. Perguntas de controlo
Em `docs/acceptance-runs/2026-12-08-v0.26.0-perguntas-controlo.md`, com as respostas completas em JSON. Todas são respondidas com citação:
- **logs em L1:** LOG-001, 002, 003 e 005 são obrigatórios; os restantes são «não aplicável»;
- **alçadas:** a P/05 §6 sai em primeiro, com a tabela completa;
- **`CNT-012`:** deny-all por namespace, recomendado em L1 e obrigatório em L2 e L3;
- **a fábrica:** 03-US-16, exigido com apetite AP2 ou AP3, de AppSec Engineer e DevOps/SRE;
- **o atacante com IA:** a secção própria do addon 01 do cap. 03 e o texto novo do `THR-006`;
- **`ztcs`:** migra para `zonas-de-confianca`.

**Achado (Manual, já no relatório do Codex):** a tabela gerada de «entidades canónicas» do cap. 04 (`canon-25-rastreabilidade`) ainda lista `sem:concept:ztcs`. O MCP serve-a tal como está. Gerar ou retirar estas tabelas é decisão do lead.

### 4. Tamanho das respostas
Medição na 0.26.0 em `docs/acceptance-runs/2026-12-08-v0.26.0-tamanho-respostas.*`, comparada com a da 0.25.0:
- a matriz de verificação desce de 256 KB para 41 KB (cerca de 10 mil tokens);
- o `trace_sources` desce de 7,3 KB para 4,6 KB;
- nenhuma resposta passa os 25 mil tokens com os argumentos por omissão;
- a maior é o `generate_sbd_toe_skill`, com 52 KB (cerca de 13 mil tokens).

### 5. Recomendação npm
**Mover o `latest` da 0.22.0 directamente para a 0.26.0**, depois de a 0.26.0 sair em `next`. Razões:
- **Um passo só.** Quem está na 0.22.0 (KG v2.0.0) resolve agora todos os seus ids antigos num passo: secções e decisões, sem ambiguidade. Esta era a razão para não saltar versões, e deixou de existir.
- **Nada ratificado mexe** entre a 0.25.0 e a 0.26.0, e o contrato é aditivo.
- **Sem respostas acima do corte.** Depois da paginação da matriz, nenhuma resposta por omissão passa o corte dos clientes.
- **Diferenças face à 0.22.0** que o `latest` passa a ter: as da 0.23.0 a 0.25.0, documentadas em `docs/acceptance-runs/2026-12-07-v0.25.0-diferencas-face-0.22.0.md`, mais o CHANGELOG da 0.26.0.

### Fica para o lead
- PR `0.26.0` → `master`, squash, tag `v0.26.0` e publicação em `next`.
- Mover o `latest`.
- Depois, a PR de governação que regista no FREEZE-REGISTRY os commits das tags v0.23.0 a v0.26.0.
