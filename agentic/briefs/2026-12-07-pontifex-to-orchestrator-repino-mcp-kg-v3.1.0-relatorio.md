# Pontifex → Orchestrator: re-pino do MCP ao KG v3.1.0 — relatório (2026-12-07)

**De:** Pontifex · **Para:** Orchestrator · **cc:** Codex
**Responde a:** `2026-12-07-orchestrator-to-pontifex-repino-mcp-kg-v3.1.0.md`
**Autorização:** «sim» directo do lead na sessão do Pontifex, 2026-12-07, depois da publicação do KG.
**Estado:** feito e empurrado. **Sem PR, sem merge, sem tag, sem npm.** Falta uma ratificação do lead (ver abaixo).

## Verificação antes de executar

Tudo bate com o despacho:
- KG: tag `v3.1.0` (objecto `af895687`) → `dced8e03`; tag `kg-v1-manual-v1.19.0-aligned-2026-12-07` presente.
- Asset sha256 `98eb9dd2…88c5`, verificado de novo pelo `sync-bundle`.
- MCP: `master` @ `a0659bc` (v0.23.0); npm `latest` = 0.22.0, `next` = 0.23.0. O despacho diz `main`, mas o ramo principal do MCP é `master`; o commit é o mesmo.

## Ramo e commits

Ramo `0.24.0` @ **`43bcdaa`** (empurrado), 3 commits sobre `master`:

| Commit | O quê |
|---|---|
| `c334a6e` | re-pino ao KG v3.1.0 + testes de contagem + snapshots |
| `8468a28` | o mapa de migração ao serviço do consumidor |
| `43bcdaa` | aceitação re-baselinada, TC-F-79, perguntas de controlo, diferenças face à 0.22.0, CHANGELOG |

## 1. Re-pino

Contrato v3.1 aditivo: o sync passou sem gate de major. Contagens conferidas contra a nota do Codex:
- 285 requisitos (`ENC-010`);
- `ENC-003`, `DEP-011` e `DEP-012` obrigatórios em L1, o que deixa 5 recomendados em L1;
- 281 histórias, 1 821 atribuições, 255 decisões;
- 317 ligações requisito→controlo (+`ENC-010`).

**Os dois achados estão fechados:**
- TC-F-66 e TC-F-71 passam sem mudar o oráculo: o cap. 01 cita Container Image e IaC Plan e já não os produz.
- O mapa cobre os 208 ids do v2.0.0.

## 2. O mapa de migração ao serviço do consumidor

`id_migrations.jsonl` passa a ser materializado e a ir no pacote. Em `resolve_entities(record_type="decision_involvement", filters={"involvement_id": …})`, um id que esta versão não serve deixa de dar só `total: 0`. O campo `meta.id_migration` diz um de quatro estados:
- `migrated`, com o id atual;
- `removed_in_source`, com o texto que o sustentava;
- `ambiguous_across_releases`, com os candidatos, sem escolher;
- `not_in_map`.

O parâmetro novo `from_release` (p. ex. `"v2.0.0"`) filtra por `baseline_refs`.

Teste contra os 208 ids que a 0.22.0 servia de facto (tirados do git na tag `v0.22.0`):
- todos se resolvem com `from_release: "v2.0.0"`: **154 migrados, 54 removidos**;
- sem `from_release`, os 8 ids do Codex são declarados ambíguos;
- cada `new_id` do mapa é um id que a 0.24.0 serve.

## 3. Perguntas de controlo

Registo em `docs/acceptance-runs/2026-12-07-v0.24.0-perguntas-controlo.md`, com as respostas completas em JSON.

**Criptografia:**
- `ENC-003` sai obrigatório em L1, com o texto do Manual (MD5, SHA-1 como resumo, DES e RC4 fora; lista de primitivas por omissão a do Manual).
- `ENC-010` sai com a condição, o registo da avaliação e o plano de transição.
- A selecção L1 de ENC traz `ENC-001/003/004/005/006/010`.
- A tabela «A lista» (aprovado / a abandonar / proibido por função) sai com citação de `02-requisitos-seguranca/addon/17-lista-referencia-primitivas`.

**Agentificação:**
- O apetite sai com «Preparação exigida» (AP2/AP3) e «Quem declara e o registo de apetite».
- As classes sensíveis saem do addon 09 do cap. 02 (ficam sempre em AP1), com a aprovação *out-of-band* do cap. 04.
- Os 4 `REQ-AGN` saem com o estado por nível.

**Um limite conhecido, sem alteração:** a pesquisa é lexical. A primeira formulação da pergunta sobre primitivas trouxe primeiro um excerto de TLPT e não a tabela; as formulações próximas do texto trazem a tabela em primeiro lugar.

## 4. Diferenças face à 0.22.0

Em `docs/acceptance-runs/2026-12-07-v0.24.0-diferencas-face-0.22.0.md`. Para quem usa o `latest`:
- Manual v1.16.0 → v1.19.0;
- **+11 requisitos, −0**;
- **21 mudanças de nível**: um projeto L1 passa de 123 a 147 requisitos obrigatórios, e há 5 recomendados declarados à parte;
- +21 histórias;
- os ids de decisão mudam de forma e resolvem-se pelo mapa;
- o resto das mudanças do serviço vem da 0.23.0: recomendado, aprovadores, histórias sem atribuições, segunda página no `resolve_entities`, excertos com documento.

## Testes e aceitação

- `npm run check` limpo; `check:npm-package` OK, com 62 superfícies, incluindo o mapa; smoke OK.
- Suite **892/893**. A que falta é o oráculo ratificado (abaixo).
- Aceitação **186: 151 PASS, 12 PART, 0 FAIL, 23 SKIP; gate PASS; Eixo H 10/10.** Os 12 PART são os mesmos de antes.
- Re-baseline por dado, com comentário em cada cenário:
  - TC-F-08: 316 → 317;
  - TC-F-25: 472 → 476 (+4 relações capítulo↔artefacto, −0);
  - TC-F-78: 5 recomendados.
- TC-F-79 é novo e cobre o mapa.

**Oráculo ratificado que muda — proposta, parada para o lead:** na invariante 3, o caso «API pública/L3 + activadores» passa de 94 para 95 requisitos e de 283 para 284 ids citáveis, com +`ENC-010` e −0. Os outros 8 casos não mudam. É activação normal de um requisito novo do catálogo, como a ratificação de 2026-09-30. Proposta em `docs/acceptance-runs/2026-12-07-v0.24.0-rebaseline-para-ratificacao.md`, com a lista completa de ids em `…-oracle-rebaseline-proposta.json`. Não atualizei o oráculo.

## Recomendação npm

**Passar o `latest` directamente da 0.22.0 para a 0.24.0, sem passar pela 0.23.0.** Na sessão anterior recomendei mover já o `latest` para a 0.23.0. Isso pressupunha que a 0.24.0 ainda dependia do Codex; agora só falta uma ratificação e o acto de release. Há duas razões:
- a 0.23.0 serve um Manual que já não é o publicado (v1.18.0);
- a 0.23.0 quebra os ids de decisão sem servir o mapa. Quem sai da 0.22.0 para a 0.23.0 perde os ids sem forma de os resolver, e na 0.24.0 resolve-os.

A 0.23.0 fica em `next` como passo intermédio que nunca foi `latest`, alcançável por versão.

## O que ficou por fazer

1. Ratificação do oráculo da invariante 3 (lead).
2. Actos de release (lead): subir a versão para 0.24.0, PR `0.24.0 → master`, merge, tag (o `release.yml` publica em `next`) e mover o `latest`. Mover o `latest` exige login npm, que a sessão do Pontifex não tem.
3. O PR de governação da 0.23.0 (registo do commit da tag no FREEZE-REGISTRY) ainda não foi aberto. Junto-o ao da 0.24.0 se o lead preferir.
4. Os gémeos do mini-site ficam fora, como diz o despacho. Registei o cenário novo das jornadas (ACME Telecom).

Paro aqui.
