// node --test ferramentas/testes.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../app/regras.js';
import { deflateRawSync } from 'node:zlib';
import * as B from '../app/dados-treino.js';
import * as D from '../app/dados-dieta.js';
import * as N from '../app/plano.js';
import * as A from '../app/ajustes.js';
import * as H from '../app/saude.js';
import * as F from '../app/perfil.js';
const { EX, TREINOS, SEMANAS, CARDAPIO, METAS } = N;

const P = '2027-02-28', semana = (s, p = P, l = N.PADRAO.dias) => [0,1,2,3,4,5,6].map(k => R.agenda(R.somaDias(s, k), p, l));

test('semanas contam até a prova', () => {
  for (const [d, w] of [['2026-12-15',0],['2026-12-21',1],['2027-02-21',9],['2027-02-22',10],[P,10],['2027-03-01',11]]) assert.equal(R.semanaDoPlano(d, P).w, w, d);
  assert.equal(R.semanaDoPlano('2027-02-28', '2027-02-27').w, 11);
});
test('3 treinos de força e 3 corridas em dias alternados, em toda semana', () => {
  for (let i = 0; i < 9; i++) {
    const a = semana(R.somaDias('2026-12-21', i*7));
    assert.deepEqual(a.map(x => x.treino), ['A',null,'B',null,'C',null,null]);
    assert.deepEqual(a.map(x => x.corrida?.tipo), [undefined,'q',undefined,'l',undefined,'g',undefined]);
  }
  const w = semana('2027-02-22');
  assert.deepEqual(w.map(x => x.treino), ['A',null,'B',null,null,null,null]);
  assert.equal(w[5].corrida, null); assert.equal(w[6].corrida.tipo, 'prova');
});
test('prova no sábado e longão no domingo', () => {
  assert.equal(R.agenda('2027-02-27','2027-02-27').corrida.tipo, 'prova');
  assert.equal(R.agenda('2026-12-27', P, { ...N.PADRAO.dias, g:0 }).corrida.tipo, 'g'); assert.equal(R.agenda('2026-12-26', P, { ...N.PADRAO.dias, g:0 }).corrida, null);
});
test('volume de corrida nunca passa de 15% acima do maior volume anterior', () => {
  let m = 0; for (const s of SEMANAS) { const t = s.q.km+s.l.km+s.g.km; if (m) assert.ok(t <= m*1.15, `${m} -> ${t}`); m = Math.max(m, t); }
});
test('exercícios e trocas existem', () => {
  for (const t of Object.values(TREINOS)) for (const x of t.tri) { assert.equal(x.ex.length, 3); x.ex.forEach(e => assert.ok(EX[e], e)); }
  for (const t of Object.values(TREINOS)) for (const e of t.tri.flatMap(x => x.ex)) assert.ok(N.opcoesTroca(EX, e, N.arrumar({})).length >= 3, e);
  for (const [k, e] of Object.entries(EX)) { assert.ok(N.MUSCULOS[e.m], k); e.s.forEach(m => assert.ok(N.MUSCULOS[m], k)); e.x.forEach(x => assert.ok(N.PARTE_CORPO[x], k)); }
});
test('tempo estimado cabe em 50 minutos', () => {
  for (const [k, t] of Object.entries(TREINOS)) {
    const min = (5*60 + t.tri.reduce((a, x) => a + 3*(3*40 + 2*20 + x.desc), 0))/60;
    assert.ok(min <= 50, `${k} ${min}`); assert.ok(Math.abs(min - t.min) <= 3, `${k} estimado ${min}, escrito ${t.min}`);
  }
});
test('posição na sessão', () => {
  const T = TREINOS.A.tri;
  assert.deepEqual(R.posicao(0,T,3), { fim:false, total:27, t:0, v:0, l:0, de:3 }); assert.deepEqual(R.posicao(4,T,3), { fim:false, total:27, t:0, v:1, l:1, de:3 });
  assert.deepEqual(R.posicao(9,T,3), { fim:false, total:27, t:1, v:0, l:0, de:3 }); assert.ok(R.posicao(27,T,3).fim);
  const U = [{ ...T[0], dv:1 }, T[1], { ...T[2], dv:-1 }]; assert.deepEqual(R.posicao(12,U,3), { fim:false, total:27, t:1, v:0, l:0, de:3 }); assert.equal(R.posicao(21,U,3).de, 2);
});
test('progressão de carga', () => {
  const t = r => [{ d:'2026-12-21', log:r.map(x => ({ ex:'supinc', kg:20, reps:x })) }];
  const a = R.sugestao(t([12,12,12]), 'supinc'); assert.deepEqual([a.kg, a.sobe, a.reps], [22, true, 8]);
  assert.equal(R.sugestao(t([12,11,10]), 'supinc').kg, 20); assert.equal(R.sugestao([], 'supinc').kg, null);
});
test('perfil da dieta por dia', () => {
  const f = d => R.perfilDieta('ideal', R.agenda(d, P));
  assert.deepEqual(['2026-12-21','2026-12-26','2026-12-27'].map(f), ['treino','longo','descanso']);
  assert.equal(R.perfilDieta('apertada', R.agenda('2026-12-26', P)), 'apertada');
});
test('números e tempos em português', () => {
  for (const [a, b] of [['84,5',84.5],['84.5',84.5],['1.200,5',1200.5],['',null]]) assert.equal(R.lerNum(a), b);
  assert.equal(R.ritmo(359.7), '6:00'); assert.equal(R.tempo(4080), '1h08min'); assert.equal(R.tempo(1685), '28min05s');
});
test('tendência do peso e conselho', () => {
  const ps = k => [0,4,8,12,16].map(i => ({ d:R.somaDias('2026-12-21', i), kg:85+k*i/7 }));
  assert.ok(Math.abs(R.tendencia(ps(-.4), '2027-01-06') + .4) < 1e-9); assert.equal(R.tendencia(ps(-.4).slice(0,3), '2027-01-06'), null);
  assert.deepEqual([-.4,0,-.9].map(x => R.conselho('ideal', x).tipo), ['ok','lento','rapido']);
});
test('medidas caseiras', () => {
  for (const [a, g, t] of [['ovo',150,'3 ovos'],['pao',75,'1½ pães'],['pao',25,'½ pão'],['arroz',210,'8½ colheres de sopa']]) assert.equal(R.medida(a, g), t);
  for (const p in METAS) for (const r in CARDAPIO) for (const o of CARDAPIO[r]) assert.ok(R.refeicao(r, o.id, p).itens.every(x => x.m), r+o.id+p);
});

// ---------- ajustes ----------
const HOJE = '2026-12-15', base = () => N.arrumar({}), faz = (ops, c = base()) => A.propor(c, [].concat(ops), HOJE), op = (o, p) => ({ op:o, p });
const recusa = (o, p, re) => assert.throws(() => faz(op(o, p)), e => e instanceof A.Recusa && re.test(e.message), o);
test('sem ajustes, o plano é o original', () => {
  const X = N.montar(base()); for (const t of 'ABCD') assert.deepEqual(X.TREINOS[t].tri.map(x => x.ex), B.TREINOS[t].tri.map(x => x.ex));
  assert.deepEqual(X.CARDAPIO, D.CARDAPIO); assert.deepEqual(X.METAS, D.METAS); assert.equal(X.TREINOS.A.min, B.TREINOS.A.min);
  assert.deepEqual(A.comparar(base(), base()), []); assert.deepEqual(A.avisos(base(), base(), HOJE), []);
});
test('troca de exercício muda só o que foi pedido e respeita as regras', () => {
  const r = faz(op('trocar_exercicio', { treino:'A', sai:'agacho', entra:'leg' })); assert.equal(r.mudou.length, 1); assert.equal(N.montar(r.c).TREINOS.A.tri[0].ex[0], 'leg');
  recusa('trocar_exercicio', { treino:'A', sai:'leg' }, /não está/); recusa('trocar_exercicio', { treino:'A', sai:'agacho', entra:'supinc' }, /já está/);
  assert.throws(() => faz([op('poupar', { partes:['joelho'] }), op('trocar_exercicio', { treino:'A', sai:'caixa', entra:'agacho' })]), /poupar/);
});
test('poupar, equipamento e foco valem em todos os treinos', () => {
  for (const p of Object.keys(N.PARTE_CORPO)) { const X = N.montar(faz(op('poupar', { partes:[p] })).c); for (const t of 'ABCD') for (const e of X.TREINOS[t].tri.flatMap(x => x.ex)) assert.ok(!X.EX[e].x.includes(p), p+t+e); }
  for (const [m, ok] of [['halteres',['hal','corpo']],['corpo',['corpo']]]) { const X = N.montar(faz(op('equipamento', { modo:m })).c); for (const t of 'ABCD') { const l = X.TREINOS[t].tri.flatMap(x => x.ex); assert.equal(new Set(l).size, l.length, m+t); l.forEach(e => assert.ok(ok.includes(X.EX[e].q), m+t+e)); } }
  for (const [g, [, ms]] of Object.entries(N.FOCOS)) { const c = faz(op('foco', { grupo:g })).c, s = k => { const x = N.series(N.montar(k), k); return ms.reduce((a, m) => a+x[m], 0); }; assert.ok(s(c) > s(base()), g); }
});
test('tempo por treino é respeitado', () => { for (const m of [15,20,25,30,35,40,50,60,75]) { const X = N.montar(faz(op('tempo', { minutos:m })).c); for (const t of 'ABC') { assert.ok(X.TREINOS[t].min <= m+1, `${m} ${t} ${X.TREINOS[t].min}`); assert.ok(X.TREINOS[t].tri.length >= 1); } } });
test('semana: melhor ordem para os dias escolhidos', () => {
  assert.deepEqual(A.organizar([1,3,5], [2,4,6]), { A:1, B:3, C:5, D:null, E:null, F:null, q:2, l:4, g:6 });
  for (const f of [[1,3],[2,4],[1,2,3],[1,3,5],[2,4,6],[1,2,4,5]]) for (const k of [[6],[0],[2,6],[3,0],[2,4,6],[1,3,0]]) { const c = faz(op('semana', { forca:f, corrida:k })).c, d = c.dias; assert.deepEqual('ABCD'.split('').filter(t => d[t] !== null && (t !== 'D' || c.dfixo)).map(t => d[t]).sort(), f); assert.deepEqual(['q','l','g'].map(x => d[x]).filter(x => x !== null).sort(), [...k].sort()); if (k.length > 1) assert.ok(d.g === 6 || d.g === 0); for (let i = 0; i < 80; i++) R.agenda(R.somaDias(HOJE, i), c.prova, d, c.dfixo); }
  recusa('semana', { forca:[1], corrida:[6] }, /2 a 4/); recusa('semana', { forca:[1,3], corrida:[] }, /1 a 3/);
  const m = faz(op('mover', { item:'g', dia:2 })).c.dias; assert.deepEqual([m.g, m.q], [2, 6]);
});
test('nada pesado nos dois dias antes da prova, em qualquer semana', () => {
  for (const d of [{ ...N.PADRAO.dias, A:5, B:6 }, { A:0, B:5, C:2, D:null, q:6, l:4, g:1 }]) for (const x of ['2027-02-26','2027-02-27']) { const a = R.agenda(x, P, d); assert.equal(a.treino, null); assert.notEqual(a.corrida?.tipo, 'q'); assert.notEqual(a.corrida?.tipo, 'g'); }
});
test('ritmos vêm do tempo e limites são recusados', () => {
  const f = c => N.montar(c).RITMOS.leve.f[0]; assert.ok(f(faz(op('marca', { cinco:1500, dez:3200 })).c) < f(base()));
  recusa('marca', { cinco:1680, dez:3000 }, /mais rápido/); recusa('prova', { data:'2027-13-40' }, /data/); recusa('prova', { km:42 }, /5, 10, 15/); assert.throws(() => faz([op('dieta', { plano:'apertada' }), op('calorias', { delta:-400 })]), /1\.700/); recusa('proteina', { gramas:20 }, /110/);
  for (const km of [5,10,15,21.1]) { const w = N.montar(faz(op('prova', { km })).c).SEMANAS; assert.equal(w[9].g.km, km); let m = 0; for (const x of w.slice(0,9)) { const t = N.kmSemana(x); if (m) assert.ok(t <= m*1.2, `${km}: ${m} -> ${t}`); m = Math.max(m, t); } }
});
test('o plano de corrida se ajusta a qualquer data de prova', () => {
  const em = (data, hoje = HOJE, c = base(), km) => A.propor(c, [op('prova', { data, km })], hoje).c, totais = c => N.montar(c).SEMANAS.map(N.kmSemana);
  const meu = em('2027-01-30', HOJE, N.arrumar({ prova:'2027-02-28', inicio:'2026-12-14' })); assert.equal(meu.inicio, '2026-12-14'); assert.deepEqual(totais(meu), [17.5,21,23.5,24,26.5,22,17.5]);
  assert.equal(em('2027-01-30', '2026-12-18').inicio, '2026-12-21'); // sexta: começa na segunda
  for (const km of [5,10,15,21.1]) for (let d = 0; d < 120; d++) for (const h of ['2026-12-14','2026-12-15','2026-12-18','2026-12-20']) {
    const prova = R.somaDias(h, d), c = em(prova, h, N.arrumar({ prova:'2026-12-01', inicio:'2026-11-30' }), km), X = N.aplicar(c), S = X.SEMANAS, n = S.length, w = R.semanaDoPlano(h, prova).w;
    assert.ok(n >= 1 && n <= 10 && S[n-1].g.prova && S[n-1].g.km === km, prova); assert.ok(w === 0 || w === 1, `${h} ${prova} começa na semana ${w}`); assert.equal(R.semanaDoPlano(prova, prova).w, n);
    let m = 0; for (const x of S.slice(0,-1)) { const t = N.kmSemana(x); assert.ok(!x.g.prova && x.g.km >= 3); if (m) assert.ok(t <= m*1.2 + 1e-9, `${km} km, ${n} semanas: ${m} -> ${t}`); m = Math.max(m, t); }
    let provas = 0; for (let i = 0; i <= d; i++) { const a = R.agenda(R.somaDias(h, i), prova, c.dias); if (a.corrida?.tipo === 'prova') provas++; if (d-i > 0 && d-i <= 2 && n > 1) assert.ok(!['g','q'].includes(a.corrida?.tipo) || d-i > 2 || R.segunda(R.somaDias(h, i)) !== R.segunda(prova), `${prova} véspera`); } assert.equal(provas, 1);
  }
  // No meio do plano, adiar ou adiantar a prova continua de onde a pessoa está, sem voltar para a adaptação.
  const meio = N.arrumar({ prova:'2027-01-30', inicio:'2026-12-14' }), mais = em('2027-02-13', '2027-01-06', meio); assert.equal(mais.inicio, '2026-12-14'); N.aplicar(mais); assert.equal(SEM(R.semanaDoPlano('2027-01-06', mais.prova)), '4/9');
  const longe = em('2027-08-01', '2027-01-06', meio); N.aplicar(longe); assert.equal(R.semanaDoPlano('2027-01-06', longe.prova).w, 0);
  // Depois da prova, marcar outra começa um plano novo.
  assert.equal(em('2027-03-20', '2027-02-02', meio).inicio, '2027-02-01');
  N.aplicar(N.PADRAO);
});
const SEM = s => /(\d+) de (\d+)/.exec(s.rotulo).slice(1).join('/');
test('comida: o que não come some, e as porções continuam na meta', () => {
  const ver = c => { const X = N.montar(c); for (const pf of ['apertada','mediana','treino','descanso','longo']) { let k = 0, p = 0; for (const r of X.REFS) { const o = X.CARDAPIO[r][0], q = o.q[pf]; o.i.forEach((a, i) => { assert.ok(!c.fora.includes(a), a); assert.ok(q[i] > 0); k += X.ALIMENTOS[a].v[0]*q[i]/100; p += X.ALIMENTOS[a].v[1]*q[i]/100; }); } const m = X.METAS[pf]; assert.ok(Math.abs(k/m.kcal-1) < .09, `${pf} ${k} ${m.kcal}`); assert.ok(p > m.p*.88, `${pf} prot ${p} ${m.p}`); } };
  for (const f of [['atum'],['iogurte','minas','whey'],['pao','paoint','macarrao','aveia'],['ovo'],['frango','patinho','moida']]) ver(faz(op('nao_como', { alimentos:f })).c);
  ver(faz(op('refeicoes', { quantas:3 })).c); ver(faz(op('calorias', { delta:200 })).c); ver(faz(op('calorias', { delta:-200 })).c); ver(faz(op('proteina', { gramas:150 })).c);
  recusa('nao_como', { alimentos:['ovo','frango','patinho','moida','tilapia','atum','iogurte','whey','minas'] }, /Sem esses alimentos/);
  recusa('novo_alimento', { nome:'Teste', grupo:'carne', kcal:100, proteina:50, gordura:30, carboidrato:10 }, /não fecham/);
});
test('alimentos opcionais: só entram por escolha, e as trocas fecham a meta', () => {
  const X = N.montar(base()), opc = Object.keys(X.ALIMENTOS).filter(k => X.ALIMENTOS[k].opc); assert.ok(opc.length >= 20);
  for (const k of Object.keys(X.ALIMENTOS)) { const [kcal, p, g, c] = X.ALIMENTOS[k].v; assert.ok(Math.abs(4*p+9*g+4*c-kcal) < Math.max(20, kcal*.2), k); assert.ok(X.GRUPOA[k], k); }
  const semCarne = faz(op('nao_como', { alimentos:['atum','tilapia'] })).c; for (const l of Object.values(N.montar(semCarne).CARDAPIO)) for (const o of l) for (const a of o.i) assert.ok(!opc.includes(a), `${o.id} ${a}`);
  for (const k of opc) { const g = X.GRUPOA[k]; let boas = 0; for (const r of X.REFS) for (const o of X.CARDAPIO[r]) { const sai = o.i.find(a => X.GRUPOA[a] === g); if (!sai) continue; try { const n = N.montar(faz(op('trocar_alimento', { prato:o.id, sai, entra:k })).c).CARDAPIO[r].find(z => z.id === o.id); if (n && !n.fraca) { boas++; assert.ok(n.q.treino[n.i.indexOf(k)] > 0, `${o.id} ${k}`); } } catch (e) { if (!(e instanceof A.Recusa)) throw e; } } assert.ok(boas, `${k} não serve em nenhum prato`); }
  for (const k of Object.keys(X.ALIMENTOS)) if (X.GRUPOA[k] === 'carne' && k !== 'ovo') assert.ok(A.COMIDA.carne.includes(k), `quem não come carne veria ${k}`);
  const fora = t => A.entender(t, base())[0]?.p.alimentos.slice().sort();
  for (const [t, l] of [['não como porco',['lombo']],['sou alérgico, não posso comer camarão',['camarao']],['não como peixe',['atum','merluza','salmao','sardinha','tilapia']],['não gosto de manga',['manga']],['não gosto de abacaxi',['abacaxi']],['não gosto de contra-filé',['contrafile']],['não gosto de banana',['banana','nanica']],['não gosto de frango',['frango','sobrecoxa']],['não gosto de filé mignon',['mignon']]]) assert.deepEqual(fora(t), l, t);
});
test('cadastros entram limpos e funcionam', () => {
  const c = faz([op('novo_exercicio', { nome:'<img src=x onerror=1>Agachamento sissy', musculo:'quad', equipamento:'corpo', unidade:'corpo', de:8, ate:12, treino:'A', sai:'agacho' }), op('novo_alimento', { nome:'Skyr <b>', grupo:'leite', kcal:63, proteina:11, gordura:.2, carboidrato:4 }), op('novo_prato', { refeicao:'lanche', nome:'Skyr com banana', alimentos:['m1','banana','aveia'] })]).c, X = N.montar(c);
  assert.equal(X.TREINOS.A.tri[0].ex[0], 'm1'); assert.ok(!/[<>]/.test(X.EX.m1.n + X.ALIMENTOS.m1.n)); assert.ok(X.CARDAPIO.lanche.some(o => o.n === 'Skyr com banana'));
  assert.deepEqual(N.arrumar(JSON.parse(JSON.stringify(c))), c);
});
test('ajustes estragados viram ajustes válidos', () => {
  for (const x of [{}, { dias:{ A:99, g:null }, horas:'x', ex:{ m1:{ n:'<b>', m:'peito' }, __proto__x:1 }, slots:{ 'A-0-0':'nada' }, kcal:1e9, refs:7, fora:['zzz'], pratos:{ m1:{ ref:'x' } } }, { marca:{ 5:-1 }, tempo:'abc', itens:{ a1:null }, alim:{ m1:{ n:'a', g:'nao' } } }]) assert.ok(N.montar(N.arrumar(x)).TREINOS.A);
});
test('desfazer e voltar ao original', () => { const c = faz([op('foco', { grupo:'peito' }), op('tempo', { minutos:30 }), op('refeicoes', { quantas:3 }), op('volume_corrida', { porcento:80 })]).c; assert.deepEqual(A.comparar(base(), faz(op('original', { parte:'tudo' }), c).c), []); });
test('pedidos em texto livre', () => {
  const e = (t, c) => A.entender(t, c || base());
  for (const [t, o, p] of [['troca agachamento livre por leg press','trocar_exercicio',{ treino:'A', sai:'agacho', entra:'leg' }],['estou com dor no joelho','poupar',{ partes:['joelho'] }],['só tenho 30 minutos','tempo',{ minutos:30 }],['passar o longão para domingo','mover',{ item:'g', dia:0 }],['quero treinar segunda, quarta e sexta','semana',{ forca:[1,3,5] }],['corri 5 km em 26:30','marca',{ cinco:1590, dez:4080 }],['não gosto de atum','nao_como',{ alimentos:['atum'] }],['quero foco no peito','foco',{ grupo:'peito' }],['só tenho halteres','equipamento',{ modo:'halteres' }],['3 refeições por dia','refeicoes',{ quantas:3 }]]) { const r = e(t); assert.equal(r[0]?.op, o, t); assert.deepEqual(r[0].p, p, t); faz(r); }
  assert.deepEqual(e('o joelho melhorou', N.arrumar({ poupar:['joelho','ombro'] }))[0].p, { partes:['ombro'] }); assert.deepEqual(e('bom dia'), []);
});
test('calibrar calorias pela balança', () => { assert.equal(A.calibrar(base(), -.45), null); assert.ok(A.calibrar(base(), 0) < 0); assert.ok(A.calibrar(base(), -1.1) > 0); assert.equal(A.calibrar(base(), null), null); });

// ---------- perfil: todas as pessoas daqui são inventadas ----------
const gente = [['f',50,155,30],['f',62,165,28],['f',75,168,42],['f',105,162,50],['f',45,150,65],['f',40,142,78],['m',60,165,70],['m',70,172,45],['m',95,183,35],['m',110,190,25],['m',140,185,40],['m',200,210,18],['f',58,178,22],['m',52,170,19]];
const pf = ([sexo, kg, cm, idade], x = {}) => ({ sexo, kg, cm, idade, ...x }), comPf = (g, x = {}, c = base()) => faz(op('perfil', pf(g, x)), c), TIPOS = ['descanso','treino','longo','apertada','mediana'];
// Confere todas as combinações de refeições do dia, não só a primeira.
function conferir(c, nome, folga = .01) {
  const X = N.montar(c); let fora = 0, n = 0;
  for (const t of TIPOS) {
    const m = X.METAS[t], L = X.REFS.map(r => X.CARDAPIO[r].map(o => o.i.reduce((s, a, k) => [s[0] + X.ALIMENTOS[a].v[0]*o.q[t][k]/100, s[1] + X.ALIMENTOS[a].v[1]*o.q[t][k]/100], [0,0])));
    assert.ok(Math.abs(4*m.p + 9*m.g + 4*m.c - m.kcal) < 12, `${nome} ${t} macros`); assert.ok(m.c >= 60 && m.g >= 25, `${nome} ${t}`);
    for (const somas of L.reduce((p, l) => p.flatMap(a => l.map(b => [a[0]+b[0], a[1]+b[1]])), [[0,0]])) { n++; const k = somas[0]/m.kcal-1, p = somas[1]/m.p-1; assert.ok(Math.abs(k) < .12 && p > -.15 && p < .25, `${nome} ${t} ${k} ${p}`); if (Math.abs(k) > .05 || p < -.08 || p > .12) fora++; }
  }
  assert.ok(fora/n <= folga, `${nome}: ${(fora/n*100).toFixed(1)}% das combinações fora da meta`);
}
test('perfil: gasto em repouso confere com a fórmula publicada', () => {
  assert.equal(F.repouso(pf(['m',70,170,30])), 1617.5); assert.equal(F.repouso(pf(['f',60,160,40])), 1239);
  const X = N.montar(comPf(['m',70,170,30]).c).METAS; assert.deepEqual([X.descanso.kcal, X.treino.kcal, X.longo.kcal, X.treino.p], [1870, 2110, 2270, 140]);
});
test('perfil: os pratos fecham a meta em corpos bem diferentes', () => { for (const g of gente) { const c = comPf(g).c, nome = g.join(' '); conferir(c, nome, .025); conferir(N.arrumar({ ...c, refs:3 }), nome+' 3 refeições', .025); } });
test('perfil: metas seguras, na ordem certa e nunca abaixo do mínimo', () => {
  for (const g of gente) for (const kcal of [0,-400]) {
    const p = pf(g), c = N.arrumar({ perfil:p, kcal }), M = N.montar(c).METAS, min = F.piso(p), nome = `${g} ${kcal}`; for (const t of TIPOS) { assert.ok(M[t].kcal >= min && M[t].kcal >= F.repouso(p), `${nome} ${t}`); assert.ok(M[t].p <= 220 && (kcal || M[t].p*4 <= M[t].kcal*.37), nome); }
    assert.ok(M.descanso.kcal <= M.treino.kcal && M.treino.kcal <= M.longo.kcal && M.apertada.kcal <= M.mediana.kcal, nome); assert.equal(M.descanso.p, M.longo.p);
  }
  for (const g of gente) { const P = N.planosDe(comPf(g).c); for (const k in P) { assert.ok(P[k].perda[0] < P[k].perda[1] && P[k].perda[1] <= 1.2, `${g} ${k}`); assert.equal(!!P[k].mantem, /manter/.test(P[k].def)); } }
});
test('perfil: peso baixo não tem corte nem dieta Apertada', () => {
  const r = comPf(['f',48,165,25], {}, N.arrumar({ plano:'apertada' })); assert.equal(r.c.plano, 'ideal'); assert.ok(N.planosDe(r.c).ideal.mantem); assert.ok(r.avisos.some(a => /baixo para a altura/.test(a)));
  assert.throws(() => faz(op('dieta', { plano:'apertada' }), r.c), /não serve/); assert.throws(() => faz(op('calorias', { delta:-100 }), r.c), /não corto/); assert.equal(A.calibrar(r.c, .5), null); assert.ok(A.calibrar(r.c, -.5) > 0); N.aplicar(r.c); assert.match(R.conselho('ideal', -.4).txt, /manter/); assert.equal(R.conselho('ideal', 0).tipo, 'ok'); N.aplicar(N.PADRAO);
});
test('perfil: menores e gestantes ficam sem conta, sem suplementos e sem ajuste de calorias', () => {
  for (const [g, x] of [[['m',60,170,16]],[['f',38,150,12]],[['f',65,165,30],{ gestante:true }]]) {
    const r = comPf(g, x); assert.ok(N.semConta(r.c.perfil)); assert.deepEqual(N.montar(r.c).SUPLEMENTOS, []); assert.equal(r.mudou.find(m => m.onde === 'Proteína por dia').para, 'sem conta'); assert.ok(!r.mudou.some(m => / g(,|$)/.test(m.para))); assert.ok(r.avisos.includes(A.SEM_CONTA)); assert.equal(A.calibrar(r.c, 0), null);
    for (const o of [op('calorias', { delta:-100 }), op('proteina', { gramas:150 }), op('dieta', { plano:'mediana' })]) assert.throws(() => faz(o, r.c), A.Recusa);
    conferirVolta(r.c);
  }
  assert.equal(comPf(['m',80,180,30], { gestante:true }).c.perfil.gestante, false);
});
const conferirVolta = c => assert.deepEqual(N.arrumar(JSON.parse(JSON.stringify(c))), c);
test('perfil: números fora do comum são recusados, e a altura em metros é entendida', () => {
  recusa('perfil', { kg:70 }, /altura/); recusa('perfil', { kg:NaN, cm:170, idade:30, sexo:'f' }, /peso/); recusa('perfil', { kg:70, cm:170, idade:30 }, /sexo/);
  for (const [g, re] of [[['f',35,160,30],/40 a 200/],[['m',230,180,30],/40 a 200/],[['m',70,130,30],/1,4 a 2,1/],[['m',70,170,85],/18 a 80/],[['m',700,170,30],/quilos/],[['m',70,17,30],/centímetros/]]) recusa('perfil', pf(g), re);
  assert.equal(comPf(['f',60,1.65,30]).c.perfil.cm, 165);
  for (const x of ['x', 1, [], { kg:'a' }, { kg:70, cm:170, idade:30, sexo:'z' }, { kg:30, cm:170, idade:30, sexo:'f' }, { kg:1e9, cm:170, idade:30, sexo:'f' }]) assert.equal(N.arrumar({ perfil:x }).perfil, null);
});
test('perfil: passa pela prévia, zera o ajuste antigo só na primeira vez e respeita o mínimo', () => {
  const velho = N.arrumar({ kcal:150, prot:190 }), r = faz(op('perfil', pf(['m',80,180,40])), velho); assert.deepEqual([velho.perfil, velho.kcal], [null, 150]); assert.deepEqual([r.c.kcal, r.c.prot], [0, null]); assert.ok(r.avisos.some(a => /volta ao padrão/.test(a)));
  for (const t of ['Seus dados','Descanso, treino e longão','Proteína por dia']) assert.ok(r.mudou.some(m => m.onde === t), t); assert.ok(r.mudou.some(m => /^Exemplo de porção/.test(m.onde)));
  const meu = faz([op('calorias', { delta:100 }), op('proteina', { gramas:150 })], r.c).c, n = A.propor(meu, [op('perfil', { kg:76 })], '2027-01-20'); assert.deepEqual([n.c.kcal, n.c.prot, n.c.perfil.kg, n.c.perfil.cm, n.c.perfil.d], [100, 150, 76, 180, '2027-01-20']); assert.ok(n.avisos.some(a => /continua valendo/.test(a)));
  const igual = A.propor(meu, [op('perfil', { kg:80 })], '2027-01-20'); assert.deepEqual(igual.mudou, []); assert.equal(igual.c.perfil.d, HOJE);
  const leve = comPf(['f',52,158,35]).c; assert.throws(() => faz(op('calorias', { delta:-400 }), leve), /mínimo para o seu perfil/);
  assert.deepEqual(A.comparar(base(), faz(op('perfil', { apagar:true }), meu).c), []);
  const o = faz(op('original', { parte:'tudo' }), meu).c; assert.deepEqual([o.perfil.kg, o.kcal, o.prot], [80, 0, null]); conferirVolta(meu);
});
test('perfil: sem preencher, nada muda para quem já usa nem em cópias antigas', () => {
  const antiga = { prova:'2027-01-30', inicio:'2026-12-14', kcal:-100, prot:180, plano:'mediana', fora:['atum'] }, c = N.arrumar(antiga), X = N.montar(c); assert.equal(c.perfil, null); assert.deepEqual([X.METAS.mediana.kcal, X.METAS.mediana.p], [D.METAS.mediana.kcal-100, 180]); assert.deepEqual(N.planosDe(c), B.PLANOS);
});
test('perfil: alimentos retirados e trocados também seguem o tamanho da pessoa', () => { for (const g of [['f',50,155,30],['m',110,190,25]]) for (const f of [['atum','tilapia'],['iogurte','minas','whey'],['pao','paoint','macarrao','aveia']]) conferir(faz(op('nao_como', { alimentos:f }), comPf(g).c).c, `${g} sem ${f}`, .12); });
test('balança: só conta pesagens da dieta atual e avisa quando o peso do perfil ficou velho', () => {
  const l = [0,4,8,12,16].map(i => ({ d:R.somaDias('2026-12-01', i), kg:80-i*.1 })), p = { kg:80, d:'2026-12-09' }; assert.equal(R.desdePerfil(l, null).length, 5); assert.equal(R.desdePerfil(l, p).length, 3); assert.equal(R.tendencia(R.desdePerfil(l, p), '2026-12-18'), null);
  assert.equal(R.pesoMudou(l, p, '2026-12-18'), null); assert.equal(R.pesoMudou(l, { kg:84, d:'2026-12-09' }, '2026-12-18'), 78.6); assert.equal(R.pesoMudou(l, { kg:84, d:'2026-12-17' }, '2026-12-18'), null); assert.equal(R.pesoMudou(l, null, '2026-12-18'), null);
});

// ---------- iPhone ----------
const t0 = new Date(2026,11,15,19,0,0).getTime(), iso = t => { const d = new Date(t), z = n => String(n).padStart(2,'0'), o = -d.getTimezoneOffset(), s = o < 0 ? '-' : '+', a = Math.abs(o); return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}${s}${z(Math.floor(a/60))}:${z(a%60)}`; };
const correr = (f, { ini = t0, n = 180, v = 2.8, passo = 10, fmt = iso, dec = ',', u = ' km', div = 1000 } = {}) => Array.from({ length:n }, (_, i) => `D|${fmt(ini+i*passo*1e3)}|${fmt(ini+(i+1)*passo*1e3)}|${(v*passo/div).toFixed(4).replace('.', dec)}${u}|${f}`);
test('datas e números do Atalhos', () => {
  const a = new Date(2026,11,15,19,5).getTime();
  for (const s of ['2026-12-15T19:05:00','15/12/2026 19:05','15 de dez. de 2026 19:05','15 de dezembro de 2026 às 19:05','Dec 15, 2026 at 7:05\u202fPM','15/12/26, 19:05:00']) assert.equal(H.lerData(s), a, s);
  for (const [s, n, u] of [['0,18 km',.18,'km'],['0.18',.18,''],['1.234,5 m',1234.5,'m'],['1,234.5 m',1234.5,'m'],['132 bpm',132,'bpm']]) assert.deepEqual(H.lerValor(s), { n, u });
});
test('acha a corrida no meio das caminhadas e não conta duas vezes', () => {
  const anda = correr('iPhone', { ini:t0-4*36e5, n:60, v:1.2 }), fc = Array.from({ length:60 }, (_, i) => `F|${iso(t0+i*3e4)}|${150+i%10}`);
  const r = H.lerTexto([...anda, ...correr('iPhone', { v:2.7 }), ...correr('Watch'), ...fc].join('\n')); assert.equal(r.ruins, 0); assert.equal(r.corridas.length, 1);
  const c = r.corridas[0]; assert.equal(c.d, '2026-12-15'); assert.ok(Math.abs(c.km-5.04) < .02, String(c.km)); assert.equal(c.seg, 1800); assert.ok(c.fc > 150 && c.fc < 158);
  assert.equal(H.lerTexto(anda.join('\n')).corridas.length, 0);
});
test('corrida com pausa, sem unidade e com data sem segundos', () => {
  const p = H.lerTexto([...correr('W', { n:60 }), ...correr('W', { ini:t0+12*6e4, n:60 })].join('\n')); assert.equal(p.corridas.length, 1); assert.equal(p.corridas[0].seg, 1200);
  for (const o of [{ u:'' }, { u:'', div:1 }, { u:' mi', div:1609.344, dec:'.' }]) { const c = H.lerTexto(correr('W', o).join('\n')).corridas[0]; assert.ok(Math.abs(c.km-5.04) < .03, JSON.stringify(o)+c?.km); }
  const c = H.lerTexto(correr('W', { fmt:t => { const d = new Date(t), z = n => String(n).padStart(2,'0'); return `${z(d.getDate())}/${z(d.getMonth()+1)}/${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`; } }).join('\n')).corridas[0]; assert.ok(Math.abs(c.km-5.04) < .1, String(c?.km)); assert.ok(Math.abs(c.seg-1800) <= 60, String(c.seg));
  assert.equal(H.lerTexto('qualquer coisa\noutra').linhas, 0);
});
const XML = `<?xml version="1.0"?><!DOCTYPE HealthData [<!ELEMENT Workout (x)>]><HealthData locale="pt_BR">${'<Record type="x" value="1"/>\n'.repeat(4000)}
<Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="28.5" durationUnit="min" sourceName="A" startDate="2026-12-10 19:00:00 -0300" endDate="2026-12-10 19:28:30 -0300"><MetadataEntry key="a" value="b"/><WorkoutStatistics type="HKQuantityTypeIdentifierDistanceWalkingRunning" sum="5.02" unit="km"/><WorkoutStatistics type="HKQuantityTypeIdentifierHeartRate" average="158.4" minimum="90" maximum="176" unit="count/min"/></Workout>
<Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="60" durationUnit="min" totalDistance="6.2" totalDistanceUnit="mi" startDate="2025-12-10 19:00:00 -0300" endDate="2025-12-10 20:00:00 -0300"/>
<Workout workoutActivityType="HKWorkoutActivityTypeTraditionalStrengthTraining" duration="44" durationUnit="min" startDate="2026-12-14 12:00:00 -0300" endDate="2026-12-14 12:44:00 -0300"></Workout>
<Workout workoutActivityType="HKWorkoutActivityTypeWalking" duration="44" durationUnit="min" startDate="2026-12-13 12:00:00 -0300" endDate="2026-12-13 12:44:00 -0300"></Workout></HealthData>`;
const zipar = l => { const p = [], d = []; let o = 0; for (const [n, t] of l) { const N8 = Buffer.from(n), raw = Buffer.from(t), z = deflateRawSync(raw), h = Buffer.alloc(30), c = Buffer.alloc(46); h.writeUInt32LE(0x04034b50); h.writeUInt16LE(8, 8); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(N8.length, 26); c.writeUInt32LE(0x02014b50); c.writeUInt16LE(8, 10); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(N8.length, 28); c.writeUInt32LE(o, 42); p.push(h, N8, z); d.push(c, N8); o += 30+N8.length+z.length; } const D8 = Buffer.concat(d), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50); e.writeUInt16LE(l.length, 8); e.writeUInt16LE(l.length, 10); e.writeUInt32LE(D8.length, 12); e.writeUInt32LE(o, 16); return new Blob([...p, D8, e]); };
test('arquivo exportado do Saúde, em zip e em xml', async () => {
  for (const f of [new Blob([XML]), zipar([['apple_health_export/export_cda.xml', '<x>'+'a'.repeat(9e5)+'</x>'], ['apple_health_export/exportar.xml', XML]])]) {
    const r = await H.lerArquivo(f); assert.deepEqual(r.corridas.map(c => [c.km, c.seg, c.fc]), [[5.02,1710,158],[9.98,3600,null]]); assert.equal(r.forca.length, 1);
  }
  await assert.rejects(H.lerArquivo(new Blob(['<html></html>'])));
});
test('importar não duplica nem troca o que você digitou sem marcar', () => {
  const S = { corridas:[{ d:'2026-12-15', km:5, seg:1790 }], treinos:[{ id:1, d:'2026-12-14', t:'A', ini:t0, fim:t0+26e5, log:[] }] };
  const l = { corridas:[{ d:'2026-12-15', ini:t0, km:5.04, seg:1800, fc:155 },{ d:'2026-12-12', ini:1, km:8, seg:3400, fc:null }], fc:[{ i:t0+1e5, v:120 },{ i:t0+2e5, v:140 }], forca:[] };
  const r = H.cruzar(l, S, () => 'A'); assert.deepEqual(r.corridas.map(c => c.marcar), [false, true]); assert.deepEqual([r.treinos.length, r.treinos[0].fc, r.treinos[0].fcmax], [1, 130, 140]);
  S.corridas = l.corridas; S.treinos[0].fc = 130; const z = H.cruzar(l, S, () => 'A'); assert.deepEqual([z.corridas.length, z.treinos.length], [0, 0]);
  assert.deepEqual(H.marcas([{ d:'2026-12-10', km:5.02, seg:1600 },{ d:'2026-12-11', km:8, seg:2000 }], HOJE), { cinco:1594 });
});

// ---------- assistente, com uma API de mentira ----------
test('assistente só propõe, valida o que o modelo manda e devolve erro para ele corrigir', async () => {
  globalThis.localStorage ??= { getItem:() => null, setItem() {}, removeItem() {} }; const { perguntar, FERRAMENTAS, Falha } = await import('../app/assistente.js');
  assert.equal(FERRAMENTAS.length, Object.keys(A.OPS).length); const uso = (id, name, input) => ({ type:'tool_use', id, name, input }), vistos = [];
  const api = l => () => ({ beta:{ messages:{ create:async p => { vistos.push(structuredClone(p)); return l.shift(); } } } }), c0 = base(), copia = structuredClone(c0);
  const r = await perguntar('troca o agachamento', c0, { hoje:HOJE }, [], api([{ stop_reason:'tool_use', content:[uso('a','trocar_exercicio',{ treino:'A', sai:'xx' }), uso('b','apagar_tudo',{}), uso('c','tempo',{ minutos:'30' })] }, { stop_reason:'tool_use', content:[uso('d','trocar_exercicio',{ treino:'A', sai:'agacho', entra:'leg' })] }, { stop_reason:'end_turn', content:[{ type:'text', text:'Troquei na proposta.' }] }]));
  assert.deepEqual(c0, copia); assert.equal(r.ops.length, 1); assert.equal(N.montar(r.c).TREINOS.A.tri[0].ex[0], 'leg'); assert.equal(r.texto, 'Troquei na proposta.');
  assert.ok(vistos[1].messages.at(-1).content.every(x => x.type === 'tool_result' && x.is_error)); assert.equal(vistos[0].model, 'claude-opus-5-5'); assert.equal(vistos[0].fallbacks, 'default'); assert.ok(!('temperature' in vistos[0]));
  // O que a pessoa guardou no perfil não sai do aparelho, nem no plano enviado nem na resposta da ferramenta.
  vistos.length = 0; const cp = comPf(['f',67.3,163,47]).c, q = await perguntar('emagreci, estou com 64 quilos', cp, { hoje:HOJE }, [], api([{ stop_reason:'tool_use', content:[uso('e','perfil',{ kg:64 })] }, { stop_reason:'end_turn', content:[{ type:'text', text:'Pronto.' }] }])); assert.equal(q.c.perfil.kg, 64); assert.equal(q.c.perfil.cm, 163); assert.ok(!/67,3|67\.3|1,63|163|47 anos/.test(JSON.stringify(vistos)), 'perfil vazou');
  await assert.rejects(perguntar('x', c0, { hoje:HOJE }, [], api([{ stop_reason:'refusal', content:[] }])), Falha);
});
test('todos os arquivos do app estão na lista do modo sem internet', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), sw = readFileSync(new URL('../app/sw.js', import.meta.url), 'utf8'); for (const f of readdirSync(new URL('../app/', import.meta.url))) if (/\.(js|css)$/.test(f) && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f); assert.ok(sw.includes("'vendor/anthropic.js'"));
});

// ---------- treino montado no questionário ----------
const Q = { objetivo:'massa', forca:[1,3,5], corrida:[2,4,6], minutos:45, estilo:'trinca', nivel:'int' }, monta = (x = {}, c = base()) => faz(op('montar_treino', { ...Q, ...x }), c);
const DIASF = { 2:[1,4], 3:[1,3,5], 4:[1,2,4,5], 5:[1,2,3,4,5], 6:[0,1,2,3,4,5] };
test('treino montado: toda combinação cabe no tempo, respeita o formato e volta igual da cópia', () => {
  for (const objetivo of Object.keys(N.OBJETIVOS)) for (const n of [2,3,4,5,6]) for (const minutos of [30,45,60,75]) for (const estilo of ['trinca','serie']) for (const nivel of ['ini','int','av']) {
    const nome = `${objetivo} ${n}d ${minutos}min ${estilo} ${nivel}`, r = monta({ objetivo, forca:DIASF[n], corrida:[6], minutos, estilo, nivel }), X = N.montar(r.c), L = Object.keys(X.TREINOS), s = N.series(X, r.c);
    assert.deepEqual(L, N.LETRAS.slice(0, n), nome); assert.deepEqual(L.map(t => r.c.dias[t]).sort(), [...DIASF[n]].sort(), nome);
    for (const t of L) { const w = X.TREINOS[t], ex = w.tri.flatMap(x => x.ex);
      assert.ok(w.tri.length >= 2 && w.min <= minutos + 1, `${nome} ${t}: ${w.min} min`); assert.equal(new Set(ex).size, ex.length, `${nome} ${t} repetido`); assert.ok(!w.extra, nome);
      assert.ok(w.tri.every(x => x.ex.length === (estilo === 'serie' ? 1 : 3)), `${nome} ${t} formato`); }
    for (const m of ['peito','costas','quad']) assert.ok(s[m] >= 3, `${nome}: ${m} ${s[m]}`); for (const m in s) assert.ok(s[m] <= 22, `${nome}: ${m} ${s[m]}`);
    conferirVolta(r.c); assert.ok(r.mudou.some(x => x.onde === 'Formato'), nome);
  }
});
test('treino montado: equipamento e dores valem, ou o app explica por que não dá', () => {
  const partes = ['joelho','ombro','lombar','punho'], sub = [...Array(16).keys()].map(i => partes.filter((_, j) => i >> j & 1));
  for (const equipamento of ['completa','halteres','corpo']) for (const poupar of sub) for (const estilo of ['trinca','serie']) {
    let r; try { r = monta({ equipamento, poupar, estilo }); } catch (e) { assert.ok(e instanceof A.Recusa && /Libere/.test(e.message), e.message); continue; }
    const X = N.montar(r.c); assert.ok(r.c.prog, `${equipamento} ${poupar}`);
    for (const w of Object.values(X.TREINOS)) for (const e of w.tri.flatMap(x => x.ex)) { assert.ok(N.CABE[equipamento].includes(X.EX[e].q), `${e} em ${equipamento}`); assert.ok(!X.EX[e].x.some(p => poupar.includes(p)), `${e} força ${poupar}`); }
  }
  assert.ok(monta({ equipamento:'corpo', poupar:['joelho','ombro'] }).c.prog, 'em casa com dor ainda monta');
});
test('treino montado: força só pesa os principais, e o resto do plano continua funcionando', () => {
  const r = monta({ objetivo:'forca', estilo:'serie', minutos:75, forca:[1,2,4,5] }), X = N.montar(r.c);
  for (const w of Object.values(X.TREINOS)) { const [a, b, ...resto] = w.tri.flatMap(x => x.ex); assert.ok(X.EX[a].r[1] <= 8, a); assert.ok(resto.every(e => !r.c.faixa[e] || [a, b].some(z => Object.values(X.TREINOS).some(v => v.tri.flatMap(x => x.ex).slice(0, 2).includes(e)))), 'só principais'); }
  // trocas, descanso e dias continuam valendo em cima do treino novo
  const t = faz(op('trocar_exercicio', { treino:'B', sai:X.TREINOS.B.tri[0].ex[0] }), r.c); assert.notEqual(N.montar(t.c).TREINOS.B.tri[0].ex[0], X.TREINOS.B.tri[0].ex[0]);
  assert.equal(N.montar(faz(op('descanso', { treino:'A', trinca:2, segundos:150 }), r.c).c).TREINOS.A.tri[1].desc, 150);
  assert.throws(() => faz(op('semana', { forca:[1,3,5] }), r.c), /4 dias de musculação/); assert.deepEqual(Object.keys(N.montar(faz(op('semana', { forca:[0,2,3,6] }), r.c).c).TREINOS), ['A','B','C','D']);
  // voltar ao original tira o treino montado e as letras que sobraram
  const o = faz(op('original', { parte:'treino' }), monta({ forca:DIASF[6] }).c).c; assert.equal(o.prog, null); assert.deepEqual([o.dias.E, o.dias.F], [null, null]); assert.equal(N.montar(o).TREINOS.A.tri.length, 3);
  // texto livre e assistente enxergam as letras novas
  const seis = monta({ forca:DIASF[6], estilo:'serie', minutos:60 }).c, F = N.montar(seis).TREINOS.F.tri[0].ex[0];
  assert.deepEqual(A.entender(`troca o ${N.montar(seis).EX[F].n.toLowerCase()} no treino f`, seis), [op('trocar_exercicio', { treino:'F', sai:F })]);
});
test('treino montado: dias novos na agenda e só A e B na semana da prova', () => {
  const c = monta({ forca:DIASF[6], corrida:[6] }).c, sem = d => [0,1,2,3,4,5,6].map(k => R.agenda(R.somaDias(d, k), c.prova, c.dias, c.dfixo).treino);
  assert.deepEqual(sem('2026-12-28').filter(Boolean).sort(), ['A','B','C','D','E','F']);
  assert.ok(sem(R.segunda(c.prova)).slice(0, R.diff(R.segunda(c.prova), c.prova) + 1).filter(Boolean).every(t => t <= 'B'));
});
test('treino montado: cópia estragada não entra', () => {
  const bom = monta().c.prog;
  for (const x of [{ ...bom, obj:'x' }, { ...bom, T:{ B:bom.T.A, C:bom.T.B } }, { ...bom, T:{ A:bom.T.A } }, { ...bom, T:{ A:{ tri:[] }, B:bom.T.B } }, 'x', 1]) assert.equal(N.arrumar({ prog:x }).prog, null);
  const sujo = N.arrumar({ prog:{ ...bom, T:{ ...bom.T, A:{ ...bom.T.A, foco:'<b>x</b>', tri:[{ ...bom.T.A.tri[0], ex:['nada', ...bom.T.A.tri[0].ex], desc:9999 }] } } } }).prog;
  assert.equal(sujo.T.A.foco, 'bx/b'); assert.deepEqual(sujo.T.A.tri[0].ex, bom.T.A.tri[0].ex.slice(0, 3)); assert.equal(sujo.T.A.tri[0].desc, 240);
  assert.deepEqual(N.arrumar({ dias:{ ...N.PADRAO.dias, E:2, F:3 } }).dias.E, null);
});
test('sessão com séries tradicionais e duplas segue a ordem certa', () => {
  const T = [{ ex:['supreto'], desc:120 }, { ex:['puxada','cross'], desc:60 }, { ex:['leg','stiff','lateral'], desc:90, dv:-1 }], l = [];
  for (let i = 0; ; i++) { const p = R.posicao(i, T, 3); if (p.fim) { assert.equal(p.total, 3 + 6 + 6); break; } l.push(`${p.t}${p.v}${p.l}`); }
  assert.deepEqual(l, ['000','010','020','100','101','110','111','120','121','200','201','202','210','211','212']);
});
test('aviso de troca: carga parada na maioria dos exercícios', () => {
  const s = (d, ex, kg, reps) => ({ d, log:[{ ex, kg, reps }] }), exs = ['supreto','agacho','puxada','leg','stiff'];
  const parado = exs.flatMap(e => [s('2026-11-20', e, 50, 8), s('2026-12-15', e, 50, 8)]), subiu = exs.flatMap(e => [s('2026-11-20', e, 50, 8), s('2026-12-15', e, 52.5, 8)]);
  assert.equal(R.estagnou(parado, exs, '2026-12-21'), true); assert.equal(R.estagnou(subiu, exs, '2026-12-21'), false);
  assert.equal(R.estagnou(parado.slice(0, 6), exs, '2026-12-21'), false, 'poucos exercícios não decidem');
  assert.equal(R.estagnou([...subiu.slice(0, 4), ...parado.slice(4)], exs, '2026-12-21'), true, '3 de 5 parados já conta');
});
