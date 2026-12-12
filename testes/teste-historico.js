const assert = require('node:assert/strict');
// Histórico detalhado preservado: até 200 treinos com as séries, e a sincronização legada nunca apaga dados.
const { chromium, devices } = require('playwright');
const { registrarNoDia } = require('./ajuda');
const URL_APP = 'http://127.0.0.1:8766/treino-app/';
const EX = { A:['a1','b1','e5','a2','a5','a7','b5'], B:['c1','c4','c5','c2','c6','e4'], C:['d1','d2','e5','e6','e7','d3','d4','e2'], D:['c4','c1','c2','c5','e3','c6','d6'] };
// n treinos completos, um por dia desde 01/01/2026, com séries e relatos.
function historico(n){
  return Array.from({ length:n }, (_, i) => {
    const wid = 'ABCD'[i % 4], start = new Date(2026, 0, 1 + i, 7).getTime();
    return { id:'h' + i, wid, ficha:3, start, end:start + 3600000, modo:'completo',
      sets:Object.fromEntries(EX[wid].map(id => [id, [1, 2, 3].map(() => ({ kg:20, reps:10, done:true }))])),
      feedback:Object.fromEntries(EX[wid].map(id => [id, { rir:2, tecnica:'boa', dor:'nao' }])) };
  });
}
const detalhados = s => s.hist.filter(h => Object.keys(h.sets || {}).length).length;

(async () => {
  const b = await chromium.launch();
  const erros = [];
  const abrir = async (hist, claude = false) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers:'block', timezoneId:'America/Sao_Paulo' });
    if (claude) await ctx.addInitScript(() => {
      // Simula o app aberto dentro do Claude, com a sincronização legada.
      window.__enviosClaude = 0;
      window.claude = { use:async tipo => tipo === 'db' ? { doc:() => ({ get:async () => ({ exists:false }), set:async () => { window.__enviosClaude++; }, onSnapshot:() => {} }) } : null };
    });
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push(e.message));
    await p.clock.setFixedTime(new Date(2026, 11, 14, 8));
    await p.goto(URL_APP);
    await p.evaluate(h => localStorage.setItem('treino-renan-v1', JSON.stringify({ v:1, cur:null, hist:h, upd:Date.now() })), hist);
    await p.reload();
    return p;
  };
  const salvo = p => p.evaluate(() => JSON.parse(localStorage.getItem('treino-renan-v1')));
  try {
    // 1. Com 150 treinos detalhados, registrar outro não apaga as séries de nenhum.
    let p = await abrir(historico(150));
    await registrarNoDia(p, '2026-12-01', 'X');
    let s = await salvo(p);
    assert.equal(s.hist.length, 151);
    assert.equal(detalhados(s), 150, 'Os 150 treinos continuam com as séries');
    assert.equal(s.hist[0].sets.a1[0].reps, 10);
    console.log('1. 150 treinos: todos continuam com as séries depois de um registro novo.');

    // 2. Acima de 200, só os mais antigos viram resumo (total de séries), na ordem.
    p = await abrir(historico(205));
    await registrarNoDia(p, '2026-12-01', 'X');
    s = await salvo(p);
    assert.equal(detalhados(s), 200);
    assert.deepEqual(s.hist.slice(0, 5).map(h => [Object.keys(h.sets).length, h.n]), [[0,21],[0,18],[0,24],[0,21],[0,21]]);
    assert.equal(Object.keys(s.hist[5].sets).length, 6);
    console.log('2. 205 treinos: os 5 mais antigos ficam com o total de séries; os 200 recentes, com as séries.');

    // 3. Dentro do Claude, um histórico grande demais para a sincronização legada não é compactado nem apagado.
    p = await abrir(historico(300), true);
    const tamanho = await p.evaluate(() => localStorage.getItem('treino-renan-v1').length);
    assert.ok(tamanho > 240000, 'O cenário precisa passar do limite da sincronização legada');
    await p.waitForTimeout(1500);
    s = await salvo(p);
    assert.equal(s.hist.length, 300);
    assert.equal(detalhados(s), 300, 'Nenhum treino perdeu as séries');
    assert.equal(await p.evaluate(() => window.__enviosClaude), 0, 'Não envia uma cópia cortada');
    console.log('3. sincronização legada: estado de', tamanho, 'caracteres preservado; nada enviado cortado.');

    assert.deepEqual(erros, [], 'Não deve haver erros de JavaScript inesperados');
    console.log('erros: nenhum');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
