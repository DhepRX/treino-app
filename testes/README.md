# Roteiros de teste

Abrem o app num Chromium com tela de iPhone 13 e fazem o que você faria na academia.
Os roteiros verificam comportamentos críticos com `node:assert/strict`; divergências e erros de JavaScript fazem o processo falhar. Logs adicionais ainda servem para inspeção e não equivalem a cobertura completa.

Chromium com tela de iPhone não executa Safari/iOS. Confira também teclado, áudio, instalação e retorno do segundo plano em um iPhone real.

## Preparar (uma vez)

Precisa de Node 22 ou mais novo e npm. Playwright é dependência exclusiva dos testes, não do app.

```bash
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium
```

## Rodar

Na pasta do app (a que tem o `index.html`):

```bash
node testes/rodar.js
```

O mesmo comando funciona no PowerShell, Bash e terminal do macOS. Ele inicia o servidor em `http://127.0.0.1:8766/treino-app/`, executa os 20 roteiros em sequência e encerra o servidor. Se a porta estiver ocupada, avisa em vez de usar outro servidor. Não rode testes de rede em paralelo.

Para um roteiro isolado: abra um terminal com `node testes/servidor.js`; em outro, rode por exemplo `node testes/teste-nuvem.js`. Encerre o servidor com Ctrl+C.

Os prints ficam em `testes/prints/`, criada pelos próprios roteiros e ignorada pelo Git. Essa pasta pode ser apagada depois dos testes.

## O que cada um testa

| Roteiro | O que testa |
| --- | --- |
| `teste-aquecimento.js` | Duas linhas iniciais na lista de séries, adicionar/remover, editar peso/repetições, descanso, persistência, exclusão do volume de trabalho, backup e reabertura |
| `teste-treino-bordas.js` | Séries realizadas fora do plano curto, ajuste e cancelamento de descanso e edição de cargas de aquecimento de backups anteriores |
| `teste-historico.js` | Séries dos 200 treinos mais recentes preservadas (só os mais antigos viram resumo) e sincronização legada do Claude sem compactar nem apagar histórico |
| `teste-rotina.js` | Importação local, compras limitadas à semana exibida, virada do dia, medições acima do limite preservadas, backup e escape de texto |
| `teste-audio.js` | Contagem silenciosa por padrão, opção de apito e liberação do áudio; ciclo de vida do vídeo com player simulado e validação de origem/remetente. Não reproduz o controle de fone do iOS. |
| `teste-feedback.js` | Respostas opcionais por exercício, persistência/reabertura, plano e modo da sessão, validação dos novos campos e compatibilidade do backup |
| `teste-progresso.js` | Frequência registrada, comparação entre sessões, dados insuficientes, bloqueios por desconforto/esforço/execução e critérios de progressão sem aumentar carga automaticamente |
| `teste-agenda.js` | Sequência contínua, semana padrão, troca de dias, dia perdido, registro de conclusão, backup da agenda, virada da semana e compatibilidade com a ficha 2 |
| `teste-ficha2.js` | Transição entre fichas, adaptação, séries prescritas, comparação de cargas, versão curta, backup e treinos das fichas antigas |
| `teste-correcoes.js` | Correções da revisão de 28/09/2026: aquecimento no primeiro toque, séries do mesmo exercício em dois treinos, editar e trocar de aba, versão curta (progresso e número do card), "Minimizar todos" que não passa para o próximo treino, treino marcado à mão num dia da ficha 1, aviso de falha ao salvar, vídeo em todos os exercícios, ícones no tamanho certo, remada com halteres no lugar da remada na máquina (com o histórico antigo preservado), um treino por dia (aba concluída, outras travadas, reabrir, descartar sem perder, calendário sem segundo registro, desfazer marcação), tema claro |
| `teste-serie.js` | Série marcada vira linha, editar, desmarcar, descanso que some, prancha pelo cronômetro |
| `teste-peso.js` | Peso digitado na série 1 vai para as outras; série trocada na mão não muda |
| `teste-mini.js` | Cardio marcado fica minimizado e persiste ao recarregar; card de exercício minimiza na última série; abrir, minimizar, corrigir um número, trocar de aba, finalizar |
| `teste-todos.js` | Minimizar todos, abrir um, próximo abre sozinho, repetições que seguem a série 1 |
| `teste-revisao.js` | Treino esquecido aberto, relógio com horas, finalizar sem séries, resumo sem "0 kg" |
| `teste-nuvem.js` | Backup automático no GitHub com a API **simulada**, incluindo configuração pela interface num celular novo, sem sobrescrever o backup, app fechado no meio do envio e chave nova depois de uma vencida (não usa token real) |
| `teste-nuvem-conflito.js` | Dois aparelhos, backup divergente, troca de chave/repositório, conflito entre leitura e gravação, cópia de recuperação obrigatória antes de substituir |
| `teste-armazenamento.js` | Falha ao gravar, aviso persistente, exportação dos dados em memória e recuperação do salvamento |
| `teste-geral.js` | Cache offline, página que não é do app fora do cache, site que mudou de endereço, lembrete de backup, fluxo do treino, virada do dia, tema claro com o iPhone no modo escuro |
| `teste-sinal-fraco.js` | Servidor demora 15 s: o app abre pela cópia guardada em ~3 s; com sinal bom, na hora |

## Bom saber

- Os roteiros usam a ficha 2. Quase todos começam com um ciclo A–D já feito, para valerem as séries da tabela (fora da semana de adaptação).
- Vale um treino por dia. `ajuda.js` tem `paraOntem()` (passa o treino salvo hoje para ontem, para o roteiro fazer outro) e `registrarNoDia()` (registra à mão num dia sem treino).
- `rodar.js` tenta de novo quando o servidor fecha uma conexão parada ("other side closed"), um vai e vem normal do `fetch` do Node.

- Erros de JavaScript reprovam a suíte. O teste geral identifica separadamente falhas de rede da fonte do Google; outros erros de console reprovam.
- `teste-geral.js` e `teste-sinal-fraco.js` ligam e desligam a lentidão do servidor em `/__lento` e `/__normal`; `/__mudou` faz a página redirecionar.
- Os roteiros rodam no fuso America/Sao_Paulo. Mensagens como "Treino de hoje feito" dependem da data em que rodam.
