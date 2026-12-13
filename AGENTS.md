# Treino do Renan — contexto para agentes (Codex, Claude)

App de treino (A, B, C e D) para iPhone, instalado na Tela de Início como PWA.
A **ficha 3** (13/11/2026) organiza quatro sessões por semana. A e C são superiores, na segunda e quinta. B e D são pernas e tronco, na terça e sexta. A ficha 2 (28/09/2026 a 12/11/2026) continua disponível para histórico e sessões antigas.
Publicado no GitHub Pages: **https://dheprx.github.io/treino-app/** (repositório `DhepRX/treino-app`, branch `main`, pasta raiz).
O dono usa o app na academia, pelo celular. Textos da interface em **português do Brasil**, curtos e diretos.

## Arquivos

| Arquivo | O que tem |
| --- | --- |
| `index.html` | O app inteiro: HTML, CSS e JavaScript no mesmo arquivo, sem build e sem dependências |
| `sw.js` | Service worker: guarda o app para abrir sem internet |
| `manifest.webmanifest` | Nome, cores e ícones para instalar |
| `icon-180.png`, `icon-192.png`, `icon-512.png` | Ícones (halter amarelo no fundo preto), gerados de `icone.svg`. Ao trocar o desenho, suba o `?v=` nos links do `index.html`, do `manifest.webmanifest` e do `sw.js` |
| `icone.svg` | Desenho do ícone, 512 × 512, sem transparência (o iPhone arredonda os cantos) |
| `README.md` | Instruções para o dono (publicar, instalar, backup) |
| `AGENTS.md` | Este arquivo |
| `.nojekyll` | Faz o GitHub Pages publicar os arquivos como estão |

## Regras que não podem quebrar

1. **Caminhos relativos** (`./sw.js`, `icon-192.png`). O site roda na subpasta `/treino-app/`.
2. **Ao publicar qualquer mudança, troque `VERSAO` em `sw.js`** (neste código, `treino-renan-v31`) para o celular pegar a versão nova.
3. **Não mude o formato dos dados salvos sem migração.** Os treinos ficam só no celular (`localStorage`); perder o formato é perder o histórico.
4. **Não renomeie os `id` dos exercícios** (`a1`…`d6`, `e1`…`e7`): eles são as chaves do histórico e da sugestão de carga. Para trocar um exercício, mude `nome`, `maq`, `como` etc. e mantenha o `id`. Movimento novo ou com carga que não dá para comparar (máquina → halteres ou polia) ganha id novo (próximo: `e8`). O que sai dos treinos continua em `X2` (ou em `W1`), porque `CONHECIDOS` e o histórico dependem dele: `e1` (remada na máquina) saiu em 28/09/2026 e foi trocada pela `e5`; `a3` e `b4` (voador) saíram do C e foram trocados pelas `e6` e `e7` (polia), porque a Smart Fit do dono não tem o voador.
5. Sem bibliotecas externas além da fonte Archivo do Google Fonts. Sem framework nem dependências npm no app. Playwright é permitido somente para testes; veja `testes/README.md`.
6. Tudo precisa funcionar offline, menos os vídeos e o backup no GitHub.
7. **Não apague a ficha 1** (`W1`): o histórico antigo usa os nomes dela. Treino salvo sem o campo `ficha` é da ficha 1.
8. **Tema sempre claro**, mesmo com o iPhone no modo escuro: foi o estilo que o dono escolheu. Não volte o `prefers-color-scheme: dark`.
9. **Dados pessoais novos entram por importação local.** Não publique arquivos de contexto, medições ou relatos pessoais no HTML, testes, logs ou PR. A tela Rotina é genérica; o arquivo JSON pessoal fica fora do repositório público.

## Dados (localStorage)

- `treino-renan-v1`: estado principal `{ v:1, cur, hist, upd }`
  - `cur`: treino em andamento `{ wid, start, sets:{ [exId]: [{kg, reps, done}] }, warm }` ou `null`
  - `cur` também tem `ficha` (1, 2 ou 3). Continua com a versão em que começou até finalizar. Sem o campo, é da ficha 1.
  - `hist`: treinos feitos `[{ id, wid, ficha?, start, end, sets, manual?, n?, rot?, fonte? }]`; `wid` é `A`–`D` ou `X` (outro treino); `ficha` ausente = ficha 1
  - Treino marcado à mão no calendário ganha a ficha atual se for hoje, ou a que valia na data (`fichaDoDia()`).
  - `agendaTreino` guarda trocas por segunda-feira da semana (`AAAA-MM-DD` → `{A,B,C,D}` com índices de 0 a 6). Os quatro índices são os dias de treino daquela semana; as letras são só as chaves do formato (a ordem dos treinos vem da sequência). Sem troca, usa a semana padrão. A restauração mantém as trocas locais e recupera semanas ausentes.
  - Campos opcionais novos em `cur`/`hist`: `feedback:{[exId]:{rir?,tecnica?,dor?}}`, `plano:{[exId]:nSeries}` e `modo` (`completo`, `curto`, `adaptacao`). `rir` é inteiro 0–5 (5 = cinco ou mais repetições sobrando na última série); `tecnica` é `boa`/`ajustar`; `dor` é `nao`/`sim`. Omitido significa não informado. `sanitize()` valida cada campo, conserva formato v1 e não inventa respostas nos backups antigos. O plano/modo salvo registra a prescrição usada, sem transformar um treino reduzido em completo ao reabrir.
  - Histórico com `interrompido:true` guarda relatos quando a sessão termina sem séries concluídas. Não avança sequência, adaptação, frequência nem bloqueia outro treino no dia; continua visível no calendário/histórico e na análise dos relatos.
  - Tudo que entra passa por `sanitize()`. Ao ler, o app chama `sanitize(JSON.parse(...))`.
  - Na primeira abertura, carrega `SEED` (treinos até 26/09/2026).
  - `cur` e `hist` podem conter `aquecimento:{[exId]:[{kg,reps,done,rest}]}` (até seis por exercício). `rest` é o descanso em segundos. Não entra em séries de trabalho, frequência, adaptação ou progressão. Uma sessão só com aquecimento fica interrompida e não avança a fila.
  - `ordemConcluidos` opcional guarda os IDs na ordem de conclusão. Afeta só a posição dos cards na tela e continua válido ao recarregar ou reabrir o treino.
  - Séries de trabalho aceitam `rir`, `nota` e `unidade` opcionais (`halter`, `total`, `maquina`, `desconhecida`); valores ausentes continuam desconhecidos e cargas não são convertidas.
  - `preferenciasTreino.adaptacaoConcluida` só é gravado quando o usuário confirma que já fez a adaptação; a data atual não confirma essa etapa.
  - `encerramento` opcional distingue `completo`/`reduzido`/`interrompido`; `proximo` opcional guarda a escolha explícita de continuar a fila ou repetir a sessão. A contagem sempre vem das séries executadas. Uma sessão reduzida/interrompida não satisfaz o critério de duas sessões completas para progressão.
  - `rotina` é opcional e validada por `cleanRotina()`: fontes, referências, refeições por dia/tipo, marcações, medidas, cotações, pendências, orientações e estoque. `mergeRotina()` junta IDs sem apagar edições locais. Arquivos antigos sem a extensão continuam válidos. A restauração local e a configuração da nuvem conciliam também essa extensão.
- `treino-renan-pre-contexto`: cópia do estado anterior à última importação de rotina, sem a chave do GitHub. Se essa cópia não puder ser gravada, a importação é recusada.
- `treino-renan-backup`: data (ms) do último backup, manual ou automático.
- `treino-renan-curta`: versão curta do treino em andamento `{ start, tronco }` (fica fora dos dados do treino).
- `treino-renan-nuvem`: backup automático `{ repo, token, pendente, ultimo, erro, sha?, conflito? }`. Grava `backup.json` num repositório **privado** via GitHub Contents API. A chave fica só no aparelho.
  `sha` é a versão remota confirmada, ou `null` se ainda não havia arquivo ao configurar. Sem SHA conhecido, com SHA divergente ou com resposta 409, o envio fica pausado, com pendência preservada. Configurar num celular com dados compatíveis recupera o histórico e `cur` sem enviar. Restaurar acrescenta dados conforme as regras da restauração local e não resolve divergência de versões.
  `treino-renan-nuvem-anterior` guarda a cópia remota, sem chave, antes de uma substituição explícita. Se a cópia não puder ser gravada, não substitui. A escrita continua condicionada ao SHA da cópia guardada.
  `gravarNv()` informa se conseguiu persistir a configuração. `confirmarConfigNv()` preserva a configuração anterior em falha; ligar/trocar chave não inicia um envio nem afirma sucesso sem salvar chave e pendência. Desligar também mantém a configuração anterior e avisa se a gravação falhar.

## Onde mexer no `index.html`

- **Fichas:** `W1` (ficha 1, até 27/09/2026, completa) e `W2` + `X2` (ficha 2). `X2` guarda cada exercício da ficha 2 uma vez;
  `W2` lista os treinos como `[id, séries]`, porque o mesmo exercício aparece em mais de um treino com séries diferentes.
  `W3` deriva de `W2`, retirando a5/b6 do B e a5/a7 do D. `montar()` cria `FICHAS` e `ATUAL = 3`. Use `treinoDe(ficha, letra)`, `treinoTela(letra)` e `exTela(id)`.
  Cada exercício tem `e.w` (letra) e `e.f` (ficha). Não existe mais `EX` global.
- **Campos de exercício:** `id, vid (YouTube), nome, maq, s (séries), r:[mín,máx], rest (s), kg (carga inicial), inc (quanto subir), yt (busca no YouTube), como[], erros, troca`
  e, quando precisar: `lado`, `perna`, `braco` (meta "cada lado/perna/braço"), `tempo` (segundos, com cronômetro), `semPeso` (só repetições), `extra` (texto na meta),
  `pernas` (orientação de esforço das pernas), `tronco` (entra na versão curta se ele quiser), `par` e `parCurto` (emendado sem descanso; só na ficha 1).
- **Vídeos (`vid`):** todo exercício tem um. Os de `a5`, `b6` e `e1`…`e7` foram escolhidos pelo título na busca do YouTube, sem conferir pelo oEmbed (o ambiente de teste bloqueia o YouTube). Se um não abrir no app, troque o `vid`.
- **Séries que valem hoje:** `S(e)`. Na **adaptação** e na **versão curta**, no máximo 2. A adaptação contabiliza A, B, C e D nas fichas 2 e 3 por usarem os mesmos movimentos.
- **Sugestão de carga:** `suggest()` mantém a carga preenchida. `analisarExercicio()` compara duas sessões completas no topo da faixa e com a mesma carga. A ficha 3 reaproveita sessões da ficha 2 para movimentos que continuam naquele treino e usa o plano/tabela de origem para avaliar se foram completas. O aviso exige execução controlada, ausência de desconforto e reserva explícita nas duas sessões. Sessões curtas e de adaptação não geram progressão. A carga nunca aumenta automaticamente.
- **Acompanhamento:** `renderProgresso()` mostra frequência real e comparação dos registros disponíveis, atualizada ao salvar/restaurar. É uma análise local por regras, sem serviço de IA, diagnóstico ou acesso à conversa. Registros manuais contam na frequência, não como séries detalhadas. `feedbackHTML()` recebe as respostas opcionais nos cards; ficam no estado e backup privados, nunca no código público.
- **Avisos da ficha 2:** `avisosHTML()` (adaptação ou esforço, cargas antigas de perna, segurança).
- **Aquecimento:** `warmHTML()` mostra só o lembrete de cardio (`warm['0']`). As chaves antigas `warm['1']` e `warm['2']` continuam aceitas nos backups.
  O aquecimento usa os mesmos `setRowHTML()`, `restRowHTML()` e cronômetros das séries de trabalho. As linhas A1 e A2 do primeiro exercício são sugestões vazias até a interação; uma lista salva, inclusive vazia, tem prioridade. Os ajustes para editar o descanso e remover ficam abaixo da lista. Dados e cronômetros têm chaves separadas das séries de trabalho.
- **Rotina:** `setupRotina()` liga a importação e formulários; `renderRotina()` desenha a tela. Quantidades desconhecidas são `null`, não zero. Compras somam alimento/unidade/base, descontando somente estoque compatível; a vitamina fracionada tem apenas um total diário. A data da importação não é data da medição. Cotações sempre mantêm a base e a data informadas.
- **Histórico detalhado:** `compact()` mantém as séries dos `KEEP_DETAIL` (200) treinos mais recentes, cerca de um ano com 4 por semana; os mais antigos guardam só o total (`n`). Um treino ocupa ~1,8 KB; não reduza o limite sem um motivo, porque a compactação apaga detalhes no aparelho.
- **Sincronização legada:** se o estado passar do limite de `fitForDb()` (240 mil caracteres), ele preserva o histórico local e interrompe a tentativa legada; nunca compacta nem apaga histórico para caber. O backup completo em arquivo e no repositório privado continua disponível.
- **Séries do treino em andamento:** `curSet()` só devolve séries quando o treino em andamento é o da tela (os ids se repetem entre os treinos da ficha 2).
- **Peso e repetições digitados uma vez:** `segue()` copia o valor para as séries seguintes; `anterior()` repete o valor da série anterior ao marcar.
- **Séries e cards minimizados:** `setRowHTML()` desenha uma série (feita vira linha "18 kg × 8 · editar"); `trocarSerie()` redesenha só ela.
  `exHTML()` / `warmHTML()` viram uma linha quando o exercício/cardio está completo; `fecharDepois()` minimiza, move o exercício para o fim e mostra o próximo pendente. Desmarcar uma série devolve o exercício à posição entre os pendentes.
  `abertos` (completos abertos na mão), `fechados` (minimizados antes de terminar, via "Minimizar todos" ou "Minimizar") e `seriesAbertas` ficam só em memória;
  ao terminar um exercício, o próximo por fazer que estava em `fechados` abre sozinho.
- **Um treino por dia** (pedido do dono): `treinoHoje()` acha o treino salvo hoje. Sem treino em andamento, a aba dele mostra `concluidoHTML()` e as outras `jaTreinouHTML()`; todas ficam travadas (`travado()`) até o dia seguinte. `reabrir()` volta o treino salvo para `cur` (cópia das séries); ao finalizar, `addEntry()` substitui o salvo pelo mesmo `id`, e descartar não apaga o salvo. No calendário, dia com treino (`diaOcupado()`) não mostra "Registrar treino"; dias antigos com dois treinos mostram um aviso para apagar o que sobrou.
- **Treino esquecido aberto:** `esquecido()` (mais de 5 h); ao finalizar, salva com a duração `min` do treino.
- **Descanso, apito e tela acesa:** `startRest()`, `beep()`, `somOn()`, `wake()`. Apitos desligados por padrão; preferência local `treino-renan-som` só é ligada pelo botão `somAvisos`. Desligados, não crie/resuma AudioContext nem toque buffer silencioso: isso interrompe música no iOS. `fecharAudio()` libera o contexto ao desligar, ocultar, finalizar/descartar e depois do apito. `updateDock()` só mantém um temporizador enquanto há treino e a página está visível; ao voltar, calcula o tempo decorrido por `Date.now()`.
- **Vídeo e música:** um iframe por vez, inicialmente mudo. `fecharVideos()` remove o player ao pausar após reproduzir, terminar, ocultar a página ou iniciar descanso/prancha. Mensagens do player exigem origem `https://www.youtube-nocookie.com` e source do iframe ativo. O botão Voltar à música serve quando o iOS não notifica mudança de visibilidade. O site não controla a reprodução em outro aplicativo.
- **Sequência e agenda:** `proximo()` segue A → B → C → D → A a partir do último treino concluído (ou da escolha de repetir), sem voltar ao A na segunda (pedido do dono). `planoSemana()` marca os dias de treino da semana (`SEMANA_PADRAO` ou `agendaTreino`) e distribui a sequência nos próximos dias de treino ainda sem registro: dia perdido não pula treino. `todayInfo()` monta o texto do topo; dia livre na agenda não impede treinar. `trocarDiaAgenda()` move um dia de treino para um dia livre, só naquela semana.
- **Topo da tela:** o menu (`.views`) fica numa linha, a agenda da tela de treino é a versão compacta de `agendaHTML()` e o botão Apitos é desenhado por `somHTML()` na linha de começar/acompanhar o treino (a nota só aparece com os apitos ligados).
- **Virada do dia:** `viraDia()`. O iPhone deixa o app parado em segundo plano; ao voltar noutro dia, redesenha.
- **Backup:** `salvarBackup()` (arquivo), `juntarBackup()` (valida formato `v:1` com `hist` em lista e restaura sem apagar nada), `nuvemEnviar()` / `nuvemLigar()` / `nuvemRestaurar()` (GitHub). `juntarHist()` acrescenta registros por `id` e só recupera o treino em andamento quando não há outro local nem registro concluído com o mesmo início ou id. Preserva séries, ficha e aquecimento; não reabre automaticamente treinos já finalizados.
- `connect()` / `window.claude`: sincronização que só funciona dentro do Claude. Fora dele, não faz nada. Mantenha.

## Limites do iPhone (não tente contornar)

- Sites não vibram; quando a opção Apitos está ligada, o fim do descanso só apita com o app aberto e conforme o volume/silencioso do celular.
- Site não salva arquivo sozinho: backup em arquivo sempre precisa de um toque (por isso existe o backup no GitHub).
- O app da Tela de Início e o Safari guardam dados separados.
- O ícone só muda quando o app é adicionado de novo à Tela de Início, e apagar o app de lá apaga os dados dele: backup antes, restaurar depois (passo a passo no `README.md`).

## Como testar

Rode `node testes/rodar.js` após preparar o Playwright conforme `testes/README.md`. O comando inicia e encerra o servidor e executa os 20 roteiros sequencialmente, também no PowerShell. Os testes devem falhar com saída diferente de zero quando uma asserção falhar. Chromium com tela de iPhone não substitui validação no Safari e na PWA instalada.

Alternativa manual para Bash:

```bash
mkdir -p /tmp/site && ln -s "$PWD" /tmp/site/treino-app
cd /tmp/site && python3 -m http.server 8000
# abra http://localhost:8000/treino-app/ num navegador com tela de celular (390 x 844)
```

Confira no mínimo: começar um treino, marcar série (descanso aparece embaixo), finalizar (dois toques), calendário, salvar e restaurar backup, e abrir sem internet depois da primeira visita.
Antes de publicar, rode a checagem de sintaxe dos scripts:

```bash
node -e "const h=require('fs').readFileSync('index.html','utf8');[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach(m=>new Function(m[1]));console.log('ok')"
```

## Como publicar

Mudança em branch → pull request → merge na `main`. O GitHub Pages atualiza em cerca de 1 minuto.
No iPhone, fechar o app e abrir de novo com internet.
