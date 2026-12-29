// node --test ferramentas/testes.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../app/regras.js';
import * as B from '../app/dados-treino.js';
import * as D from '../app/dados-dieta.js';
import * as N from '../app/plano.js';
import * as A from '../app/ajustes.js';
import * as W from '../app/semana.js';
import FRASES from './frases.mjs';
import * as F from '../app/perfil.js';
import * as G from '../app/garmin.js';
import * as K from '../app/copia.js';
import * as P from '../ponte/api/buscar.js';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { EX, TREINOS, SEMANAS, CARDAPIO, METAS } = N;

const I = '2027-01-04', semana = (s, i = I, l = N.PADRAO.dias) => [0,1,2,3,4,5,6].map(k => R.agenda(R.somaDias(s, k), i, l));

test('o bloco tem 6 semanas a partir de uma segunda', () => {
  for (const [d, w] of [['2026-12-28',0],['2027-01-03',0],[I,1],['2027-01-10',1],['2027-01-11',2],['2027-02-08',6],['2027-02-14',6],['2027-02-15',7],['2027-06-01',7]]) assert.equal(R.semanaDoPlano(d, I).w, w, d);
  assert.equal(R.semanaDoPlano('2027-01-13', I).rotulo, 'Semana 2 de 6');
  // Quem abre o app pela primeira vez começa na segunda do plano ou, depois dela, na segunda da vez.
  for (const [h, i] of [['2026-12-20',I],['2027-01-04',I],['2027-01-10',I],['2027-01-13','2027-01-11'],['2027-01-15','2027-01-18'],['2027-01-17','2027-01-18']]) assert.equal(N.inicioPara(h), i, h);
  assert.equal(N.arrumar({ inicio:'2027-01-07' }).inicio, I, 'começo no meio da semana vira segunda');
});
test('semana aprovada: A e leve na segunda, B na terça, forte na quarta, C na quinta, coringa na sexta e longa no sábado', () => {
  for (let i = 0; i < 6; i++) {
    const a = semana(R.somaDias(I, i*7)), fim = i === 5;
    assert.deepEqual(a.map(x => x.treino), ['A','B',null,'C',null,null,null]);
    assert.deepEqual(a.map(x => x.corrida?.tipo), ['l',undefined,fim ? 'l' : 'q',undefined,fim ? undefined : 'x',fim ? 't' : 'g',undefined]);
  }
  const dom = semana(I, I, { ...N.PADRAO.dias, g:0 }); assert.equal(dom[5].corrida, null); assert.equal(dom[6].corrida.tipo, 'g');
  // Antes do bloco a semana de corridas já é completa; depois dele também continua montada.
  assert.deepEqual(semana('2026-12-28').map(x => x.corrida && [x.corrida.tipo, x.corrida.km]).filter(Boolean), [['l',7],['q',4],['x',4],['g',8]]); assert.ok(semana('2027-03-01').every((x, i) => !!x.treino === [0,1,3].includes(i)));
});
test('quilometragem aprovada, semana por semana, e a longa sobe aos poucos', () => {
  assert.deepEqual(SEMANAS.map(w => [w.l.km, w.q.km, w.g.km, w.x?.km ?? null, N.kmSemana(w)]), [[7,5,8.5,4,20.5],[7,6,9,4,22],[7,6.5,9.5,4,23],[7,7.5,10,5,24.5],[5.5,6,10,5,21.5],[4,4,6,null,14]]);
  assert.deepEqual(SEMANAS.map(w => w.v), [2,3,3,3,3,2]); assert.ok(SEMANAS[5].g.teste);
  // Pedido para o fim de dezembro e janeiro: leve de 7 km, quarta com tiros e longa de 8 a 10 km.
  for (const w of [N.ZERO, ...SEMANAS.slice(0, 4)]) { assert.equal(w.l.km, 7); assert.match(w.q.n, /tiros/); assert.equal(w.q.r, 'forte'); assert.ok(w.g.km >= 8 && w.g.km <= 10); }
  for (const porcento of [60,80,100,120]) { const S = N.montar(N.arrumar({ volume:porcento })).SEMANAS; for (let i = 1; i < 5; i++) assert.ok(S[i].g.km <= S[i-1].g.km*1.1 + 1e-9, `${porcento}% semana ${i+1}`); assert.equal(S[5].g.km, 6); assert.equal(S[3].q.km, 7.5); }
});
test('musculação: blocos de 1 ou 2 exercícios da mesma seção, com trocas para todos', () => {
  for (const [k, e] of Object.entries(EX)) { assert.ok(N.MUSCULOS[e.m], k); e.s.forEach(m => assert.ok(N.MUSCULOS[m], k)); e.x.forEach(x => assert.ok(N.PARTE_CORPO[x], k)); assert.ok(N.PARENTE[e.m]?.every(m => N.MUSCULOS[m]), k); }
  assert.deepEqual(Object.keys(TREINOS), ['A','B','C']);
  for (const t of Object.values(TREINOS)) for (const x of t.tri) {
    assert.ok(x.ex.length === 1 || x.ex.length === 2, x.n); x.ex.forEach(e => assert.ok(EX[e], e)); assert.equal(new Set(x.ex.map(e => EX[e].m)).size, x.ex.length, `${x.n} repete músculo`);
    assert.equal(new Set(x.ex.map(e => EX[e].q).filter(q => q !== 'corpo')).size <= 1, true, `${x.n} mistura seções`);
    for (const e of x.ex) assert.ok(N.opcoesTroca(EX, e, N.arrumar({})).length >= 3, e);
  }
  assert.deepEqual(TREINOS.A.tri.map(x => x.ex.map(e => `${e} ${N.faixaTxt(EX[e])}`)), [['subida 8','pranchalat 30'],['pelvicauni 8 a 10','deadbug 10'],['flexorauni 10','pantsent 12 a 15'],['abdutora 12 a 15','pontape 15 a 20']]);
  assert.deepEqual(TREINOS.C.tri.map(x => [x.desc, ...x.ex.map(e => `${e} ${N.faixaTxt(EX[e])}`)]), [[45,'saltinhos 15'],[150,'agacho 5 a 6'],[90,'bulgaro 6 a 8','pontape 15 a 20'],[60,'stiffuni 8'],[60,'panturr 6 a 10']]);
});
test('séries por semana aprovadas, com a canela e sem contar o aquecimento', () => {
  assert.deepEqual(N.series(N.montar(N.arrumar({})), N.arrumar({})), { quad:9, post:7.5, glut:12, pant:6, canela:6, peito:9, costas:9, ombro:6, ombrot:0, bic:4.5, tri:6, abd:6 });
});
test('duração conta o tempo extra de quem faz um lado por vez', () => {
  for (const [k, t] of Object.entries(TREINOS)) { const m = N.duracao(t.tri); assert.ok(Math.abs(m - t.min) <= 1.5, `${k}: conta ${m}, escrito ${t.min}`); assert.ok(m <= 50); }
  const d = ex => N.duracao([{ ex:[ex], desc:60 }]); assert.ok(Math.abs(d('stiffuni') - d('stiff') - 2) < 1e-9, '3 séries com uma perna levam 2 minutos a mais'); assert.equal(d('deadbug'), d('prancha'), 'alternar os lados não soma tempo');
  // Com tempo sobrando, as séries extras vão para os exercícios, não para o aquecimento.
  assert.ok(!N.montar(N.arrumar({ tempo:60 })).TREINOS.C.tri[0].dv);
});
// Registra n séries na ordem que a sessão pede e devolve o que foi marcado. pulou: números das séries puladas.
const fazer = (n, T, v, sep = {}, log = [], pulou = []) => { log = [...log]; for (let i = 0; i < n; i++) { const p = R.posicao(log, T, v, sep); if (p.fim) break; log.push({ t:p.t, l:p.l, reps:pulou.includes(i) ? 0 : 8 }); } return log; };
const ordem = log => log.map(x => `${x.t}${x.l}`).join(' ');
test('posição na sessão', () => {
  const T = TREINOS.C.tri; // 1, 1, 2, 1 e 1 exercícios
  assert.deepEqual(R.posicao(fazer(0,T,3),T,3), { fim:false, total:18, t:0, v:0, l:0, de:3 }); assert.deepEqual(R.posicao(fazer(7,T,3),T,3), { fim:false, total:18, t:2, v:0, l:1, de:3 });
  assert.deepEqual(R.posicao(fazer(12,T,3),T,3), { fim:false, total:18, t:3, v:0, l:0, de:3 }); assert.ok(R.posicao(fazer(18,T,3),T,3).fim); assert.equal(R.posicao(fazer(0,T,2),T,2).total, 12);
  const U = [{ ...T[0], dv:1 }, T[2], { ...T[1], dv:-1 }]; assert.deepEqual(R.posicao(fazer(4,U,3),U,3), { fim:false, total:12, t:1, v:0, l:0, de:3 }); assert.equal(R.posicao(fazer(10,U,3),U,3).de, 2);
});
test('corrida feita em outro dia conta para a sessão mais parecida da semana', () => {
  const s = semana('2027-01-11').map((a, i) => a.corrida && { d:R.somaDias('2027-01-11', i), ...a.corrida }).filter(Boolean), c = (d, km) => ({ d, km, seg:km*420 }), v = l => { const m = R.casar(s, l); return s.map(x => m.get(x)?.d.slice(-2) || '-').join(' '); };
  assert.equal(v([]), '- - - -'); assert.equal(v([c('2027-01-11', 5)]), '11 - - -'); assert.equal(v([c('2027-01-12', 5)]), '12 - - -', 'leve de segunda feita na terça');
  assert.equal(v([c('2027-01-11', 5), c('2027-01-17', 8.6)]), '11 - - 17', 'longa feita no domingo'); assert.equal(v(['11','13','15','16','17'].map(d => c('2027-01-'+d, 5))), '11 13 15 16');
  assert.equal(v([c('2027-01-12', 6)]), '12 - - -', 'a de terça não some com a de quarta, mesmo com distância igual'); assert.equal(v([c('2027-01-11', 7), c('2027-01-12', 6)]), '11 12 - -', 'sem outra pendente, vale a de quarta feita um dia antes');
  assert.equal(v([c('2027-01-14', 9)]), '- - - 14', 'longa de sábado adiantada para quinta, com a de segunda perdida'); assert.equal(v([c('2027-01-12', 9)]), '12 - - -', 'na terça ainda é a de segunda'); assert.equal(v([c('2027-01-14', 7.6)]), '14 - - -', 'sem a distância da longa, ela continua pendente');
});
test('progressão de carga', () => {
  const t = r => [{ d:'2026-12-21', log:r.map(x => ({ ex:'supinc', kg:20, reps:x })) }];
  const a = R.sugestao(t([12,12,12]), 'supinc'); assert.deepEqual([a.kg, a.sobe, a.reps], [22, true, 8]);
  assert.equal(R.sugestao(t([12,11,10]), 'supinc').kg, 20); assert.equal(R.sugestao([], 'supinc').kg, null);
});
test('perfil da dieta por dia', () => {
  const f = (d, c) => R.perfilDieta('ideal', R.agenda(d, I), c);
  assert.deepEqual(['2027-01-04','2027-01-06','2027-01-09','2027-01-10'].map(d => f(d)), ['treino','treino','longo','descanso']);
  // Coringa só muda a comida se foi corrida; o teste de 5 km não é dia de corrida longa.
  assert.deepEqual([f('2027-01-08'), f('2027-01-08', true), f('2027-02-13')], ['descanso','treino','treino']);
  assert.equal(R.perfilDieta('apertada', R.agenda('2027-01-09', I)), 'apertada');
});
test('números e tempos em português', () => {
  for (const [a, b] of [['84,5',84.5],['84.5',84.5],['1.200,5',1200.5],['',null]]) assert.equal(R.lerNum(a), b);
  assert.equal(R.ritmo(359.7), '6:00'); assert.equal(R.tempo(3780), '1h03min'); assert.equal(R.tempo(1805), '30min05s');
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
  const X = N.montar(base()); for (const t of 'ABC') assert.deepEqual(X.TREINOS[t].tri.map(x => x.ex), B.TREINOS[t].tri.map(x => x.ex));
  assert.deepEqual(X.CARDAPIO, D.CARDAPIO); assert.deepEqual(X.METAS, D.METAS); assert.equal(X.TREINOS.A.min, B.TREINOS.A.min);
  assert.deepEqual(A.comparar(base(), base()), []); assert.deepEqual(A.avisos(base(), base(), HOJE), []);
});
test('troca de exercício muda só o que foi pedido e respeita as regras', () => {
  const r = faz(op('trocar_exercicio', { treino:'C', sai:'agacho', entra:'leg' })); assert.equal(r.mudou.length, 1); assert.equal(N.montar(r.c).TREINOS.C.tri[1].ex[0], 'leg'); assert.equal(N.montar(r.c).TREINOS.C.tri[1].n, 'Aparelhos de perna');
  recusa('trocar_exercicio', { treino:'A', sai:'leg' }, /não está/); recusa('trocar_exercicio', { treino:'C', sai:'agacho', entra:'bulgaro' }, /já está/); recusa('trocar_exercicio', { treino:'D', sai:'agacho' }, /A, B e C/);
  assert.throws(() => faz([op('poupar', { partes:['joelho'] }), op('trocar_exercicio', { treino:'C', sai:N.montar(faz(op('poupar', { partes:['joelho'] })).c).TREINOS.C.tri[1].ex[0], entra:'agacho' })]), /poupar/);
  // Quem treina uma perna de cada vez recebe primeiro outro exercício de uma perna. Aquecimento nunca é sugerido no lugar de série.
  assert.ok(EX[N.opcoesTroca(EX, 'bulgaro', base())[0].e].uni); for (const e of ['panturr','pantsent']) assert.ok(!N.opcoesTroca(EX, e, base(), {}, 20).some(x => x.e === 'saltinhos'));
});
test('poupar, equipamento e foco valem em todos os treinos', () => {
  for (const p of Object.keys(N.PARTE_CORPO)) { const X = N.montar(faz(op('poupar', { partes:[p] })).c); for (const t of 'ABC') for (const e of X.TREINOS[t].tri.flatMap(x => x.ex)) assert.ok(!X.EX[e].x.includes(p), p+t+e); }
  for (const [m, ok] of [['halteres',['hal','corpo']],['corpo',['corpo']]]) { const X = N.montar(faz(op('equipamento', { modo:m })).c); for (const t of 'ABC') { const l = X.TREINOS[t].tri.flatMap(x => x.ex); assert.equal(new Set(l).size, l.length, m+t); l.forEach(e => assert.ok(ok.includes(X.EX[e].q), m+t+e)); } }
  for (const [g, [, ms]] of Object.entries(N.FOCOS)) { const c = faz(op('foco', { grupo:g })).c, s = k => { const x = N.series(N.montar(k), k); return ms.reduce((a, m) => a+x[m], 0); }; assert.ok(s(c) > s(base()), g); }
});
test('tempo por treino é respeitado', () => { for (const m of [15,20,25,30,35,40,50,60,75]) { const X = N.montar(faz(op('tempo', { minutos:m })).c); for (const t of 'ABC') { assert.ok(X.TREINOS[t].min <= m+1, `${m} ${t} ${X.TREINOS[t].min}`); assert.ok(X.TREINOS[t].tri.length >= 1); } } });
test('semana: melhor ordem para os dias escolhidos', () => {
  assert.deepEqual(A.organizar([1,2,4], [1,3,6]), N.PADRAO.dias, 'os dias aprovados saem da própria regra');
  for (const f of [[1,3],[2,4],[1,2,3],[1,3,5],[2,4,6],[1,2,4]]) for (const k of [[6],[0],[2,6],[3,0],[2,4,6],[1,3,0],[1,3,6]]) {
    const c = faz(op('semana', { forca:f, corrida:k })).c, d = c.dias; assert.deepEqual('ABC'.split('').filter(t => d[t] !== null).map(t => d[t]).sort(), f); assert.deepEqual(['l','q','g'].map(x => d[x]).filter(x => x !== null).sort(), [...k].sort());
    if (k.length > 1) assert.ok(d.g === 6 || d.g === 0); assert.ok(d.x === null || (!k.includes(d.x) && (d.x+1)%7 !== d.q), `coringa em ${d.x}`); if (f.length === 2) assert.equal(d.A, null, 'com 2 dias ficam superiores e perna pesada');
    for (let i = 0; i < 60; i++) R.agenda(R.somaDias(HOJE, i), I, d);
  }
  recusa('semana', { forca:[1], corrida:[6] }, /2 a 5/); recusa('semana', { forca:[1,2,3,4,5,6], corrida:[0] }, /2 a 5/); recusa('semana', { forca:[1,3], corrida:[] }, /1 a 3/);
  assert.equal(faz(op('semana', { forca:[1,2,4], corrida:[1,3,6], coringa:false })).c.dias.x, null);
  const m = faz(op('mover', { item:'g', dia:3 })).c.dias; assert.deepEqual([m.g, m.q], [3, 6]);
  const dom = faz(op('mover', { item:'g', dia:0 })); assert.deepEqual([dom.c.dias.g, dom.c.dias.x], [0, 5]); assert.deepEqual(dom.avisos, []); assert.deepEqual(dom.mudou.map(x => x.onde), ['Sábado','Domingo']);
  assert.throws(() => faz([op('semana', { forca:[1,2,4], corrida:[3,6], coringa:false }), op('mover', { item:'x', dia:3 })]), /já tem outra/);
  assert.ok(faz(op('mover', { item:'C', dia:5 })).avisos.some(a => /véspera da corrida longa/.test(a)));
});
test('quarto e quinto dias somam só superiores, sem tocar em A, B, C nem nas corridas', () => {
  const r = faz(op('semana', { forca:[1,2,3,4,5], corrida:[1,3,6] })), X = N.montar(r.c), Y = N.montar(base()), PERNA = ['quad','post','glut','pant','canela'];
  assert.deepEqual(r.c.dias, { A:1, B:2, C:4, D:3, E:5, F:null, l:1, q:3, x:5, g:6 }, 'domingo continua livre'); assert.deepEqual(r.avisos, []); assert.deepEqual(X.SEMANAS, Y.SEMANAS);
  for (const t of 'ABC') assert.deepEqual(X.TREINOS[t], Y.TREINOS[t]); assert.deepEqual(r.mudou.map(x => x.onde), ['Musculação D','Musculação E','Quarta','Sexta']);
  const a = N.series(Y, base()), b = N.series(X, r.c); for (const m of PERNA) assert.equal(b[m], a[m], m); for (const m of ['ombro','ombrot','bic','tri','abd']) assert.ok(b[m] >= 7 && b[m] <= 20 && b[m] > a[m], `${m} ${b[m]}`);
  for (const t of 'DE') { const w = X.TREINOS[t]; assert.ok(Math.abs(N.duracao(w.tri) - w.min) <= 1.5 && w.min <= 35, t); for (const x of w.tri) { assert.equal(x.ex.length, 2); assert.equal(new Set(x.ex.map(e => X.EX[e].m)).size, 2); assert.ok(new Set(x.ex.map(e => X.EX[e].q).filter(q => q !== 'corpo')).size <= 1, x.n); for (const e of x.ex) assert.ok(!PERNA.includes(X.EX[e].m) && !X.EX[e].s.some(m => PERNA.includes(m)), e); } }
  // Um dia a mais já basta; tirar os dias volta ao plano; o tempo escolhido encurta D e E, mas nunca estica.
  assert.deepEqual(Object.keys(N.montar(faz(op('semana', { forca:[1,2,4,5], corrida:[1,3,6] })).c).TREINOS), ['A','B','C','D']); assert.deepEqual(faz(op('semana', { forca:[1,2,4], corrida:[1,3,6] }), r.c).c, base()); assert.deepEqual(faz(op('original', { parte:'tudo' }), r.c).c, base());
  assert.equal(N.montar(faz(op('tempo', { minutos:60 }), r.c).c).TREINOS.D.min, 30); assert.ok(N.montar(faz(op('tempo', { minutos:20 }), r.c).c).TREINOS.E.min <= 21);
  for (const partes of [['ombro'],['joelho','ombro','lombar','punho']]) { const Z = N.montar(faz(op('poupar', { partes }), r.c).c); for (const w of Object.values(Z.TREINOS)) for (const e of w.tri.flatMap(x => x.ex)) assert.ok(!Z.EX[e].x.some(p => partes.includes(p)), e); }
  assert.throws(() => faz(op('mover', { item:'D', dia:5 })), A.Recusa); conferirVolta(r.c);
  // Músculo em foco: D e E nunca ganham perna, e A, B e C saem iguais com 3 ou com 5 dias.
  for (const g of Object.keys(N.FOCOS)) { const c3 = faz(op('foco', { grupo:g })).c, c5 = faz(op('foco', { grupo:g }), r.c).c, X3 = N.montar(c3), X5 = N.montar(c5); for (const t of 'ABC') assert.deepEqual(X5.TREINOS[t], X3.TREINOS[t], `${g} ${t}`); for (const t of 'DE') for (const e of X5.TREINOS[t].tri.flatMap(x => x.ex)) assert.ok(!PERNA.includes(X5.EX[e].m), `${g} ${t} ${e}`); }
  // Quem não usa D nem E continua com a mesma regra de coringa e de aviso.
  assert.equal(A.organizar([1,4,5], [1,3,6]).x, 0); assert.ok(faz(op('mover', { item:'C', dia:3 })).avisos.some(a => /musculação C e a corrida forte no mesmo dia/.test(a))); assert.ok(faz(op('mover', { item:'C', dia:3 }), r.c).avisos.some(a => /C.* e a corrida forte no mesmo dia/.test(a)));
  { const c = faz([op('trocar_exercicio', { treino:'E', sai:'lateral', entra:'latpolia' })], r.c).c, sem = N.montar(c).TREINOS.E; assert.deepEqual(N.montar(faz(op('tempo', { minutos:60 }), c).c).TREINOS.E.tri.map(x => [x.ex, x.desc, x.dv]), sem.tri.map(x => [x.ex, x.desc, x.dv]), 'tempo maior não encurta'); }
  // Aviso de mesmo dia só quando falta intervalo: ao meio-dia e às 19h já são 6 horas ou mais.
  assert.ok(faz(op('horarios', { treino:'17:00' }), r.c).avisos.some(a => /pelo menos 6 horas/.test(a)));
});
test('ritmos vêm do tempo e limites são recusados', () => {
  const f = c => N.montar(c).RITMOS.leve.f[0]; assert.ok(f(faz(op('marca', { cinco:1500, dez:3200 })).c) < f(base()));
  const M = N.montar(base()).RITMOS; assert.deepEqual([M.leve.f, M.ritmo.f, M.forte.f, M.teste.f], [[450,505],[380,400],[350,365],[355,365]], 'ritmos do tempo de exemplo');
  recusa('marca', { cinco:1800, dez:3500 }, /mais rápido/); assert.throws(() => faz([op('dieta', { plano:'apertada' }), op('calorias', { delta:-400 })]), /1\.700/); recusa('proteina', { gramas:20 }, /110/); recusa('volume_corrida', { porcento:150 }, /60% a 120%/);
});
// O padrão é um exemplo: quem salvou o seu tempo não pode perder, e o exemplo não pode virar tempo de ninguém.
test('tempos de 5 e 10 km: o que a pessoa salvou fica, também ao voltar ao original', () => {
  const meu = faz([op('marca', { cinco:1500, dez:3300 }), op('volume_corrida', { porcento:80 })]).c; assert.deepEqual([meu.marca, meu.volume], [{ 5:1500, 10:3300 }, 80]); assert.deepEqual(N.arrumar(JSON.parse(JSON.stringify(meu))).marca, meu.marca);
  for (const parte of ['corrida','tudo']) { const c = faz(op('original', { parte }), meu).c; assert.deepEqual([c.marca, c.volume], [meu.marca, 100], parte); }
  assert.deepEqual([N.semTempos(base()), N.semTempos(meu), N.semTempos(faz(op('marca', { cinco:1500 })).c)], [true, false, false]);
  assert.deepEqual([A.entender('corri 5 km em 26:30', base())[0].p, A.entender('corri 5 km em 24:30', meu)[0].p], [{ cinco:1590 }, { cinco:1470, dez:3300 }]);
  // Quem corre exatamente o tempo do exemplo também precisa conseguir salvar.
  for (const p of [{ cinco:1800 }, { cinco:1800, dez:3780 }]) { const r = A.propor(base(), [op('marca', p)], HOJE); assert.deepEqual(r.mudou.map(x => [x.onde, x.de]), [['Seus tempos', 'de exemplo']]); assert.equal(N.semTempos(r.c), false); }
  assert.deepEqual(A.propor(meu, [op('marca', { cinco:1500, dez:3420 })], HOJE).mudou, [{ onde:'Seus tempos', de:'5 km em 25min, 10 km em 55min', para:'5 km em 25min, 10 km em 57min' }]);
  assert.deepEqual(N.arrumar({ marca:{} }).marca, N.PADRAO.marca); assert.ok(Object.values(B.RITMOS).every(r => !r.f), 'a faixa só sai do tempo da pessoa'); assert.ok(Object.values(N.montar(meu).RITMOS).every(r => r.f.length === 2 && r.f[0] < r.f[1]));
});
test('adiar ou recomeçar o bloco cai sempre em uma segunda', () => {
  const em = (data, h = HOJE) => A.propor(base(), [op('inicio', { data })], h).c.inicio;
  assert.equal(em('2027-01-11'), '2027-01-11'); assert.equal(em('2027-01-14'), '2027-01-11'); assert.equal(em('2027-02-15', '2027-02-14'), '2027-02-15');
  recusa('inicio', { data:'2027-13-40' }, /data/); recusa('inicio', { data:'2027-09-01' }, /3 meses/); assert.throws(() => em('2027-01-04', '2027-03-01'), /já teria terminado/);
  assert.ok(!('prova' in A.OPS) && !('prova' in N.PADRAO) && !('prova' in N.montar(base()).RITMOS));
});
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
  const c = faz([op('novo_exercicio', { nome:'<img src=x onerror=1>Agachamento sissy', musculo:'quad', equipamento:'corpo', unidade:'corpo', de:8, ate:12, treino:'C', sai:'agacho' }), op('novo_alimento', { nome:'Skyr <b>', grupo:'leite', kcal:63, proteina:11, gordura:.2, carboidrato:4 }), op('novo_prato', { refeicao:'lanche', nome:'Skyr com banana', alimentos:['m1','banana','aveia'] })]).c, X = N.montar(c);
  assert.equal(X.TREINOS.C.tri[1].ex[0], 'm1'); assert.ok(!/[<>]/.test(X.EX.m1.n + X.ALIMENTOS.m1.n)); assert.ok(X.CARDAPIO.lanche.some(o => o.n === 'Skyr com banana'));
  assert.deepEqual(N.arrumar(JSON.parse(JSON.stringify(c))), c);
});
test('ajustes estragados viram ajustes válidos', () => {
  for (const x of [{}, { dias:{ A:99, g:null }, horas:'x', ex:{ m1:{ n:'<b>', m:'peito' }, __proto__x:1 }, slots:{ 'A-0-0':'nada' }, kcal:1e9, refs:7, fora:['zzz'], pratos:{ m1:{ ref:'x' } } }, { marca:{ 5:-1 }, tempo:'abc', itens:{ a1:null }, alim:{ m1:{ n:'a', g:'nao' } } }]) assert.ok(N.montar(N.arrumar(x)).TREINOS.A);
});
test('desfazer e voltar ao original', () => { const c = faz([op('foco', { grupo:'peito' }), op('tempo', { minutos:30 }), op('refeicoes', { quantas:3 }), op('volume_corrida', { porcento:80 })]).c; assert.deepEqual(A.comparar(base(), faz(op('original', { parte:'tudo' }), c).c), []); });
test('pedidos em texto livre', () => {
  const e = (t, c) => A.entender(t, c || base());
  for (const [t, o, p] of [['troca agachamento livre por leg press','trocar_exercicio',{ treino:'C', sai:'agacho', entra:'leg' }],['estou com dor no joelho','poupar',{ partes:['joelho'] }],['só tenho 30 minutos','tempo',{ minutos:30 }],['começar o bloco em 11 de janeiro de 2027','inicio',{ data:'2027-01-11' }],['corri 5 km em 26:30','marca',{ cinco:1590 }],['não gosto de atum','nao_como',{ alimentos:['atum'] }],['quero foco no peito','foco',{ grupo:'peito' }],['só tenho halteres','equipamento',{ modo:'halteres' }],['3 refeições por dia','refeicoes',{ quantas:3 }]]) { const r = e(t); assert.equal(r[0]?.op, o, t); assert.deepEqual(r[0].p, p, t); faz(r); }
  assert.deepEqual(e('o joelho melhorou', N.arrumar({ poupar:['joelho','ombro'] }))[0].p, { partes:['ombro'] }); assert.deepEqual(e('bom dia'), []);
});
test('limites dos dias de musculação', () => { for (const forca of [[1], [0,1,2,3,4,5]]) assert.throws(() => faz(op('semana', { forca })), /2 a 5/); for (const t of ['meu ombro dói', 'dor no ombro depois de dois dias de treino']) assert.equal(A.entender(t, base())[0].op, 'poupar', t); });
test('dor: o que continua não libera, o que passou libera, e cada parte segue a própria frase', () => {
  const j = N.arrumar({ poupar:['joelho'] }), p = (t, c = base()) => { const o = A.entender(t, c); return o[0]?.op === 'poupar' ? o[0].p.partes : null; };
  for (const t of ['a dor no joelho não passou', 'o joelho não melhorou', 'o joelho não melhorou, continua doendo', 'o joelho ainda dói', 'o joelho melhorou um pouco, mas ainda dói', 'o joelho não dói tanto', 'dor no joelho', 'meu joelho piorou', 'a dor no joelho não para', 'dor no joelho que não me deixa agachar', 'a dor no joelho nunca passa', 'poupar o joelho', 'o joelho está inchado', 'não estou sem dor no joelho', 'machuquei o joelho correndo', 'tendinite no joelho', 'estou com o joelho ruim', 'meu joelho passou a doer', 'o joelho começou a incomodar', 'a dor é no joelho do lado direito', 'o que dói é o joelho quando agacho fundo', 'o joelho não está melhor', 'a dor no joelho não para de incomodar']) { assert.deepEqual(p(t), ['joelho'], t); assert.deepEqual(p(t, j), ['joelho'], t); }
  for (const t of ['o joelho melhorou', 'a dor no joelho passou', 'meu joelho não dói mais', 'joelho sem dor', 'não sinto mais dor no joelho', 'o joelho continua sem dor', 'pode liberar o joelho', 'o joelho está bem melhor', 'o joelho parou de doer']) assert.deepEqual(p(t, j), [], t);
  assert.deepEqual(p('o joelho está sem dor, mas o ombro dói', j), ['ombro']); assert.deepEqual(p('o ombro dói mas o joelho melhorou', j), ['ombro']); assert.deepEqual(p('joelho e ombro doendo'), ['joelho','ombro']); assert.deepEqual(p('dor no joelho e no ombro'), ['joelho','ombro']); assert.deepEqual(p('dor nas costas'), ['lombar']); assert.deepEqual(p('minhas costas doem'), ['lombar']);
  for (const t of ['qual exercício é melhor para o ombro', 'mais dois dias de ombro', 'quero foco no ombro', 'ainda não fiz ombro hoje', 'troca o desenvolvimento de ombro', 'não tenho halter para ombro', 'não quero nada para o ombro', 'não sei o melhor exercício para ombro']) assert.equal(p(t, j), null, t);
  assert.deepEqual(p('quando faço peito o ombro dói'), ['ombro']); assert.ok(A.soMelhora('o ombro melhorou')); assert.ok(!A.soMelhora('o ombro não melhorou')); assert.deepEqual(A.entender('dor no joelho e alergia a amendoim', base()).map(o => o.op), ['poupar','nao_como']);
  const semParte = t => A.lerDor(A.simples(t)).semParte; assert.ok(semParte('estou com dor na canela')); assert.ok(!semParte('dor no joelho')); assert.ok(!semParte('troca o supino'));
});
test('sinal de alerta vem antes de qualquer ajuste', () => {
  for (const t of ['estou com dor no peito', 'dor forte no peito durante a corrida', 'aperto no peito', 'senti falta de ar na corrida', 'fiquei tonto no treino', 'tontura', 'quase desmaiei', 'não consigo respirar direito', 'meu coração está muito acelerado', 'palpitação', 'dor no joelho e tontura', 'a vista escureceu', 'dor forte no meio do peito', 'estou com dor do lado esquerdo do peito', 'dor no lado esquerdo do peito', 'dor no braço esquerdo e no peito', 'meu peito está com dor', 'meu peito e braço estão doendo', 'sinto uma pressão no peito', 'peito apertado', 'o peito está queimando', 'dor no peito depois do treino', 'treino de peito e agora dor no peito', 'tive dor no peito, mas passou', 'faltou ar na subida', 'suor frio e enjoo', 'braço esquerdo dormente', 'peito dolorido', 'meu coração disparou do nada', 'peito pesado e dor no braço', 'senti uma dor durante o treino, no peito', 'dor depois do treino no peito', 'dor no treino, bem no meio do peito', 'peito queimando']) assert.ok(A.urgente(t), t);
  for (const t of ['quero treinar peito', 'mais séries de peito', 'peito de frango', 'dor no joelho', 'sem dor no peito', 'não tenho dor no peito nem falta de ar', 'a academia está sem ar condicionado', 'supino para o peito', 'odeio treino de peito', 'corri 5 km em 26:30', 'quero secar a barriga', 'dor no peito do pé', 'quando faço peito o ombro dói', 'dor no ombro fazendo peito', 'no treino de peito dói o ombro', 'dor no joelho, quero treinar mais peito', 'não como peito de frango', 'mais dois dias de peito e braço', 'dor nas costas', 'dor no braço', 'quero foco no peito', 'dor no joelho, quero foco no peito', 'quero queimar a gordura do peito', 'estou apertado de tempo, quero só peito']) assert.ok(!A.urgente(t), t);
});
test('alergia e preferência: todos os alimentos citados saem, e castanha não vira amendoim', () => {
  const f = t => A.entender(t, base()).find(o => o.op === 'nao_como')?.p.alimentos.sort(), pratos = c => Object.values(N.montar(c).CARDAPIO).flat().flatMap(o => o.i);
  for (const t of ['alergia a amendoim e castanha', 'tenho alergia a castanha', 'alergia a amendoim', 'sou alérgico a nozes']) { assert.deepEqual(f(t), ['amendoim','castanha'], t); const c = faz(A.entender(t, base())).c; for (const a of ['amendoim','castanha']) assert.ok(!pratos(c).includes(a), t + a); }
  assert.deepEqual(f('não gosto de castanha'), ['castanha']); assert.deepEqual(f('não como frango nem ovo'), ['frango','ovo','sobrecoxa']); assert.deepEqual(f('não como ovo nem atum'), ['atum','ovo']); assert.deepEqual(f('não gosto de peito de frango'), ['frango']); assert.deepEqual(f('não como atum'), ['atum']); assert.deepEqual(f('não como filé de frango'), ['frango','sobrecoxa']); assert.deepEqual(f('não como filé mignon'), ['mignon']); assert.deepEqual(f('não como carne de porco'), ['lombo']); assert.ok(!f('não como carne de boi').includes('frango')); assert.ok(f('não como carne').includes('frango'));
  assert.deepEqual(f('intolerância a lactose e glúten'), ['aveia','iogurte','macarrao','minas','pao','paoint','whey']); assert.equal(f('enjoei do supino, quero um novo'), undefined); assert.equal(f('odeio treino de peito'), undefined); assert.ok(A.falaDeAlergia('alergia a soja')); assert.deepEqual(A.entender('alergia a soja', base()), []);
});
test('restrição sem efeito no plano de hoje aparece na prévia e fica salva', () => {
  for (const [o, k, onde] of [[op('poupar', { partes:['punho'] }), 'poupar', 'Partes a poupar'], [op('nao_como', { alimentos:['camarao'] }), 'fora', 'O que você não come']]) { const r = faz(o); assert.deepEqual(r.mudou.map(m => m.onde), [onde]); assert.equal(r.c[k].length, 1); }
  assert.equal(faz(op('poupar', { partes:['punho'] })).mudou[0].para, 'punho'); assert.equal(faz(op('nao_como', { alimentos:['camarao'] })).mudou[0].de, 'nada'); assert.deepEqual(faz(op('poupar', { partes:[] })).mudou, []);
});
test('nenhum exercício proibido fica no plano, com qualquer equipamento, dor e formato', () => {
  const P = Object.keys(N.PARTE_CORPO), PERNA = ['quad','post','glut','pant','canela'], cinco = op('semana', { forca:[1,2,3,4,5], corrida:[1,3,6] });
  for (const modo of ['completa','halteres','corpo']) for (let b = 0; b < 16; b++) { const partes = P.filter((_, i) => b >> i & 1), r = faz([cinco, op('equipamento', { modo }), op('poupar', { partes })]), X = N.montar(r.c);
    for (const [t, w] of Object.entries(X.TREINOS)) { const l = w.tri.flatMap(x => x.ex), ruins = l.filter(e => !N.serve(X.EX[e], r.c)); assert.equal(new Set(l).size, l.length, `repetido ${t} ${modo} ${partes}`); for (const e of ruins) assert.ok(r.avisos.some(a => a.includes(X.EX[e].n.toLowerCase())), `${modo} ${partes} ${t} ${e}`); assert.deepEqual(ruins, [], `${modo} ${partes} ${t}`); const perna = l.filter(e => PERNA.includes(X.EX[e].m)).length; if ('DE'.includes(t)) assert.equal(perna, 0, `${modo} ${partes} ${t}`); if (t === 'B') assert.ok(perna <= (modo === 'corpo' && partes.length > 2 ? 1 : 0), `${modo} ${partes} B ${perna}`); } }
});
test('musculação do relógio fora do dia do plano entra, e o que não entra tem motivo', () => {
  const forca = (d, min = 45, h = 12) => { const ini = Date.parse(`${d}T${h}:00:00`); return { d, ini, fim:ini + min*6e4, fc:110 }; }, S = { corridas:[], treinos:[] }, l = x => ({ corridas:[], forca:x });
  const livre = (d, novos) => ['A','B','C'].find(t => !novos.some(x => x.t === t)) || null;
  const r = G.cruzar(l([forca('2027-01-05'), forca('2027-01-06'), forca('2027-01-08'), forca('2027-01-09')]), S, livre); assert.deepEqual(r.treinos.map(t => t.t).sort(), ['A','B','C']); assert.deepEqual(r.fora, [{ d:'2027-01-09', por:'semana' }]);
  assert.deepEqual(G.cruzar(l([forca('2027-01-05', 8)]), S, livre).fora, [{ d:'2027-01-05', por:'curto' }]); assert.deepEqual(G.cruzar(l([forca('2027-01-05'), forca('2027-01-05', 40, 18)]), S, livre).fora, [{ d:'2027-01-05', por:'dia' }]);
});
test('teste de 5 km aliviado vira corrida leve, sem perder o tipo', () => { const c = R.aliviar(R.agenda('2027-02-13', I)); assert.equal(R.aliviar(R.agenda('2027-02-13', I).corrida).km, 4); assert.ok(R.aliviar(R.agenda('2027-02-13', I).corrida).aliviada); });
test('trocar exercício citando os dias mexe no exercício', () => assert.deepEqual(A.entender('trocar o supino por flexão nos treinos de terça e quinta', base()).map(o => o.op), ['trocar_exercicio']));
test('texto livre: distância com vírgula, meta e tempo de prova não se confundem', () => {
  const e = t => A.entender(t, base())[0], m = t => { const o = e(t); return o?.op === 'marca' ? o.p : null; };
  for (const t of ['corri 4,5 km em 32 min', 'fiz 7,5 km em 48 min', 'corri 15 km em 90 min', 'quero fechar os 10 km em 50 min', 'minha meta é 5 km em 25 min', 'vou correr 5 km em 25 min']) assert.equal(m(t), null, t);
  assert.equal(m('meu tempo nos 5k é 26 minutos').cinco, 1560); assert.equal(m('5 km em 26 minutos e 30, foi meu tempo').cinco, 1590); assert.equal(m('corri 5 km em 26:30').cinco, 1590); assert.equal(m('fiz 5 km em 26 min 30').cinco, 1590); assert.equal(m('corri 10 km em 1h05').dez, 3900); assert.equal(m('corri 10 km em 1h').dez, 3600); assert.equal(m('corri 10 km em 1h e 10 min').dez, 4200); assert.equal(m('fiz 10 km em 1 hora e 5').dez, 3900); assert.equal(m('corri 10 km em 1h e 5 km em 27 min').dez, 3600); assert.equal(m('quero atualizar meu tempo dos 5 km para 25:00').cinco, 1500); assert.equal(m('corri 5 km em 26 min e 10 km em 58 min').cinco, 1560); assert.equal(m('quero atualizar: corri 5 km em 25:00').cinco, 1500);
  assert.deepEqual(e('só tenho 30 minutos'), { op:'tempo', p:{ minutos:30 } });
});
test('texto livre: comida e equipamento não caem na regra errada', () => {
  const e = t => A.entender(t, base())[0]; assert.deepEqual(e('não gosto de legumes'), { op:'nao_como', p:{ alimentos:['legumes'] } }); assert.deepEqual(e('não como salada').p.alimentos, ['salada']); assert.deepEqual(e('não gosto de cenoura').p.alimentos, ['legumes']); for (const t of ['não gosto de legumes', 'não como salada', 'não gosto de verdura']) assert.ok(faz(A.entender(t, base())).c.fora.length, t);
  for (const t of ['voltei de viagem', 'voltei da viagem, academia completa', 'cheguei de férias', 'voltei para a academia']) assert.deepEqual(e(t), { op:'equipamento', p:{ modo:'completa' } }, t); for (const t of ['vou viajar', 'estou em viagem', 'treinar em casa']) assert.equal(e(t).p.modo, 'corpo', t); assert.equal(e('troca o leg por hack').op, 'trocar_exercicio'); assert.equal(e('cheguei na academia, só tenho 30 minutos').op, 'tempo'); assert.notEqual(e('cheguei na academia e o supino está ocupado')?.op, 'equipamento');
});
test('dados guardados com partes estragadas abrem, e o que está bom continua', () => {
  for (const x of [null, 5, 'oi', [], { pesos:null, treinos:{}, corridas:'x', dias:null, opc:[], hist:null, sinais:3, sessao:7, cfg:'a', adiado:9 }]) { const S = K.inteiro(x); for (const k of ['hist','pesos','cinturas','treinos','corridas','sinais']) assert.ok(Array.isArray(S[k]), k); assert.deepEqual([S.dias, S.opc, S.sessao, S.cfg, S.adiado], [{}, {}, null, null, null]); }
  const bom = { v:1, pesos:[{ d:'2027-01-01', kg:80 }, null], dias:{ '2027-01-01':{ ref:{ cafe:true } }, '2027-01-02':null }, visto:'2027-01-01' }, S = K.inteiro(bom); assert.deepEqual([S.pesos.length, Object.keys(S.dias), S.dias['2027-01-01'].ref.cafe, S.dias['2027-01-01'].opc, S.visto], [1, ['2027-01-01'], true, {}, '2027-01-01']);
  const cop = x => K.validar({ v:1, cfg:{ inicio:'2027-01-04' }, pesos:[], cinturas:[], treinos:[], corridas:[], ...x }, DIA); for (const x of [{ dias:null }, { opc:null }, { dias:{ '2027-01-01':null } }, { adiado:{} }]) { const S = cop(x); assert.deepEqual([typeof S.dias, typeof S.opc], ['object','object']); assert.ok(S.dias && S.opc); } for (const x of [{ pesos:null }, { treinos:{} }, { corridas:[{ d:['2027-01-01'], km:5, seg:1800 }] }]) assert.throws(() => cop(x), JSON.stringify(x));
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
  for (const t of ['Seus dados','Descanso, treino e corrida longa','Proteína por dia']) assert.ok(r.mudou.some(m => m.onde === t), t); assert.ok(r.mudou.some(m => /^Exemplo de porção/.test(m.onde)));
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

// ---------- dados do relógio ----------
const t0 = new Date(2026,11,15,19,0,0).getTime();
test('importar não duplica nem troca o que você digitou sem marcar', () => {
  const S = { corridas:[{ d:'2026-12-15', km:5, seg:1790 }], treinos:[{ id:1, d:'2026-12-14', t:'A', ini:t0, fim:t0+26e5, log:[] }] };
  const l = { corridas:[{ d:'2026-12-15', ini:t0, km:5.04, seg:1800, fc:155 },{ d:'2026-12-12', ini:1, km:8, seg:3400, fc:null }], forca:[{ d:'2026-12-14', ini:t0, fim:t0+26e5, fc:130, fcmax:140 }] };
  const r = G.cruzar(l, S, () => 'A'); assert.deepEqual(r.corridas.map(c => c.marcar), [false, true]); assert.deepEqual([r.treinos.length, r.treinos[0].fc, r.treinos[0].fcmax], [1, 130, 140]);
  S.corridas = l.corridas; S.treinos[0].fc = 130; const z = G.cruzar(l, S, () => 'A'); assert.deepEqual([z.corridas.length, z.treinos.length], [0, 0]);
  assert.deepEqual(G.marcas([{ d:'2026-12-10', km:5.02, seg:1600 },{ d:'2026-12-11', km:8, seg:2000 }], HOJE), { cinco:1594 });
});

// As telas não rodam aqui, porque dependem do navegador. Este teste pega erro de escrita e nome importado que não existe.
// O texto vai pela entrada, com o tipo dito: em arquivo solto, o node --check deixa passar erro de escrita em módulo.
test('arquivos das telas: sem erro de escrita e com tudo o que importam', () => {
  const pasta = new URL('../app/', import.meta.url), nomes = readdirSync(pasta).filter(f => f.endsWith('.js')), txt = Object.fromEntries(nomes.map(f => [f, readFileSync(new URL(f, pasta), 'utf8')]));
  const exporta = f => new Set([...txt[f].matchAll(/^export (?:async )?(?:const|let|function|class) ([^=;(\n]+?)(?=\s*(?:=|\(|\{|extends|;|$))/gm)].flatMap(m => m[1].split(',')).concat([...txt[f].matchAll(/export (?:const|let) [^\n]*?; ?export (?:const|let) (\w+)/g)].map(m => m[1]), [...txt[f].matchAll(/export \{([^}]+)\}/g)].flatMap(m => m[1].split(',').map(x => x.trim().split(' as ').at(-1)))).map(x => x.trim()));
  for (const f of nomes) { execFileSync(process.execPath, ['--check', '--input-type=module', '-'], { input:txt[f], stdio:'pipe' }); for (const [, l, de] of txt[f].matchAll(/import \{([^}]+)\} from '\.\/([\w-]+\.js)'/g)) { const tem = exporta(de); for (const n of l.split(',').map(x => x.trim().split(' as ')[0]).filter(Boolean)) assert.ok(tem.has(n), `${f} importa ${n}, que não existe em ${de}`); } }
});
test('todos os arquivos do app estão na lista do modo sem internet', async () => {
  const sw = readFileSync(new URL('../app/sw.js', import.meta.url), 'utf8'); for (const f of readdirSync(new URL('../app/', import.meta.url))) if (/\.(js|css)$/.test(f) && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f);
  // Tudo o que está na lista existe: um arquivo a menos derruba a instalação da versão nova.
  for (const [, f] of sw.matchAll(/'([\w/.-]+\.(?:js|css|html|png|webmanifest))'/g)) assert.ok(readFileSync(new URL('../app/'+f, import.meta.url)).length, f);
});

test('sessão com séries tradicionais e duplas segue a ordem certa', () => {
  const T = [{ ex:['supreto'], desc:120 }, { ex:['puxada','cross'], desc:60 }, { ex:['leg','stiff','lateral'], desc:90, dv:-1 }], l = [];
  for (let i = 0; ; i++) { const p = R.posicao(fazer(i, T, 3), T, 3); if (p.fim) { assert.equal(p.total, 3 + 6 + 6); break; } l.push(`${p.t}${p.v}${p.l}`); }
  assert.deepEqual(l, ['000','010','020','100','101','110','111','120','121','200','201','202','210','211','212']);
});
test('aparelho ocupado: o bloco é feito um exercício de cada vez, e nenhuma série some', () => {
  const T = [{ ex:['stiff','prancha'], desc:60 }, { ex:['leg'], desc:90 }], total = 9;
  // Desde o começo, com o segundo exercício na frente; e no meio do bloco, seguindo com o da vez ou com o outro.
  assert.equal(ordem(fazer(9, T, 3, { 0:1 })), '01 01 01 00 00 00 10 10 10');
  const meio = fazer(3, T, 3); assert.equal(ordem(meio), '00 01 00');
  assert.equal(ordem(fazer(9, T, 3, { 0:1 }, meio)), '00 01 00 01 01 00 10 10 10'); assert.equal(ordem(fazer(9, T, 3, { 0:0 }, meio)), '00 01 00 00 01 01 10 10 10');
  // Voltar a alternar depois de três séries do mesmo: termina o que falta, sem repetir nem pular.
  assert.equal(ordem(fazer(9, T, 3, {}, fazer(3, T, 3, { 0:1 }))), '01 01 01 00 00 00 10 10 10'); assert.equal(ordem(fazer(9, T, 3, {}, fazer(2, T, 3, { 0:0 }))), '00 00 01 01 00 01 10 10 10');
  for (const s of [{}, { 0:0 }, { 0:1 }]) for (let n = 0; n <= total; n++) for (const s2 of [{}, { 0:0 }, { 0:1 }]) { const l = fazer(20, T, 3, s2, fazer(n, T, 3, s)); assert.equal(l.length, total); for (const [k, q] of [['00',3],['01',3],['10',3]]) assert.equal(l.filter(x => `${x.t}${x.l}` === k).length, q); assert.ok(R.posicao(l, T, 3, s2).fim); }
  assert.deepEqual(R.posicao(fazer(4, T, 3, { 0:0 }), T, 3, { 0:0 }), { fim:false, total, t:0, v:1, l:1, de:3 }, 'a série mostrada é a do exercício, não a da volta');
});
test('descanso: no fim da volta, depois de cada série quando é um de cada vez, e nunca por uma volta toda pulada', () => {
  const T = [{ ex:['stiff','prancha'], desc:60 }, { ex:['leg'], desc:90 }], pede = (n, sep, pulou) => { const l = fazer(n, T, 3, sep, [], pulou), p = R.posicao(l.slice(0, -1), T, 3, sep); return R.pedeDescanso(l, p, R.posicao(l, T, 3, sep), sep); };
  assert.deepEqual([1,2,3,4,5,6,7,8].map(n => pede(n, {}, [])), [false,true,false,true,false,true,true,true]);
  assert.deepEqual([1,2,3,4,5,6,7].map(n => pede(n, { 0:0 }, [])), Array(7).fill(true));
  assert.equal(pede(2, {}, [0,1]), false, 'pulou os dois'); assert.equal(pede(2, {}, [1]), true, 'fez o primeiro e pulou o segundo'); assert.equal(pede(2, {}, [0]), true, 'pulou o primeiro e fez o segundo');
  assert.equal(pede(7, {}, [6]), false, 'pulou a série de um exercício só'); assert.equal(pede(2, { 0:0 }, [1]), false, 'um de cada vez, pulou'); assert.equal(pede(1, {}, [0]), false, 'pulou o primeiro do par');
  // Duas séries só do primeiro e volta a alternar: pular a primeira do segundo não descansa de novo; fazer, sim.
  const log = fazer(2, T, 3, { 0:0 }), p = R.posicao(log, T, 3), depois = reps => { const l = [...log, { t:p.t, l:p.l, reps }]; return R.pedeDescanso(l, p, R.posicao(l, T, 3)); }; assert.deepEqual([p.l, p.v, depois(0), depois(8)], [1, 0, false, true]);
});

test('peso dos exercícios: anotar é opção, começa desligado e não apaga o que já foi anotado', () => {
  const liga = faz(op('anotar_carga', { anotar:true })), on = liga.c; assert.equal(base().carga, false); assert.equal(on.carga, true); assert.equal(N.arrumar({ carga:'sim' }).carga, false);
  assert.deepEqual(liga.mudou, [{ onde:'Anotar o peso dos exercícios', de:'desligado', para:'ligado' }]); assert.deepEqual(faz(op('anotar_carga', { anotar:false })).mudou, []);
  assert.equal(faz(op('original', { parte:'tudo' }), on).c.carga, true, 'voltar ao plano original não mexe nessa escolha');
  // Sem anotar: nem carga da última vez, nem ordem de subir. As repetições continuam, e o registro não muda.
  const t = [{ d:'2026-12-21', log:[12,12,12].map(reps => ({ ex:'supinc', kg:20, reps })) }], g = R.sugestao(t, 'supinc', false);
  assert.deepEqual([g.kg, g.sobe, g.reps, g.u.s.map(x => x.kg)], [null, false, 12, [null,null,null]]); assert.ok(t[0].log.every(x => x.kg === 20)); assert.equal(R.sugestao([], 'supinc', false).reps, 8);
  // Voltou a anotar depois de treinos sem peso: vale a última carga anotada, e não o campo vazio.
  const v = [...t, { d:'2026-12-28', log:[10,10].map(reps => ({ ex:'supinc', kg:null, reps })) }]; assert.deepEqual([R.sugestao(v, 'supinc').kg, R.sugestao(v, 'supinc').sobe, R.sugestao(v, 'supinc', false).reps], [22, true, 10]);
  assert.equal(R.ultimaVez(v, 'supinc').d, '2026-12-28'); assert.equal(R.ultimaVez(v, 'supinc', true).d, '2026-12-21'); assert.equal(R.ultimaVez(v.slice(1), 'supinc', true), null); assert.equal(R.sugestao(v.slice(1), 'supinc').reps, 10);
  // A prévia só fala em quilos para quem anota, ou quando é o salto que muda.
  const f = (c, p) => faz(op('repeticoes', { exercicio:'agacho', de:6, ate:8, ...p }), c).mudou.map(x => x.para).join(); assert.equal(f(base()), '6 a 8 repetições'); assert.match(f(on), /^6 a 8 repetições, sobe de [\d,]+ em [\d,]+ kg$/); assert.match(f(base(), { salto_kg:10 }), /sobe de 10 em 10 kg/);
});

// ---------- dados de versões antigas ----------
// Cópia gerada pelo código da raia-7, com pessoa e números inventados: tem prova, treino montado em trincas, exercício cadastrado,
// registros nas letras D e E e trocas de exercício.
const antiga = () => JSON.parse(readFileSync(new URL('./copia-raia7.json', import.meta.url), 'utf8')), DIA = '2026-12-28';
test('cópia da versão antiga abre inteira e entra no plano novo', () => {
  const x = antiga(), S = K.validar(x, DIA); for (const k of ['pesos','cinturas','treinos','corridas','dias','opc','backup','visto']) assert.deepEqual(S[k], x[k], k);
  assert.deepEqual(S.treinos.map(t => t.t), ['A','B','D','A','E']); const E = N.montar(S.cfg).EX; for (const t of S.treinos) for (const y of t.log) assert.ok(E[y.ex].n, y.ex);
  assert.deepEqual(S.cfg.dias, N.PADRAO.dias); assert.equal(S.cfg.inicio, I); assert.ok(!('prova' in S.cfg) && !('prog' in S.cfg)); assert.deepEqual([S.cfg.slots, S.cfg.faixa, S.cfg.desc], [{}, {}, {}]);
  // O que é da pessoa continua: perfil, comida, horários, tempos de corrida e exercício cadastrado.
  for (const k of ['perfil','plano','kcal','prot','refs','fora','itens','alim','pratos','sup','marca','volume','poupar','equip','ex']) assert.deepEqual(S.cfg[k], N.arrumar(x.cfg)[k], k); assert.equal(S.cfg.perfil.kg, x.cfg.perfil.kg); assert.deepEqual(S.cfg.fora, ['atum']);
  assert.equal(S.cfg.horas.treino, 750); assert.equal(S.cfg.horas.longao, 480, 'a longa passa para as 8h');
  // Salvar de novo e abrir de novo não muda nada.
  assert.deepEqual(K.validar(JSON.parse(JSON.stringify(S)), DIA), S);
});
test('cópias das primeiras versões, sem os ajustes juntos, também abrem', () => {
  const { cfg, hist, ...x } = antiga(); x.treinos = x.treinos.slice(0, 2); const S = K.validar({ ...x, prova:'2027-01-30', longo:0, plano:'mediana' }, DIA); assert.deepEqual([S.cfg.dias.g, S.cfg.plano, S.cfg.inicio], [0, 'mediana', I]); assert.ok(!('longo' in S) && !('prova' in S) && !('plano' in S));
});
test('quem abre pela primeira vez entra no plano novo, e cópia estragada é recusada', () => {
  const S = K.migrar(structuredClone(K.VAZIO), '2027-03-02'); assert.equal(S.cfg.inicio, '2027-03-01'); assert.deepEqual(S.hist, []);
  for (const x of [null, {}, { v:2 }, { v:1 }, { ...antiga(), treinos:'x' }, { ...antiga(), treinos:[{ ...antiga().treinos[0], t:'Z' }] }, { ...antiga(), treinos:[{ ...antiga().treinos[0], log:[{ ex:'nada', reps:1, kg:null }] }] }, { ...antiga(), pesos:[{ d:'<b>', kg:1 }] }]) assert.throws(() => K.validar(x, DIA));
  const z = K.validar({ ...antiga(), sinais:[{ d:'2027-01-01', sono:400, fc:'<b>', x:1, vs:'BALANCED' }, { d:'x' }, null], garmin:'x' }, DIA); assert.deepEqual([z.sinais, z.garmin], [[{ d:'2027-01-01', sono:400, vs:'BALANCED' }], null]);
});
test('todo exercício e toda letra que já existiram continuam no catálogo', () => {
  for (const e of 'agacho hack leg bulgaro stiff flexora pelvica panturr panturrleg supreto suphalt supinc supincmaq supmaq flexao cross voador rempeito serrote rembaixa puxada puxneutra barra desenv desenvmaq lateral latpolia face crucinv roscapol roscahal tricorda trifran prancha deadbug abpolia elevperna caixa goblet afundo extensora isoquad agmochila ponte desliza panturruni flexpes reminv pike latgarrafa ychao martelo rosmochila flexfech triban pranchalat'.split(' ')) assert.ok(B.EX[e], e);
  assert.deepEqual(N.LETRAS, ['A','B','C','D','E','F']);
});

// ---------- Garmin: respostas inventadas, com os campos da documentação oficial ----------
const ATIV = [
  { activityId:1, activityName:'Corrida "leve" [1]', activityType:{ typeId:1, typeKey:'running' }, startTimeLocal:'2027-01-11 19:02:10', distance:5021.4, duration:2230.5, movingDuration:2210.2, averageHR:143.4, maxHR:161 },
  { activityId:2, activityType:{ typeKey:'treadmill_running' }, startTimeLocal:'2027-01-13 19:00:00', distance:6010, duration:2400, movingDuration:0, averageHR:158, maxHR:176 },
  { activityId:3, activityType:{ typeKey:'strength_training' }, startTimeLocal:'2027-01-12 12:31:00', distance:0, duration:2640, averageHR:112, maxHR:140 },
  { activityId:4, activityType:{ typeKey:'walking' }, startTimeLocal:'2027-01-10 10:00:00', distance:3000, duration:2400 }, { activityId:5, activityType:{ typeKey:'running' }, startTimeLocal:'2027-01-09 10:00:00', distance:300, duration:100 } ];
const SONO = [{ calendarDate:'2027-01-12', sleepTimeSeconds:26400 }, { calendarDate:'2027-01-13', sleepTimeSeconds:18600 }], VFC = { userProfilePk:9, hrvSummaries:[{ calendarDate:'2027-01-13', weeklyAvg:45, lastNightAvg:38, status:'BALANCED', baseline:{ lowUpper:38, balancedLow:41, balancedUpper:60 } }] };
const RESUMO = { data:[{ calendarDate:'2027-01-12', heartRate:{ restingValue:53, maxValue:170 } }, { calendarDate:'2027-01-13', heartRate:{ restingValue:59 } }] };
test('Garmin: lê corridas, musculação, sono e coração do texto colado', () => {
  const txt = [ATIV, SONO, VFC, RESUMO].map(x => JSON.stringify(x)).join('\n'), g = G.lerGarmin(txt);
  assert.deepEqual(g.corridas.map(c => [c.d, c.km, c.seg, c.fc, c.fcmax]), [['2027-01-11',5.02,2210,143,161],['2027-01-13',6.01,2400,158,176]]); assert.deepEqual(g.forca.map(f => [f.d, f.fc, f.fim-f.ini]), [['2027-01-12',112,2640e3]]); assert.equal(g.atividades, 5); assert.equal(g.erro, null);
  assert.deepEqual(g.sinais, [{ d:'2027-01-12', sono:440, fc:53 }, { d:'2027-01-13', sono:310, vfc:38, vmin:41, vs:'BALANCED', fc:59 }]);
  // Com título entre as respostas, uma lista só, ou texto cortado no meio: aproveita o que veio inteiro.
  assert.equal(G.lerGarmin(`Atividades:\n${JSON.stringify(ATIV)}\nSono [ontem]:\n${JSON.stringify(SONO)}`).sinais.length, 2); assert.equal(G.lerGarmin(JSON.stringify({ a:[ATIV, SONO] })).corridas.length, 2);
  assert.equal(G.lerGarmin(JSON.stringify(ATIV).slice(0, 700)).corridas.length, 2, 'texto cortado'); assert.equal(G.lerGarmin(txt+txt).corridas.length, 2, 'colado duas vezes');
  // A mesma conferência do app Saúde: não duplica e só marca o que é novo.
  const r = G.cruzar(g, { corridas:[{ d:'2027-01-11', km:5, seg:2200 }], treinos:[] }, () => 'B'); assert.deepEqual(r.corridas.map(c => [c.d, c.marcar]), [['2027-01-13', true], ['2027-01-11', false]]); assert.deepEqual(r.treinos.map(t => [t.t, t.novo]), [['B', true]]);
});
test('Garmin: resposta vazia, de erro ou estranha não quebra nem inventa dado', () => {
  for (const t of ['', 'oi', '[', '{{{', '[]', '{}', 'null', '[1,2,"a"]', JSON.stringify([{ activityType:null, startTimeLocal:'x' }, { calendarDate:'<b>', sleepTimeSeconds:100 }, { calendarDate:'2027-01-01', sleepTimeSeconds:null }, { calendarDate:'2027-01-01', lastNightAvg:'9', heartRate:null }])]) { const g = G.lerGarmin(t); assert.deepEqual([g.corridas, g.forca, g.sinais], [[], [], []], t); }
  const meio = G.lerGarmin(`${JSON.stringify(ATIV)}\n{"status":429,"message":"Too Many Requests"}`); assert.deepEqual([meio.corridas.length, meio.falhas], [2, 1], 'erro no meio não some'); assert.equal(G.lerGarmin(JSON.stringify(VFC)+JSON.stringify(RESUMO)).falhas, 0);
  assert.equal(G.lerGarmin('{"status":401,"message":"Unauthorized"}').erro, 'chave'); assert.equal(G.lerGarmin('429 Too Many Requests').erro, 'limite');
  assert.deepEqual(G.juntarSinais([{ d:'2027-01-01', sono:400, fc:50 }], [{ d:'2027-01-01', sono:410 }, { d:'2026-12-31', fc:51 }]), [{ d:'2026-12-31', fc:51 }, { d:'2027-01-01', sono:410, fc:50 }]);
  assert.equal(G.juntarSinais([], Array.from({ length:90 }, (_, i) => ({ d:R.somaDias('2027-01-01', i), fc:50 }))).length, 60);
});
// ---------- a ponte e a busca automática ----------
// Troca o fetch pela lista de respostas, na ordem, e guarda o que foi pedido. Nada aqui fala com a Garmin nem com a Vercel.
const APP = 'https://l-vasconcelos.github.io', CHAVE = 'chave-inventada-1', ACESSO = 'acesso.inventado.1';
const comFetch = async (respostas, f) => { const real = globalThis.fetch, l = []; globalThis.fetch = async (u, o = {}) => { l.push({ u:String(u), ...o }); const r = respostas[l.length-1]; if (r instanceof Error) throw r; return new Response(r[1] ?? null, { status:r[0] }); }; try { return [await f(), l]; } finally { globalThis.fetch = real; } };
const naPonte = (corpo, origin = APP) => P.POST(new Request('https://ponte.test/api/buscar', { method:'POST', headers:origin ? { origin } : {}, body:typeof corpo === 'string' ? corpo : JSON.stringify(corpo) }));
const COMPLETA = [{ ...ATIV[0], ownerFullName:'Pessoa Inventada', startLatitude:-1.5, locationName:'Lugar Inventado', privacy:{ typeKey:'private' } }, ATIV[2], ATIV[3]];
test('ponte: troca a chave pelo acesso, busca e devolve só o que o app lê', async () => {
  const [r, l] = await comFetch([[200, ACESSO+'\n'], [200, JSON.stringify(COMPLETA)]], () => naPonte({ chave:CHAVE, desde:'2026-12-01' })), txt = await r.text(), x = JSON.parse(txt);
  assert.deepEqual([r.status, x.acesso, x.atividades.map(a => a.activityType)], [200, ACESSO, ['running','strength_training']]); assert.doesNotMatch(txt, /Inventad[ao] |Inventado"|-1\.5|private|walking|chave-inventada/); assert.deepEqual(Object.keys(x.atividades[0]).sort(), ['activityId','activityType','averageHR','distance','duration','maxHR','movingDuration','startTimeLocal']);
  assert.deepEqual(l.map(p => [p.method, p.u, p.headers.Authorization, p.redirect]), [['POST', 'https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token', 'ApiKey '+CHAVE, 'error'], ['GET', 'https://personal.connectapi.garmin.com/activitylist-service/activities/search/activities?start=0&limit=99&startDate=2026-12-01', 'Bearer '+ACESSO, 'error']]);
  assert.deepEqual([r.headers.get('access-control-allow-origin'), r.headers.get('cache-control'), r.headers.get('vary')], [APP, 'no-store', 'Origin']); assert.deepEqual(G.lerGarmin(txt).corridas.map(c => [c.d, c.km, c.seg, c.fc]), [['2027-01-11', 5.02, 2210, 143]], 'o leitor do app entende a resposta');
  // Com o acesso em dia, a chave nem é usada. Lista vazia é resposta, e não erro.
  const [q, m] = await comFetch([[200, '[]']], () => naPonte({ acesso:ACESSO, desde:'2026-12-01' })); assert.deepEqual([await q.json(), m.length, m[0].headers.Authorization], [{ atividades:[] }, 1, 'Bearer '+ACESSO]);
});
test('ponte: só atende o app, e recusa pedido malfeito sem falar com a Garmin', async () => {
  for (const o of ['https://outra.test', 'null', 'https://l-vasconcelos.github.io.outra.test', null]) { const [r, l] = await comFetch([], () => naPonte({ chave:CHAVE, desde:'2026-12-01' }, o)); assert.deepEqual([r.status, await r.text(), r.headers.get('access-control-allow-origin'), l.length], [403, '', null, 0], String(o)); }
  for (const p of ['', 'oi', 'null', '5', '[]', {}, { chave:CHAVE }, { desde:'2026-12-01' }, { chave:CHAVE, desde:'2026-12-01&limit=1' }, { chave:CHAVE, desde:['2026-12-01'] }, { chave:'curta', desde:'2026-12-01' }, { chave:'com espaço no meio', desde:'2026-12-01' }, { chave:'linha\r\nX: 1', desde:'2026-12-01' }, { chave:{ a:1 }, desde:'2026-12-01' }, { chave:'x'.repeat(9000), desde:'2026-12-01' }, 'x'.repeat(30000)]) { const [r, l] = await comFetch([], () => naPonte(p)); assert.deepEqual([r.status, await r.json(), l.length], [400, { erro:'pedido' }, 0], JSON.stringify(p).slice(0, 60)); }
  const o = P.OPTIONS(new Request('https://ponte.test', { method:'OPTIONS', headers:{ origin:APP } })); assert.deepEqual([o.status, o.headers.get('access-control-allow-origin'), o.headers.get('access-control-allow-methods')], [204, APP, 'POST']); assert.equal(P.OPTIONS(new Request('https://ponte.test', { method:'OPTIONS', headers:{ origin:'https://outra.test' } })).headers.get('access-control-allow-origin'), null);
  assert.deepEqual(Object.keys(P).sort(), ['OPTIONS','POST']);
});
test('ponte: cada recusa da Garmin vira um motivo, sem repetir chave nem acesso alheio', async () => {
  const casos = [[{ chave:CHAVE }, [[401]], 401, 'chave'], [{ chave:CHAVE }, [[403, '<html>challenge</html>']], 502, 'barrada'], [{ chave:CHAVE }, [[429]], 429, 'limite'], [{ chave:CHAVE }, [[500, CHAVE]], 502, 'garmin'], [{ chave:CHAVE }, [[200, '<html> </html>']], 502, 'garmin'], [{ chave:CHAVE }, [new Error('caiu '+CHAVE)], 502, 'garmin'],
    [{ acesso:ACESSO }, [[401]], 401, 'acesso'], [{ acesso:ACESSO }, [[403]], 502, 'barrada'], [{ acesso:ACESSO }, [[200, '{"error":"x","status":400}']], 502, 'garmin'], [{ acesso:ACESSO }, [[200, 'não é json']], 502, 'garmin']];
  for (const [p, respostas, status, erro] of casos) { const [r] = await comFetch(respostas, () => naPonte({ ...p, desde:'2026-12-01' })), nome = JSON.stringify([p, respostas]); assert.deepEqual([r.status, await r.json(), r.headers.get('access-control-allow-origin')], [status, { erro }, APP], nome); }
  // A troca deu certo e a busca não: o acesso volta junto, para a chave não ser usada de novo à toa.
  for (const [cod, erro] of [[429, 'limite'], [500, 'garmin'], [401, 'barrada']]) { const [r] = await comFetch([[200, ACESSO], [cod]], () => naPonte({ chave:CHAVE, desde:'2026-12-01' })); assert.deepEqual(await r.json(), { erro, acesso:ACESSO }); }
  const fonte = readFileSync(new URL('../ponte/api/buscar.js', import.meta.url), 'utf8'); assert.doesNotMatch(fonte, /console\.|process\.env|import /, 'não registra, não guarda, não depende de nada');
});
test('busca do app: usa o acesso enquanto vale, volta à chave quando ele cai, e entende cada falha', async () => {
  const ok = JSON.stringify({ atividades:[], acesso:'novo.acesso.1' }), pede = (liga, respostas) => comFetch(respostas, () => G.buscar(liga, '2026-12-01')), corpo = l => l.map(p => JSON.parse(p.body)), l1 = { chave:CHAVE, acesso:ACESSO, vence:Date.now()+1e6 };
  let [r, l] = await pede({ chave:CHAVE }, [[200, ok]]); assert.deepEqual([r.acesso, corpo(l)], ['novo.acesso.1', [{ chave:CHAVE, desde:'2026-12-01' }]]); assert.deepEqual([l[0].u, l[0].method, l[0].credentials], [G.PONTE, 'POST', 'omit']); assert.doesNotMatch(l[0].u, /chave|acesso/);
  [r, l] = await pede(l1, [[200, '{"atividades":[]}']]); assert.deepEqual([r, corpo(l)], [{ atividades:[] }, [{ acesso:ACESSO, desde:'2026-12-01' }]], 'a chave não sai do aparelho'); [r, l] = await pede({ ...l1, vence:Date.now()-1 }, [[200, ok]]); assert.ok(corpo(l)[0].chave, 'acesso vencido');
  [r, l] = await pede(l1, [[401, '{"erro":"acesso"}'], [200, ok]]); assert.deepEqual([r.acesso, corpo(l).map(x => Object.keys(x)[0])], ['novo.acesso.1', ['acesso','chave']]); [r, l] = await pede(l1, [[401, '{"erro":"acesso"}'], [401, '{"erro":"chave"}']]); assert.deepEqual([r.erro, l.length], ['chave', 2]);
  for (const [resp, erro] of [[[429, '{"erro":"limite"}'], 'limite'], [[502, '{"erro":"barrada"}'], 'barrada'], [[502, '{"erro":"garmin"}'], 'garmin'], [[500, '<html>'], 'garmin'], [[200, 'null'], 'garmin'], [[400, '{"erro":"pedido"}'], 'garmin'], [[200, '{}'], 'garmin'], [new TypeError('Load failed'), 'rede']]) assert.equal((await pede({ chave:CHAVE }, [resp]))[0].erro, erro, String(resp));
  assert.deepEqual([CHAVE, 'ey.J-_=+/', '', 'curta', 'com espaço', 'linha\n12345'].map(G.chaveCerta), [true, true, false, false, false, false]);
});
test('busca automática: entra o que não troca nada da pessoa, e o resto espera por ela', () => {
  const g = G.lerGarmin(JSON.stringify(ATIV)), c1 = g.corridas[0], c2 = g.corridas[1], w = g.forca[0], S = x => ({ corridas:[], treinos:[], ...x }), ve = (s, letra = () => 'B', certo = () => true) => { const { entra, duvida } = G.separar(G.cruzar(g, s, letra, false), certo), f = r => [...r.corridas.map(c => c.d.slice(-2)), ...r.treinos.map(t => (t.novo ? '' : 'fc')+t.t)].join(' '); return [f(entra), f(duvida)]; };
  assert.deepEqual(ve(S()), ['13 11 B', '']); assert.deepEqual(ve(S(), () => 'B', () => false), ['13 11', 'B'], 'treino fora do dia do plano'); assert.deepEqual(ve(S(), () => null), ['13 11', ''], 'semana completa');
  assert.deepEqual(ve(S({ corridas:[{ d:c1.d, km:5, seg:2200 }] })), ['13 B', '11'], 'corrida digitada só troca com a pessoa'); assert.deepEqual(ve(S({ corridas:[c1, c2].map(c => ({ ...c })) })), ['B', ''], 'o que já entrou não entra de novo');
  // O que começou antes de ligar a Garmin só entra com o sim dela, mesmo que seja do próprio dia.
  const antigo = G.separar(G.cruzar(g, S(), () => 'B', false), () => true, c2.ini); assert.deepEqual(G.separar(G.cruzar(g, S(), () => 'B', false), () => true, c2.ini + 1).entra, { corridas:[], treinos:[] }); assert.deepEqual([antigo.entra.corridas.map(c => c.d), antigo.entra.treinos, antigo.duvida.corridas.map(c => c.d), antigo.duvida.treinos.length], [['2027-01-13'], [], ['2027-01-11'], 1]);
  // Do relógio: a mesma corrida corrigida lá, ou uma mais longa no mesmo dia, troca sozinha. Uma mais curta, não.
  assert.deepEqual(ve(S({ corridas:[{ ...c1, km:4.5 }] })), ['13 11 B', '']); assert.deepEqual(ve(S({ corridas:[{ ...c1, ini:c1.ini-36e5, km:3 }] })), ['13 11 B', '']); assert.deepEqual(ve(S({ corridas:[{ ...c1, ini:c1.ini-36e5, km:9 }] })), ['13 B', '']);
  // Treino marcado no app ganha os batimentos, e com ele ainda aberto a atividade espera, para não virar dois.
  assert.deepEqual(ve(S({ treinos:[{ id:1, d:w.d, t:'A', ini:w.ini+6e4, fim:w.fim-6e4, log:[] }] })), ['13 11 fcA', '']); const aberto = S({ sessao:{ t:'B', ini:w.ini+6e4, log:[] } }); assert.deepEqual(ve(aberto), ['13 11', '']); assert.deepEqual(G.cruzar(g, aberto, () => 'B').fora, [{ d:w.d, por:'aberto' }]);
  // Começo falso no relógio: os batimentos vêm da atividade que cobre o treino.
  const dois = { ...g, corridas:[], forca:[{ ...w, ini:w.ini-12e4, fim:w.ini-6e4, fc:80, fcmax:90 }, w] }; assert.equal(G.cruzar(dois, S({ treinos:[{ id:1, d:w.d, t:'A', ini:w.ini-9e4, fim:w.fim, log:[] }] }), () => 'B').treinos[0].fc, 112);
});
test('o que a pessoa apagou, corrigiu ou não quis não volta sozinho', () => {
  const agora = Date.now(), d = R.iso(new Date(agora)), run = (h, km, seg = 1800) => ({ d, ini:agora-h*36e5, km, seg, fc:null, fcmax:null }), S = { corridas:[], treinos:[] }, lido = { corridas:[run(5, 7), run(2, 3)], forca:[{ d, ini:agora-9*36e5, fim:agora-8*36e5, fc:110, fcmax:130 }], sinais:[] }, ve = todas => { const r = G.cruzar(lido, S, () => 'A', todas); return [r.corridas.map(c => [c.km, c.marcar]), r.treinos.map(t => [t.t, !!t.tirada])]; };
  G.tirar(S, 'c', run(5, 7)); assert.deepEqual(ve(false), [[[3, true]], [['A', false]]], 'a outra corrida do dia entra'); assert.deepEqual(ve(true), [[[7, false]], [['A', false]]], 'ao colar, ela aparece desmarcada'); G.tirar(S, 'c', run(5, 7)); assert.equal(S.tirados.length, 1);
  G.tirar(S, 't', { ini:agora-10*36e5, fim:agora-7.5*36e5 }); assert.deepEqual(ve(false)[1], []); G.tirar(S, 't', { ini:agora-9*36e5, fim:agora-8*36e5 }); assert.equal(S.tirados.length, 2, 'já estava coberto'); assert.equal(G.tirou(S, 'c', run(9, 5)), false, 'treino apagado não esconde uma corrida da mesma hora'); G.tirar(S, 'c', undefined); G.tirar(S, 'c', { d, km:5, seg:1800 }); assert.equal(S.tirados.length, 2, 'corrida digitada não tem horário');
  S.tirados.unshift(['c', 1, 2]); G.tirar(S, 'c', run(2, 3)); assert.equal(S.tirados.length, 3, 'os muito antigos saem'); for (let i = 0; i < 80; i++) G.tirar(S, 't', { ini:agora+i*1e3, fim:agora+i*1e3+1 }); assert.equal(S.tirados.length, 60);
  // Guardado e aberto de novo: só entra o que tem o formato certo.
  assert.deepEqual(K.inteiro({ tirados:[['c?', 1, 2], ['t?', 1, 2], ['z?', 1, 2]] }).tirados, [['c?', 1, 2], ['t?', 1, 2]]);
  assert.deepEqual(K.inteiro({ tirados:[['c', 1, 2], ['x', 1, 2], ['t', '1', 2], [1, 2], null, 'a'], limpo:'x' }).tirados, [['c', 1, 2]]); assert.deepEqual([K.inteiro({}).tirados, K.inteiro({ limpo:'x' }).limpo, K.inteiro({ limpo:5, tirados:5 }).limpo], [[], null, 5]); assert.deepEqual(K.validar({ ...antiga(), tirados:[['c', 1, 2]], limpo:7 }, DIA).tirados, [['c', 1, 2]]);
});
test('apagou um registro: o resto daquele dia só entra com o sim da pessoa, e o que ela fizer depois volta a contar', () => {
  const g = G.lerGarmin(JSON.stringify(ATIV)), w = g.forca[0], c = g.corridas[0], ve = S => { const { entra, duvida } = G.separar(G.cruzar(g, S, () => 'B', false), () => true), f = r => [...r.corridas.map(x => x.d.slice(-2)), ...r.treinos.map(t => t.t)].join(' '); return [f(entra), f(duvida)]; }, real = Date.now;
  // Séries anotadas no app às 20h, de um treino que o relógio marcou ao meio-dia: o horário não bate, e mesmo assim ele não volta sozinho.
  const t = { id:5, d:w.d, t:'B', ini:w.ini+8*36e5, fim:w.ini+8.5*36e5, log:[] }, S = { corridas:[], treinos:[] }; try { Date.now = () => new Date(2027, 0, 14, 9).getTime(); G.tirar(S, 't', t); G.tirar(S, 't?', G.ateAgora(t.d)); assert.deepEqual(ve(S), ['13 11', 'B']); G.tirar(S, 't', G.ateAgora(t.d)); assert.deepEqual(ve(S), ['13 11', ''], 'disse não: vale para o dia todo');
    // Corrida digitada apagada: a do relógio continua esperando, como já estava.
    const D = { corridas:[], treinos:[], tirados:[] }; G.tirar(D, 'c', { d:c.d, km:5, seg:2200 }); G.tirar(D, 'c?', G.ateAgora(c.d)); assert.deepEqual(ve(D), ['13 B', '11']); assert.deepEqual(G.cruzar(g, D, () => null, false).corridas.map(x => x.marcar), [true, false], 'e vem desmarcada');
    // Duas no mesmo dia, e ela não quis a maior: a menor não aparece no lugar.
    const dois = { ...g, forca:[], corridas:[c, { ...c, ini:c.ini+72e5, km:1.2, seg:500 }] }, N = { corridas:[{ d:c.d, km:5, seg:2200 }], treinos:[] }; assert.deepEqual(G.cruzar(dois, N, () => null, false).corridas.map(x => x.km), [c.km]); G.tirar(N, 'c', G.ateAgora(c.d)); assert.deepEqual(G.cruzar(dois, N, () => null, false).corridas, []);
    assert.deepEqual(G.ateAgora('2027-01-12'), { ini:new Date(2027, 0, 12).getTime(), fim:new Date(2027, 0, 13).getTime() }); assert.equal(G.ateAgora('2027-01-14').fim, Date.now(), 'hoje, só até agora');
  } finally { Date.now = real; }
});
test('depois de apagar sono e coração, os batimentos de antes não voltam em outra busca', () => {
  const g = G.lerGarmin([ATIV, SONO].map(x => JSON.stringify(x)).join('\n')), corte = new Date(2027, 0, 12, 13, 0).getTime(), x = G.semLimpos(g, corte); assert.equal(G.semLimpos(g, null), g);
  assert.deepEqual([x.corridas.map(c => c.fc), x.forca.map(f => f.fc), x.sinais.map(s => s.d)], [[null, 158], [null], ['2027-01-13']]);
  const sem = K.semCoracao({ corridas:g.corridas.map(c => ({ ...c })), treinos:[] }); assert.deepEqual(G.cruzar(x, sem, () => null, false).corridas.map(c => c.d), ['2027-01-13'], 'só a corrida de depois ganha batimentos');
});
// Na versão anterior, 60 mil colchetes levavam perto de um minuto, com a tela parada.
test('texto colado quebrado e enorme não trava, e o que veio inteiro no meio dele entra', () => {
  const t0 = performance.now(); for (const x of ['['.repeat(6e4), '{"a":"b" "c} '.repeat(5e3), '[[[[[[[[x]]]]]]]] '.repeat(3e3), `D|${'a'.repeat(1e5)} 12:30|x|1|y`]) { assert.equal(G.lerGarmin(x).atividades, 0); }
  assert.ok(performance.now()-t0 < 5000, `demorou ${Math.round(performance.now()-t0)} ms`);
  for (const lixo of ['[nota '.repeat(20), '['.repeat(200), '{"a":[1,', 'anote [isto] e {aquilo} "']) assert.equal(G.lerGarmin(lixo+JSON.stringify(ATIV)+lixo).corridas.length, 2, lixo.slice(0, 20));
});
test('apagar: batimentos saem de corridas e treinos, e os números da dieta saem do histórico', () => {
  const S = { sinais:[{ d:'2027-01-12', fc:53 }], corridas:[{ d:'2027-01-11', km:5, seg:2200, ini:1, fc:143, fcmax:161 }, { d:'2027-01-12', km:4, seg:1800 }], treinos:[{ id:1, d:'2027-01-12', t:'B', ini:1, fim:2, log:[{ ex:'supino', kg:40, reps:8 }], fc:112, fcmax:130 }] };
  assert.deepEqual(K.semCoracao(S), { sinais:[], corridas:[{ d:'2027-01-11', km:5, seg:2200, ini:1 }, { d:'2027-01-12', km:4, seg:1800 }], treinos:[{ id:1, d:'2027-01-12', t:'B', ini:1, fim:2, log:[{ ex:'supino', kg:40, reps:8 }] }] });
  assert.deepEqual(K.semCoracao({ prova:'2027-01-01', corridas:null }), { prova:'2027-01-01', corridas:null, sinais:[] }, 'cópia das primeiras versões');
  const antes = { ...base(), perfil:{ kg:82 }, kcal:-100, prot:164 }, sem = { ...base(), perfil:null }, h = (txt, x = antes) => ({ d:'2027-01-12', txt, antes:x });
  const l = K.semPerfil([h('Seus dados', sem), h('Proteína: 164 g por 180 g'), h('Calorias: 2.230, 2.520, 2.710 kcal por 2.130, 2.420, 2.610 kcal'), h('Prato novo: não tinha por Meu prato: frango 150 g, arroz 120 g'), h('Troca de exercício: Agachamento livre por Leg press', sem), h('Dieta apertada')], 'Seus dados');
  assert.deepEqual(l.map(x => x.txt), ['Proteína', 'Calorias', 'Prato novo', 'Troca de exercício: Agachamento livre por Leg press', 'Dieta apertada']); assert.ok(l.every(x => !x.antes.perfil && !x.antes.kcal && !x.antes.prot)); assert.equal(l[3].antes, sem);
  assert.deepEqual(K.semPerfil([{}, { d:'2027-01-12', antes:sem }], 'Seus dados'), [{ d:'2027-01-12', txt:'', antes:sem }], 'registro incompleto não impede de apagar');
});
test('sinais do corpo: um mantém, dois aliviam, três pedem descanso, e sem dado nada muda', () => {
  const dias = Array.from({ length:10 }, (_, i) => ({ d:R.somaDias('2027-01-03', i), fc:53 })), h = '2027-01-13', z = x => R.sinais([...dias, { d:h, ...x }], h);
  assert.equal(R.sinais([], h), null); assert.equal(R.sinais(dias, h), null, 'dado de ontem não vale para hoje'); assert.equal(R.sinais([{ d:h }], h), null);
  assert.deepEqual([z({ sono:440, fc:53, vfc:48, vmin:41, vs:'BALANCED' }), z({ sono:310, fc:53 }), z({ sono:310, fc:59 }), z({ sono:310, fc:59, vfc:38, vmin:41 }), z({ vs:'LOW', vfc:30 })].map(x => x.n), [0,1,2,3,1]);
  assert.equal(z({ sono:360, fc:57 }).n, 0, 'no limite não conta'); assert.equal(R.sinais([{ d:'2027-01-12', fc:50 }, { d:h, fc:70 }], h).n, 0, 'com menos de 5 dias ainda não há normal');
  const q = R.aliviar(R.agenda(h, I).corrida); assert.deepEqual([q.n, q.km, q.r, q.aliviada], ['Corrida leve', 4, 'leve', true]); const l = R.agenda('2027-01-11', I).corrida; assert.deepEqual([l.km, R.aliviar(l).km, R.aliviar(l).tipo], [7, 4, 'l']); const x = R.agenda('2027-01-29', I).corrida; assert.deepEqual([x.km, R.aliviar(x).km, R.aliviar(x).n], [5, 4, 'Corrida coringa']); const curta = R.agenda('2027-01-08', I).corrida; assert.equal(R.aliviar(curta), curta, 'quem já tem 4 km fica igual'); assert.equal(R.aliviar(null), null);
});
test('evolução: fôlego com o mesmo batimento e carga do começo ao fim', () => {
  const c = (d, km, seg, fc) => ({ d, km, seg, fc }), f = R.folego([c('2027-01-04',5,2250,150), c('2027-01-06',6,2000,165), c('2027-01-11',5,2200,150), c('2027-01-18',5,2200,140), c('2027-01-19',5,2200)], 410); assert.equal(f.bpm, 150); assert.deepEqual(f.pts.map(p => p.y), [450, 440, 411]); assert.equal(R.folego([c('2027-01-04',5,2250,150)], 410), null);
  const t = (d, kg) => ({ d, log:[{ ex:'agacho', kg, reps:6 }, { ex:'agacho', kg:kg-5, reps:6 }] }); assert.deepEqual(R.cargas([t('2026-10-01', 40), t('2027-01-07', 70), t('2027-01-14', 75), t('2027-01-21', 80)], ['agacho','leg'], '2027-01-22'), [{ e:'agacho', a:70, b:80 }]);
});
test('publicação: ações presas ao código conferido, e a página só fala com a ponte da Garmin', () => {
  const ler = f => readFileSync(new URL('../'+f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), usos = [...ler('.github/workflows/publicar.yml').matchAll(/uses: *(\S+)/g)].map(m => m[1]);
  assert.equal(usos.length, 5); for (const u of usos) assert.match(u, /^actions\/[\w-]+@[0-9a-f]{40}$/);
  const p = Object.fromEntries(/Content-Security-Policy" content="([^"]+)"/.exec(ler('app/index.html'))[1].split(';').map(x => x.trim().split(' ')).map(([k, ...v]) => [k, v.join(' ')]));
  assert.deepEqual([p['default-src'], p['script-src'], p['connect-src'], p['img-src'], p['font-src'], p['object-src'], p['frame-src'], p['base-uri'], p['form-action']], ["'self'", "'self'", `'self' ${new URL(G.PONTE).origin}`, "'self' data:", 'https://fonts.gstatic.com', "'none'", "'none'", "'none'", "'none'"]);
  assert.equal(new URL(G.PONTE).pathname, '/api/buscar'); assert.match(ler('ponte/api/buscar.js'), /const APP = 'https:\/\/l-vasconcelos\.github\.io'/);
});
test('nome novo em todo lugar que a pessoa vê, chaves antigas no armazenamento', () => {
  const ler = f => readFileSync(new URL('../app/'+f, import.meta.url), 'utf8'), m = JSON.parse(ler('manifest.webmanifest')); assert.deepEqual([m.name, m.short_name], ['Treino Híbrido', 'Híbrido']);
  assert.match(ler('index.html'), /<title>Treino Híbrido<\/title>[\s\S]*apple-mobile-web-app-title" content="Híbrido"/); assert.match(ler('telas.js'), /'raia\.v1'/);
  for (const f of readdirSync(new URL('../app/', import.meta.url)).filter(f => /\.(js|html|css|webmanifest)$/.test(f))) assert.ok(!/Raia/.test(ler(f)), `nome antigo em ${f}`);
});

// ---------- pedidos sobre a semana, escritos do jeito da pessoa ----------
// As frases e o que cada uma faz ficam em frases.mjs. Frase nova que falhar entra lá.
const plano0 = () => N.arrumar({ inicio:I }), fz = (o, c = plano0()) => faz(o, c), TERCA = '2026-12-29', SESSOES = ['A','B','C','D','E','l','q','x','g'], le = (t, c = plano0(), a = null) => W.lerSemana(t, c, TERCA, a), pede = (t, c = plano0(), a = null) => W.lerPedido(t, c, TERCA, a);
const difere = (a, b) => SESSOES.filter(k => a[k] !== b[k]).map(k => b[k] === null ? `${k}-` : a[k] === null ? `${k}+${b[k]}` : `${k}>${b[k]}`).join(' ');
const efeito = (t, c = plano0(), a = null) => {
  const r = le(t, c, a), l = []; if (!r) return '-'; if (r.desfazer) return 'desfazer'; if (r.abre) return r.abre + (r.prox ? ' 1' : ''); if (r.resposta) return '='; if (r.pergunta) return '?';
  const p = A.propor(c, r.ops, TERCA), n = p.c, S = difere(c.dias, n.dias), km = Object.entries(n.km).map(([k, e]) => `km:${k}${e.km}${e.ate ? '-'+e.ate : ''}`).join(' '); if (!p.mudou.length) return 'já'; assert.deepEqual(N.arrumar(JSON.parse(JSON.stringify(n))), n, `${t}: guarda e lê igual`);
  if (S) l.push('S '+S); for (const s of Object.keys(n.sem).sort()) { const d = difere(N.diasDaSemana(c, s), N.diasDaSemana(n, s)), q = Object.entries(n.sem[s].km || {}).map(([k, v]) => `km:${k}${v}`).join(' '); if (d || q) l.push([{ '2026-12-28':'0', '2027-01-04':'1' }[s], d, q].filter(Boolean).join(' ')); }
  if (km) l.push('S '+km); if (n.volume !== c.volume) l.push('vol'+n.volume); return l.join(' ') || 'nada';
};
test('pedidos: cada frase faz o que está na lista', () => assert.deepEqual(FRASES.map(([t, r]) => [t, efeito(t), r]).filter(x => x[1] !== x[2]).map(([t, veio, certo]) => `${t}: esperado ${certo}, veio ${veio}`), []));
test('pedidos: quem tem cinco dias, dois, nenhum, ou saiu de uma corrida', () => {
  const cinco = fz(op('dias', { dias:{ D:3, E:5 } })).c, dois = fz(op('dias', { dias:{ A:null } })).c, zero = fz(op('dias', { dias:{ A:null, B:null, C:null } })).c, menos = fz(op('dias', { dias:{ x:null, q:null } })).c;
  for (const [t, c, r] of [['mais um treino', cinco, '='], ['menos um treino', cinco, 'S E-'], ['quero treinar 3 dias', cinco, 'S D- E-'], ['mais um treino', dois, 'S A+1'], ['voltar a corrida de quarta', menos, 'S q+3'], ['cadê a corrida de quarta', menos, 'S q+3'], ['cadê o tiro?', menos, 'S q+3'], ['quero todos os treinos', cinco, '-']]) assert.equal(efeito(t, c), r, t);
  assert.equal(efeito('quero treinar 3 dias', zero).match(/[ABC]\+/g).length, 3); assert.match(efeito('mais uma corrida', menos), /^S q\+/);
  // Saiu só desta semana: volta só nela.
  const s = fz(op('dias', { dias:{ x:null }, semana:'2026-12-28' })).c; for (const t of ['cadê a corrida de sexta', 'volta a coringa']) assert.deepEqual(fz(le(t, s).ops, s).c, plano0(), t);
});
test('pedidos: a resposta diz a coisa certa', () => {
  for (const [t, r] of [['cadê a corrida de amanhã', /^Quarta, 30\/12: corrida forte, 4 km com 6 tiros de 1 min\.$/], ['tem corrida no fim de semana?', /^Sábado, 02\/01: corrida longa, 8 km\. Domingo, 03\/01: descanso\.$/], ['quando é o longo', /^Sábado, 02\/01: corrida longa, 8 km\.$/], ['quantos km dá a semana toda', /^São 19 km nesta semana: corrida leve de 7, corrida forte de 4 e corrida longa de 8\. A coringa, opcional, soma 4\.$/], ['o D é de que?', /^Musculação D: bíceps.* Hoje não está na sua semana\.$/],
    ['ontem não fui', /qualquer dia até domingo/], ['inverter segunda e quinta só essa semana', /^Segunda já passou nesta semana/], ['põe o treino D na segunda', /^Segunda, 04\/01 já tem musculação A\./], ['tira a leve só dessa vez', /^A corrida leve desta semana já passou\.$/], ['quero superiores na segunda', /musculação A/]]) assert.match(le(t).resposta, r, t);
  // Trocar por outra uma sessão que já passou: só a nova entra, e a pessoa fica sabendo. O que saiu não volta para um dia que já foi.
  assert.equal(le('essa semana o D na sexta no lugar do A').nota, 'A musculação A desta semana já passou.'); const s = fz(op('dias', { dias:{ B:5 }, semana:'2026-12-28' })).c; assert.match(W.lerSemana('cadê o treino de terça essa semana', s, '2027-01-03').resposta, /^Terça, 29\/12: descanso\.$/);
});
test('pedidos: só nesta semana ou toda semana, e a pessoa troca na prévia', () => {
  const s = le('tira a corrida de sexta'); assert.deepEqual([s.alcance, s.seg, s.troca], ['semana', '2026-12-28', true]); assert.equal(efeito('tira a corrida de sexta', plano0(), 'sempre'), 'S x-'); assert.equal(efeito('mais um treino', plano0(), 'semana'), '0 D+5'); assert.equal(efeito('leve de 6 km', plano0(), 'semana'), '1 km:l6');
  for (const t of ['não vou treinar amanhã', 'essa semana quero mais um treino', 'semana que vem quero só corrida', 'não quero mais correr na sexta']) assert.equal(le(t).troca, false, t); assert.equal(le('na segunda não posso treinar').seg, '2027-01-04', 'segunda já passou, então é a da semana que vem');
});
test('pedidos: dois na mesma frase, e o que é de outro assunto segue para o leitor certo', () => {
  assert.equal(efeito('tira a coringa e aumenta a leve para 8 km'), 'S x- S km:l8'); assert.match(le('mais um dia de musculação e mais um de corrida').nota, /Entendi só uma parte/); assert.match(le('na próxima semana tira a leve e põe o D na segunda').nota, /Segunda, 04\/01 já tem musculação A/);
  for (const [t, o] of [['sou alérgico a ovo e quero mais um treino', 'nao_como'], ['só tenho 30 minutos e quero treinar 4 vezes por semana', 'tempo'], ['meu joelho dói, não vou correr amanhã', 'poupar'], ['quero treinar 4 dias de 30 minutos', 'tempo']]) { const r = pede(t); assert.ok(r.ops.some(x => x.op === 'dias'), t); assert.ok(r.ops.some(x => x.op === o), t); }
  for (const t of ['estou cansada de peixe, sou alérgica', 'dor no joelho', 'não gosto de atum']) assert.equal(le(t), null, t);
  // Quem não entende mostra o que há no dia ou no treino citado.
  const a = W.ajudar('quinta tenho dentista', plano0(), TERCA); assert.deepEqual([a.nota, a.opcoes.map(o => o.r)], ['Quinta, 31/12: musculação C.', ['Mudar a musculação C de dia', 'Tirar só desta vez', 'Tirar de toda semana', 'Deixar como está']]); assert.equal(le(a.opcoes[0].pede).pergunta, 'Passar a musculação C para qual dia?');
  const v = W.ajudar('domingo é aniversário', plano0(), TERCA); assert.deepEqual(v.opcoes.filter(o => o.pede).map(o => efeito(o.pede)), ['0 D+0', '0 x>0']); for (const o of W.ajudar('o treino D é bom', plano0(), TERCA).opcoes.filter(o => o.pede)) assert.match(efeito(o.pede), /^[S0] D\+5$/); for (const t of ['bom dia', 'comi pouco hoje no jantar']) assert.equal(W.ajudar(t, plano0(), TERCA), null, t);
});
// Dor e alergia no meio de um pedido: em qualquer saída, e nas duas ordens, a pessoa recebe o recado e o pedido continua valendo.
const DOR = /Sobre a dor: pare o que causa a dor.*médico ou fisioterapeuta\./, ALERGIA = /Não reconheci o alimento da alergia.*Marque em Ajustar/, PARTE = /Entendi só uma parte/, aplica = r => A.executar(plano0(), r?.ops || [], TERCA);
test('dor em parte que o app não adapta: o aviso acompanha toda saída', () => {
  for (const t of ['estou com dor no pé, não vou correr amanhã', 'machuquei o pé, quero descansar amanhã', 'machuquei o pé não vou correr essa semana', 'dor no pé, quero descansar mais', 'dor no pé, cadê a corrida de amanhã', 'dor no pé, quero treinar de manhã', 'dor no pé, desfaz', 'estou com dor na canela, sou alérgica a ovo', 'sou alérgica a ovo, estou com dor na canela, quero descansar mais', 'dor na canela, não gosto de atum', 'dor no pé, longo de 40 km', 'dor na canela, alergia a pimenta', 'essa dor no pé não me deixa correr amanhã']) assert.match(pede(t).fala, DOR, t);
  for (const t of ['não vou correr amanhã', 'dor no joelho, não vou correr amanhã']) assert.doesNotMatch(pede(t).fala, DOR, t); assert.ok(pede('minha canela dói').dor); assert.match(pede('dor no pé faz 3 dias não consigo correr').fala, PARTE);
  // Quem se machucou não ganha foco nem troca no que dói.
  for (const t of ['quero mais um treino e machuquei a coxa', 'minha canela está doendo e hoje não consigo treinar', 'minha canela dói, não consigo nem andar']) assert.ok(!(pede(t).ops || []).some(o => ['foco','trocar_exercicio'].includes(o.op)), t);
  assert.deepEqual([efeito('não vou correr essa semana e machuquei a coxa'), efeito('quero mais um treino e machuquei a coxa')], ['0 q- x- g-', 'S D+5']);
});
test('dor e alergia nunca se perdem quando vêm com um pedido de treino', () => {
  const SAUDE = [['meu joelho dói', c => c.poupar.includes('joelho')], ['estou com dor no joelho', c => c.poupar.includes('joelho')], ['continuo com dor no ombro', c => c.poupar.includes('ombro')], ['sou alérgico a ovo', c => c.fora.includes('ovo')], ['não posso comer amendoim, tenho alergia', c => ['amendoim','castanha'].every(a => c.fora.includes(a))]];
  const semana = c => [c.dias, c.sem, c.km];
  for (const p of ['quero mais um treino', 'não vou treinar amanhã', 'hoje não consigo treinar', 'tira a corrida de sexta', 'semana que vem quero só corrida', 'longo de 9 km', 'vou viajar semana que vem', 'está muito puxado', 'cadê a corrida de amanhã']) for (const [q, tem] of SAUDE) for (const t of [`${q}, ${p}`, `${q} e ${p}`, `${q} ${p}`, `${p}, ${q}`, `${p} e ${q}`, `${p} porque ${q}`]) {
    const r = pede(t), c = aplica(r), so = pede(p), certo = semana(aplica(so)); assert.ok(tem(c), t); if (so.pergunta) { assert.match(r.fala, /Depois, peça a mudança da semana|Entendi só uma parte/, t); assert.equal(c.equip, 'completa', t); continue; }
    assert.deepEqual(semana(c), certo, t);
  }
  for (const t of ['sou alérgica a pimenta, essa semana está muito puxada', 'tenho alergia a pimenta, o que tem na sexta?', 'alergia a pimenta, desfaz', 'tenho alergia a pimenta, quero treinar de manhã', 'o joelho melhorou, sou alérgica a pimenta', 'sou alérgico a pimenta, longo de 40 km', 'quero mais um treino e sou alérgico a pimenta']) assert.match(pede(t).fala, ALERGIA, t); assert.ok(pede('alergia a pimenta').alergia);
  // O recado e a mudança saem da mesma leitura. "Não gosto" não vira alergia, e o que ela quer comer também não.
  const r = pede('sou alérgico a ovo, não gosto de atum, mais um treino e troca o arroz por batata'); assert.deepEqual(r.ops.at(-1).p.alimentos.sort(), ['atum','ovo']); assert.match(r.fala, PARTE); assert.match(pede('meu joelho dói, mais um treino', fz(op('poupar', { partes:['joelho'] })).c).fala, /já evita os exercícios/);
  assert.deepEqual(pede('volta tudo ao original e sou alérgico a ovo').ops.map(o => o.op), ['original','nao_como'], 'a alergia fica por último'); assert.ok(pede('meu joelho dói, dor no peito').urgente);
  for (const t of ['meu joelho dói quando corro', 'estou com dor no joelho faz 2 dias', 'dor no ombro depois do treino de quinta', 'sempre que treino perna sinto dor no joelho']) { const x = pede(t); assert.deepEqual([x.ops.map(o => o.op), x.fala], [['poupar'], ''], t); }
});
// "Sem mexer nas pernas" não é pedido e sai da frase. O motivo, "porque meu joelho dói", fica.
test('dor e alergia ditas junto do que é para ficar como está continuam valendo', () => {
  const tem = (r, o, k, v) => !!r.ops?.some(x => x.op === o && x.p[k].includes(v)), semana = r => { const c = aplica(r); return [c.dias, c.sem, c.km]; };
  const SAUDE = [['meu joelho dói', r => tem(r, 'poupar', 'partes', 'joelho')], ['sou alérgica a ovo', r => tem(r, 'nao_como', 'alimentos', 'ovo') && /confira sempre o rótulo/.test(r.fala)], ['minha canela dói', r => DOR.test(r.fala)], ['sou alérgica a pimenta', r => ALERGIA.test(r.fala)]];
  for (const p of ['quero mais um treino', 'tira a corrida de sexta', 'está muito puxado', 'cadê a corrida de amanhã']) for (const f of ['sem mexer nas pernas', 'mas sem tirar a coringa', 'manter o resto', 'não mexe na perna', 'não alterar as corridas']) {
    const certo = semana(pede(`${p} ${f}`)); for (const [q, ok] of SAUDE) for (const l of [' porque ', ' pois ', ' que ', ' ', ', ', ' e ']) { const t = `${p} ${f}${l}${q}`, r = pede(t); assert.ok(ok(r), t); assert.deepEqual(semana(r), certo, t); }
  }
  // O que não saiu da frase já foi lido por pedaço: a canela que dói não vira dor no ombro do treino pedido.
  for (const t of ['minha canela está doendo mas bota mais dois dias de ombro e braço', 'bota mais dois dias de ombro e braço, machuquei a coxa']) { const r = pede(t); assert.match(r.fala, DOR, t); assert.ok(!r.ops.some(o => o.op === 'poupar'), t); }
});
test('o que ficou de fora de uma frase é dito, e o que não era pedido não gera recado', () => {
  for (const t of ['mais um treino, e quero comer menos', 'tira a coringa e troca o arroz por batata', 'mais um treino, quero jantar às 21h', 'tira a coringa e volta tudo ao original']) { assert.match(pede(t).fala, PARTE, t); assert.ok(pede(t).ops.some(o => o.op === 'dias'), t); }
  for (const t of ['quero emagrecer, mais um treino', 'tira a coringa, mais nada', 'oi, tudo bem? mais um treino', 'tira a coringa e tira a creatina']) assert.doesNotMatch(pede(t).fala, PARTE, t);
  assert.deepEqual(pede('não gosto de atum e só tenho 30 minutos').ops.map(o => o.op).sort(), ['nao_como','tempo']); assert.match(pede('vou treinar em casa').fala, /Vale desde já/); assert.equal(pede('batata frita na lua'), null);
});
test('cada pedaço da frase vale para a sua semana, e a tela diz quando são várias', () => {
  const v = t => le(t).varias; assert.deepEqual([v('não vou treinar hoje, e semana que vem quero só corrida'), v('não vou treinar amanhã, e tira a coringa para sempre'), v('tira a corrida de sexta e mais um treino')], ['datas', 'misto', undefined]);
  for (const t of ['não vou treinar hoje, e semana que vem quero só corrida', 'não vou treinar amanhã, e tira a coringa para sempre']) { const r = le(t); assert.deepEqual([r.alcance, r.seg, r.troca], ['semana', '2026-12-28', false], t); }
});
test('distância e dias: aviso de salto, semana do teste, volta ao original e lista do bloco', () => {
  const s = '2026-12-28', um = fz(op('distancia', { corrida:'g', km:11, semana:s })); assert.ok(um.avisos.some(a => /longa sobe de 8 para 11 km na semana de 28\/12/.test(a))); assert.ok(fz(op('distancia', { corrida:'x', km:10 })).avisos.some(a => /coringa sobe de 4 para 10 km/.test(a)));
  for (const o of [op('distancia', { corrida:'g', km:6, semana:s }), op('volume_corrida', { porcento:110 }), op('dias', { dias:{ x:null } })]) assert.ok(!fz(o).avisos.some(a => /machuca/.test(a))); assert.deepEqual(fz(op('original', { parte:'corrida' }), um.c).c, plano0());
  assert.throws(() => fz(op('distancia', { corrida:'g', km:6, semana:'2027-02-08' })), /teste de 5 km/); assert.throws(() => fz(op('distancia', { corrida:'g', km:40 })), /4 a 25/); for (const o of [op('distancia', { corrida:'q', km:8 }), op('dias', { dias:{ A:9 } }), op('dias', { dias:{ A:1 }, semana:'2026-12-29' })]) assert.throws(() => fz(o), A.Recusa);
  for (const dias of [{ D:1 }, { q:5 }, { l:6 }]) for (const p of [{ dias }, { dias, semana:'2027-01-04' }]) assert.throws(() => fz(op('dias', p)), A.Recusa, 'duas do mesmo tipo no mesmo dia');
  const c = fz(op('dias', { dias:{ l:null }, semana:'2027-01-04' }), fz(op('distancia', { corrida:'g', km:7, semana:'2027-01-04' })).c).c, w = N.montar(c).SEMANAS; assert.deepEqual([N.semanaReal(c, w[0], '2027-01-04').g.km, N.semanaReal(c, w[0], '2027-01-04').l, N.semanaReal(c, w[1], '2027-01-11').g.km, w[0].g.km], [7, null, 9, 8.5]);
  // Mudança de sempre no dia de outra que só valia nesta semana: nada some da agenda.
  const b = fz(op('dias', { dias:{ D:5 } }), fz(op('dias', { dias:{ B:5 }, semana:s })).c).c, dias = N.diasDaSemana(b, s); assert.equal(new Set(['A','B','C','D'].map(k => dias[k])).size, 4);
});
// Combinações sorteadas, sempre com o mesmo sorteio: o que nunca pode acontecer, seja qual for a frase.
test('pedidos: nenhuma combinação dá erro, repete dia, mexe no passado ou muda outra semana', () => {
  const V = ['', 'tem', 'quero', 'não quero mais', 'não vou', 'não consigo', 'tira', 'cancela', 'põe', 'passa', 'troca', 'inverte', 'cadê', 'só', 'mais', 'menos', 'aumenta', 'volta', 'só volto'], O = ['', 'treinar', 'um treino', 'dois treinos', 'a corrida', 'correr', 'o longo', 'a leve', 'a coringa', 'os tiros', 'o treino C', 'o D', 'o treino D e o longo', 'perna', 'superiores', 'tudo', 'descanso', '2 dias', '9 km', 'longo de 9 km'], Q = ['', 'hoje', 'amanhã', 'na segunda', 'na sexta', 'no domingo', 'terça e quinta', 'de sexta para domingo', 'para quinta', 'no fim de semana', 'dia 2', 'toda sexta', 'em vez de sábado', 'no lugar do B', 'amanhã em vez da leve', 'no fim de semana em vez de correr'], S = ['', 'essa semana', 'semana que vem', 'sempre'];
  const CFG = [plano0(), fz(op('dias', { dias:{ D:3, E:5 } })).c, fz(op('dias', { dias:{ l:null, q:null, x:null, g:null } })).c, fz(op('dias', { dias:{ A:null, B:null, C:null } })).c, fz([op('dias', { dias:{ q:null, B:5 }, semana:'2026-12-28' }), op('distancia', { corrida:'g', km:9, ate:12, desde:I })]).c], DIAS = ['2026-12-28', TERCA, '2027-01-01', '2027-01-03', '2027-01-13'], ALC = [null, null, 'semana', 'sempre'];
  let z = 11; const sorteia = l => l[(z = (z*48271) % 2147483647) % l.length], RUIM = /undefined|NaN|\bnull\b|\[object/;
  for (let i = 0; i < 1000; i++) {
    const t = [sorteia(V), sorteia(O), sorteia(Q), sorteia(S)].filter(Boolean).join(' '), c = sorteia(CFG), h = sorteia(DIAS), a = sorteia(ALC), onde = `"${t}" em ${h}, ${a}`, r = W.lerSemana(t, structuredClone(c), h, a); if (!r || r.abre || r.desfazer) continue;
    for (const x of r.opcoes ? [r, ...r.opcoes] : [r]) {
      assert.doesNotMatch([x.resposta, x.pergunta, x.nota, x.r].join(' ').replace(/ +/g, ' '), RUIM, onde); if (!x.ops) continue; let n; try { n = A.propor(c, x.ops, h); } catch (e) { assert.ok(e instanceof A.Recusa, `${onde}: ${e.stack}`); continue; }
      for (const m of n.mudou) assert.doesNotMatch(`${m.onde} ${m.de} ${m.para}`, RUIM, onde); const seg0 = R.segunda(h), hj = (R.data(h).getDay()+6)%7;
      for (let k = 0; k < 3; k++) { const s = R.somaDias(seg0, 7*k), d = N.diasDaSemana(n.c, s), e = N.diasDaSemana(c, s); for (const l of [['A','B','C','D','E'], ['l','q','x','g']]) { const v = l.map(y => d[y]).filter(y => y !== null); assert.equal(new Set(v).size, v.length, `${onde}: duas no mesmo dia`); }
        const foi = v => v !== null && (v+6)%7 < hj; if (x.alcance === 'semana' && k === 0) for (const y of SESSOES) assert.ok(d[y] === e[y] || (d[y] === null ? !foi(e[y]) : !foi(d[y])), `${onde}: ${y} mexe em dia que já passou`); }
      if (x.alcance === 'semana') assert.deepEqual(n.c.dias, c.dias, `${onde}: era só de uma semana`);
    }
  }
});
test('uma semana diferente não muda as outras, e o que muda para sempre passa por cima dela', () => {
  const c = fz(op('dias', { dias:{ q:null, B:5 }, semana:'2026-12-28' })).c, ag = (d, x = c) => R.agenda(d, x.inicio, N.diasDaSemana(x, R.segunda(d)));
  assert.equal(ag('2026-12-30').corrida, null); assert.equal(ag('2027-01-01').treino, 'B'); assert.equal(ag('2027-01-06').corrida.tipo, 'q'); assert.equal(ag('2027-01-05').treino, 'B'); assert.deepEqual(c.dias, plano0().dias);
  assert.deepEqual(fz(op('dias', { dias:{ B:4, C:5 } }), c).c.sem, { '2026-12-28':{ q:null } }); assert.deepEqual(fz(op('semana', { forca:[1,3,5], corrida:[0] }), c).c.sem, {}); assert.deepEqual(fz(op('original', { parte:'tudo' }), c).c, plano0());
  // Treino extra só desta semana existe e pode ser feito; lixo e semana antiga demais não entram.
  assert.ok(N.montar(fz(op('dias', { dias:{ D:5 }, semana:'2026-12-28' })).c).TREINOS.D); assert.equal(N.montar(plano0()).TREINOS.D, undefined); assert.deepEqual(N.arrumar({ sem:{ '2026-12-29':{ A:3 }, x:{ A:1 }, '2026-12-28':{ A:9, B:null, z:1 }, '2027-01-04':null } }).sem, { '2026-12-28':{ B:null } });
  assert.equal(Object.keys(N.arrumar({ sem:Object.fromEntries([...Array(20).keys()].map(i => [R.somaDias('2026-12-28', i*7), { A:null }])) }).sem).length, 8);
  // Distância: fixa, crescente, e a semana do teste como estava.
  const g = x => N.montar(N.arrumar({ inicio:I, km:x })), w = X => [X.ZERO, ...X.SEMANAS].map(z => z.g.km); assert.deepEqual(w(g({ g:{ km:8, ate:10, desde:'2026-12-28' } })), [8, 8.5, 9, 9.5, 10, 10, 6]); assert.deepEqual(w(g({ g:{ km:12 } })), [12, 12, 12, 12, 12, 12, 6]); assert.deepEqual(N.arrumar({ km:{ l:{ km:'x' }, q:{ km:5 }, g:{ km:99 }, x:{ km:5, ate:3 } } }).km, { x:{ km:5 } });
  // Quem tinha um treino montado no antigo questionário volta para os treinos do plano, com as corridas nos dias dela.
  const p = N.arrumar({ prog:{ obj:'forca', T:{} }, dias:{ A:0, B:2, C:3, D:5, E:6, l:1, q:4, x:null, g:0 }, slots:{ 'A-0-0':'leg' }, faixa:{ leg:{ r:[4,6] } } }); assert.deepEqual([p.dias, p.slots, p.faixa], [{ ...N.PADRAO.dias, l:1, q:4, x:null, g:0 }, {}, {}]); assert.ok(!('prog' in p));
});
test('sem a longa, sem musculação ou sem corrida, o plano continua montando', () => {
  for (const dias of [{ g:null }, { A:null, B:null, C:null }, { l:null, q:null, x:null, g:null }]) { const r = fz(op('dias', { dias })), X = N.montar(r.c); for (const s of [X.ZERO, ...X.SEMANAS, X.MANUTENCAO]) assert.ok(Number.isFinite(N.kmSemana(s))); for (const a of r.avisos) assert.doesNotMatch(a, /NaN|undefined|null/); for (let i = 0; i < 7; i++) R.agenda(R.somaDias(I, i), I, r.c.dias); }
  assert.ok(fz(op('dias', { dias:{ C:5 }, semana:'2026-12-28' })).avisos.some(a => /véspera da corrida longa/.test(a)), 'o aviso vale também para uma semana só');
});
