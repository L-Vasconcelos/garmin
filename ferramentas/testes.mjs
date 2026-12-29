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
import * as G from '../app/garmin.js';
import * as K from '../app/copia.js';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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
  recusa('semana', { forca:[1], corrida:[6] }, /2 a 5/); recusa('semana', { forca:[1,2,3,4,5,6], corrida:[0] }, /Montar meu treino/); recusa('semana', { forca:[1,3], corrida:[] }, /1 a 3/);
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
  assert.equal(faz(op('montar_treino', Q), r.c).c.dias.D, null); assert.throws(() => faz(op('mover', { item:'D', dia:5 })), A.Recusa); conferirVolta(r.c);
  // Músculo em foco: D e E nunca ganham perna, e A, B e C saem iguais com 3 ou com 5 dias.
  for (const g of Object.keys(N.FOCOS)) { const c3 = faz(op('foco', { grupo:g })).c, c5 = faz(op('foco', { grupo:g }), r.c).c, X3 = N.montar(c3), X5 = N.montar(c5); for (const t of 'ABC') assert.deepEqual(X5.TREINOS[t], X3.TREINOS[t], `${g} ${t}`); for (const t of 'DE') for (const e of X5.TREINOS[t].tri.flatMap(x => x.ex)) assert.ok(!PERNA.includes(X5.EX[e].m), `${g} ${t} ${e}`); }
  // Quem não usa D nem E continua com a mesma regra de coringa e de aviso.
  assert.equal(A.organizar([1,4,5], [1,3,6]).x, 0); assert.ok(faz(op('mover', { item:'C', dia:3 })).avisos.some(a => /musculação C e a corrida forte no mesmo dia/.test(a))); assert.ok(faz(op('mover', { item:'C', dia:3 }), r.c).avisos.some(a => /C.* e a corrida forte no mesmo dia/.test(a)));
  { const c = faz([op('trocar_exercicio', { treino:'E', sai:'lateral', entra:'latpolia' })], r.c).c, sem = N.montar(c).TREINOS.E; assert.deepEqual(N.montar(faz(op('tempo', { minutos:60 }), c).c).TREINOS.E.tri.map(x => [x.ex, x.desc, x.dv]), sem.tri.map(x => [x.ex, x.desc, x.dv]), 'tempo maior não encurta'); }
  // Aviso de mesmo dia só quando falta intervalo: ao meio-dia e às 19h já são 6 horas ou mais.
  assert.ok(faz(op('horarios', { treino:'17:00' }), r.c).avisos.some(a => /pelo menos 6 horas/.test(a)));
  assert.deepEqual(A.entender('quero treinar segunda, terça, quarta, quinta e sexta', base())[0].p, { forca:[1,2,3,4,5] });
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
  for (const [t, o, p] of [['troca agachamento livre por leg press','trocar_exercicio',{ treino:'C', sai:'agacho', entra:'leg' }],['estou com dor no joelho','poupar',{ partes:['joelho'] }],['só tenho 30 minutos','tempo',{ minutos:30 }],['passar a corrida longa para domingo','mover',{ item:'g', dia:0 }],['passar o longão para domingo','mover',{ item:'g', dia:0 }],['mudar a corrida forte para quinta','mover',{ item:'q', dia:4 }],['passar a musculação C para sexta','mover',{ item:'C', dia:5 }],['quero treinar segunda, quarta e sexta','semana',{ forca:[1,3,5] }],['começar o bloco em 11 de janeiro de 2027','inicio',{ data:'2027-01-11' }],['corri 5 km em 26:30','marca',{ cinco:1590 }],['não gosto de atum','nao_como',{ alimentos:['atum'] }],['quero foco no peito','foco',{ grupo:'peito' }],['só tenho halteres','equipamento',{ modo:'halteres' }],['3 refeições por dia','refeicoes',{ quantas:3 }]]) { const r = e(t); assert.equal(r[0]?.op, o, t); assert.deepEqual(r[0].p, p, t); faz(r); }
  assert.deepEqual(e('o joelho melhorou', N.arrumar({ poupar:['joelho','ombro'] }))[0].p, { partes:['ombro'] }); assert.deepEqual(e('bom dia'), []);
});
test('texto livre: mais dias de musculação somam aos atuais, sem mexer em perna nem corrida', () => {
  const f = (t, c = base()) => A.entender(t, c).find(o => o.op === 'semana')?.p.forca, cinco = faz(op('semana', { forca:[1,2,3,4,5] })).c, dom = faz(op('mover', { item:'g', dia:0 })).c;
  const pedido = 'colocar mais dois dias da semana, pode ser superior como braço completo ou fortalecimento e manter os de inferiores que ja tem';
  for (const t of [pedido, 'mais dois dias', 'quero colocar mais dois dias, quarta e sexta', 'mais dois dias de musculação', 'quero mais 2 dias de braço', 'mais dois dias com foco em braço', 'dois dias a mais de treino', 'colocar mais dois treinos de superiores sem atrapalhar a corrida', 'mais dois dias de musculação, quarta e sexta', 'mais dois dias de musculação, quarta e sexta, e não mexer nas pernas', 'mais dois dias de musculação e domingo livre', 'mais dois dias de treino de 30 minutos', 'mais musculação na quarta e na sexta', 'acrescentar musculação na quarta e na sexta', 'bota mais dois dias de ombro e braço', 'adicionar 2 dias de treino', 'mais dois dias de treino, no sábado não posso', 'quero mais dois dias pra malhar braço',
    'quero treinar 5 dias', 'quero treinar pelo menos 5 dias', 'quero treinar 5 dias, de segunda a sexta', '5 dias de musculação', 'treinar cinco vezes por semana', 'quero treinar 5x por semana', 'quero ir na academia 5 dias por semana', 'aumentar para 5 dias de musculação',
    'mais dois dias de musculação sem mexer na corrida de sábado', 'manter a corrida de segunda, quarta e sábado e colocar mais dois dias de musculação', 'mais dois dias de braço, o longão continua no domingo', 'a corrida leve fica no sábado, quero mais dois dias de musculação']) assert.deepEqual(f(t), [1,2,3,4,5], t);
  const r = faz(A.entender(pedido, base())); assert.deepEqual(r.c, cinco); assert.deepEqual(r.avisos, []); assert.deepEqual(r.mudou.map(x => x.onde), ['Musculação D','Musculação E','Quarta','Sexta']);
  assert.deepEqual(f('mais um dia de musculação'), [1,2,4,5]); assert.deepEqual(f('mais um dia de musculação na quarta'), [1,2,3,4]); assert.deepEqual(f('mais um dia de musculação no domingo'), [0,1,2,4]); assert.deepEqual(f('mais dois dias de musculação', dom), [1,2,3,4,5]);
  assert.deepEqual(f('quero treinar 3 dias, segunda, quarta e sexta'), [1,3,5]); assert.deepEqual(f('treinar segunda, quarta e sexta, domingo livre'), [1,3,5]); assert.deepEqual(f('só consigo treinar 3 dias', cinco), [1,2,4]); assert.deepEqual(f('quero treinar 2 dias', cinco), [2,4]); assert.deepEqual(faz(A.entender('só consigo treinar 3 dias', cinco), cinco).c, base());
  // Tempo junto com os dias: vale para todos os treinos, menos quando descreve só os dias novos.
  for (const t of ['só tenho 30 minutos e quero treinar 3 vezes por semana', 'tenho 30 minutos para treinar 3 vezes por semana']) assert.deepEqual(A.entender(t, base()), [{ op:'semana', p:{ forca:[1,2,4] } }, { op:'tempo', p:{ minutos:30 } }], t);
  assert.deepEqual(A.entender('mais dois dias de treino de 30 minutos', base()).map(o => o.op), ['semana']);
  // O que não é claramente pedido de musculação não mexe na semana.
  for (const c of [base(), cinco]) for (const t of ['mais um dia de corrida', 'mais um treino de corrida', 'mais um treino leve de corrida', 'correr mais dois dias', 'quero treinar corrida 2 vezes por semana', 'mais dois dias de cardio', 'mais um dia de natação', 'mais um treino de bike', 'mais dois dias de perna', 'treinar perna 2 vezes por semana', 'quero treinar braço 2 vezes por semana', 'treinar 2 dias de braço',
    'mais dois dias de descanso', 'quero mais um dia de folga', 'mais um dia livre', 'mais um dia livre do treino', 'mais dois dias na dieta apertada', 'mais dois dias de férias', 'adiar o bloco mais 2 dias', 'faz 2 dias que não treino', 'faltei 2 dias de treino', 'fiquei sem treinar por 3 dias', 'volto a treinar em 2 dias', 'treinar 2 vezes por dia', 'treinar 2 dias a menos', 'quero treinar menos 2 dias', 'posso treinar 2 dias seguidos', 'treinar 2 dias essa semana', 'treinar 2 dias na praia',
    '3 dias de musculação e 2 dias de corrida', 'mais um dia de musculação e mais um de corrida', 'com dois dias de treino por semana eu emagreço', 'colocar 2 dias de treino', 'não consigo treinar 5 dias', 'não quero mais dois dias de musculação', 'não quero mais dois dias de musculação, quarta e sexta', 'dois dias mais leves', 'mais uma vez', 'treino de 30 minutos', 'bom dia']) assert.equal(f(t, c), undefined, t);
  for (const t of ['meu ombro dói', 'dor no ombro depois de dois dias de treino']) assert.equal(A.entender(t, base())[0].op, 'poupar', t);
  // Passou do limite do plano, ou o treino foi montado no questionário: a recusa explica o caminho.
  assert.throws(() => faz(A.entender('mais dois dias de musculação', cinco), cinco), /Montar meu treino/); assert.throws(() => faz(A.entender('mais 9 dias de treino', base())), /2 a 5/); assert.throws(() => faz(A.entender('treinar 1 dias', base())), /2 a 5/);
  const p = faz(op('montar_treino', Q)).c; assert.throws(() => faz(A.entender('mais um dia de musculação', p), p), /refaça Montar meu treino/);
});
test('dor: o que continua não libera, o que passou libera, e cada parte segue a própria frase', () => {
  const j = N.arrumar({ poupar:['joelho'] }), p = (t, c = base()) => { const o = A.entender(t, c); return o[0]?.op === 'poupar' ? o[0].p.partes : null; };
  for (const t of ['a dor no joelho não passou', 'o joelho não melhorou', 'o joelho não melhorou, continua doendo', 'o joelho ainda dói', 'o joelho melhorou um pouco, mas ainda dói', 'o joelho não dói tanto', 'dor no joelho', 'meu joelho piorou', 'a dor no joelho não para', 'dor no joelho que não me deixa agachar', 'a dor no joelho nunca passa', 'poupar o joelho', 'o joelho está inchado', 'não estou sem dor no joelho', 'machuquei o joelho correndo', 'tendinite no joelho', 'estou com o joelho ruim', 'meu joelho passou a doer', 'o joelho começou a incomodar', 'a dor é no joelho do lado direito', 'o que dói é o joelho quando agacho fundo', 'o joelho não está melhor', 'a dor no joelho não para de incomodar']) { assert.deepEqual(p(t), ['joelho'], t); assert.deepEqual(p(t, j), ['joelho'], t); }
  for (const t of ['o joelho melhorou', 'a dor no joelho passou', 'meu joelho não dói mais', 'joelho sem dor', 'não sinto mais dor no joelho', 'o joelho continua sem dor', 'pode liberar o joelho', 'o joelho está bem melhor', 'o joelho parou de doer']) assert.deepEqual(p(t, j), [], t);
  assert.deepEqual(p('o joelho está sem dor, mas o ombro dói', j), ['ombro']); assert.deepEqual(p('o ombro dói mas o joelho melhorou', j), ['ombro']); assert.deepEqual(p('joelho e ombro doendo'), ['joelho','ombro']); assert.deepEqual(p('dor no joelho e no ombro'), ['joelho','ombro']); assert.deepEqual(p('dor nas costas'), ['lombar']); assert.deepEqual(p('minhas costas doem'), ['lombar']);
  for (const t of ['qual exercício é melhor para o ombro', 'mais dois dias de ombro', 'quero foco no ombro', 'ainda não fiz ombro hoje', 'troca o desenvolvimento de ombro', 'não tenho halter para ombro', 'não quero nada para o ombro', 'não sei o melhor exercício para ombro']) assert.equal(p(t, j), null, t);
  assert.deepEqual(p('quando faço peito o ombro dói'), ['ombro']); assert.ok(A.soMelhora('o ombro melhorou')); assert.ok(!A.soMelhora('o ombro não melhorou')); assert.deepEqual(A.entender('dor no joelho e alergia a amendoim', base()).map(o => o.op), ['poupar','nao_como']);
  assert.ok(A.semParteDolorida('estou com dor na canela')); assert.ok(!A.semParteDolorida('dor no joelho')); assert.ok(!A.semParteDolorida('troca o supino'));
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
  const r = H.cruzar(l([forca('2027-01-05'), forca('2027-01-06'), forca('2027-01-08'), forca('2027-01-09')]), S, livre); assert.deepEqual(r.treinos.map(t => t.t).sort(), ['A','B','C']); assert.deepEqual(r.fora, [{ d:'2027-01-09', por:'semana' }]);
  assert.deepEqual(H.cruzar(l([forca('2027-01-05', 8)]), S, livre).fora, [{ d:'2027-01-05', por:'curto' }]); assert.deepEqual(H.cruzar(l([forca('2027-01-05'), forca('2027-01-05', 40, 18)]), S, livre).fora, [{ d:'2027-01-05', por:'dia' }]);
});
test('teste de 5 km aliviado vira corrida leve, sem perder o tipo', () => { const c = R.aliviar(R.agenda('2027-02-13', I)); assert.equal(R.aliviar(R.agenda('2027-02-13', I).corrida).km, 4); assert.ok(R.aliviar(R.agenda('2027-02-13', I).corrida).aliviada); });
test('texto livre: "de quarta para quinta" move só o que está no dia, e dia vetado nunca vira dia de treino', () => {
  const e = (t, c = base()) => A.entender(t, c), mv = t => { const o = e(t)[0]; return o?.op === 'mover' ? [o.p.item, o.p.dia] : o ? o.op : null; };
  for (const [t, r] of [['passar a corrida de quarta para quinta', ['q',4]], ['mudar a corrida de segunda para terça', ['l',2]], ['passar a musculação de quinta para sexta', ['C',5]], ['mudar o treino de terça para quarta', ['B',3]], ['jogar o treino de quarta para quinta', ['q',4]], ['passar a longa de sábado para domingo', ['g',0]], ['mover a academia de segunda para quarta', ['A',3]], ['mudar de terça para quarta', ['B',3]], ['trocar a musculação de segunda por quarta', ['A',3]], ['trocar a corrida de segunda pela de quarta', ['l',3]], ['a corrida de quarta pode ser na quinta?', null], ['troca o jantar de quarta para quinta', null], ['fiz musculação na segunda e volto só na quinta', null], ['mudar de segunda para terça', null], ['passar a corrida de terça para quinta', null]]) assert.deepEqual(mv(t), r, t);
  const c = faz(e('passar a musculação de quinta para sexta')).c.dias; assert.deepEqual([c.A, c.B, c.C, c.l, c.q, c.g], [1, 2, 5, 1, 3, 6]);
  for (const t of ['não posso correr na segunda e na quarta', 'não consigo ir à academia na terça e quinta', 'não posso fazer a longa no sábado', 'não quero treinar segunda e terça', 'não tenho como correr segunda e quarta', 'mudar a folga de quarta para sexta']) assert.deepEqual(e(t), [], t);
  assert.deepEqual(e('correr terça e quinta')[0].p, { corrida:[2,4] }); assert.deepEqual(e('treinar de segunda a sexta')[0].p, { forca:[1,2,3,4,5] }); assert.deepEqual(e('correr às terças e quintas')[0].p, { corrida:[2,4] }); assert.deepEqual(e('musculação às segundas, quartas e aos sábados')[0].p, { forca:[1,3,6] });
  assert.deepEqual(mv('não consigo fazer a longa no sábado, passa para domingo'), ['g',0]); assert.deepEqual(mv('não vou poder fazer o longão no sábado, muda para domingo'), ['g',0]); assert.deepEqual(mv('muda a longa para domingo, no sábado não posso'), ['g',0]); assert.deepEqual(e('musculação terça-feira, quinta-feira e sábado')[0].p, { forca:[2,4,6] }); assert.deepEqual(e('treinar segunda, quarta e sexta, no sábado não posso')[0].p, { forca:[1,3,5] }); assert.deepEqual(e('trocar os dias de treino para terça e quinta')[0].p, { forca:[2,4] });
  assert.deepEqual(e('trocar o supino por flexão nos treinos de terça e quinta').map(o => o.op), ['trocar_exercicio']);
});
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
test('montar treino: o formato em pares respeita o limite de exercícios', () => {
  for (const nivel of Object.keys(N.NIVEIS)) for (const n of [2,3,4,5,6]) for (const minutos of [30,45,60,75]) for (const objetivo of Object.keys(N.OBJETIVOS)) { const T = faz(op('montar_treino', { objetivo, forca:[1,2,3,4,5,6].slice(0, n), corrida:[0], minutos, estilo:'dupla', nivel })).c.prog.T, lim = nivel === 'ini' ? 6 : n >= 5 ? 7 : 9; for (const w of Object.values(T)) { const q = w.tri.flatMap(x => x.ex).length; assert.ok(q <= lim && w.tri.length >= 2, `${nivel} ${n} dias ${minutos} min: ${q}`); } }
});
test('app Saúde: parada de até 20 minutos não divide a corrida', () => {
  const t0 = Date.parse('2026-12-20T10:00:00-03:00'), pt = m => new Date(t0 + m*6e4).toISOString(), am = (a, b) => Array.from({ length:b-a }, (_, i) => `D|${pt(a+i)}|${pt(a+i+1)}|0,166 km|Relógio`), le = l => H.lerTexto(l.join('\n')).corridas.map(c => [Math.round(c.km), c.seg]);
  assert.deepEqual(le([...am(0,30), ...am(35,65)]), [[10, 3600]], 'o tempo parado não conta'); assert.equal(le([...am(0,30), ...am(90,120)]).length, 2, 'uma hora depois é outra corrida'); assert.deepEqual(le(am(0,30)), [[5, 1800]]);
  assert.deepEqual(H.lerTexto([...am(0,30), ...am(36,40)].join('\n')).corridas.map(c => c.km), [5.64], 'o pedaço curto depois da parada conta'); assert.equal(le([...am(0,3), ...am(10,13), ...am(20,23), ...am(30,33)]).length, 0, 'trechos curtos soltos não viram corrida');
  const bpm = (a, b, v) => Array.from({ length:b-a }, (_, i) => `F|${pt(a+i)}|${v}`), c = H.lerTexto([...am(0,30), ...am(40,70), ...bpm(0,30,150), ...bpm(31,40,90), ...bpm(41,70,150)].join('\n')).corridas; assert.deepEqual(c.map(x => x.fc), [150], 'batimento parado não entra na média');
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
  const r = await perguntar('troca o agachamento', c0, { hoje:HOJE }, [], api([{ stop_reason:'tool_use', content:[uso('a','trocar_exercicio',{ treino:'C', sai:'xx' }), uso('b','apagar_tudo',{}), uso('c','tempo',{ minutos:'30' })] }, { stop_reason:'tool_use', content:[uso('d','trocar_exercicio',{ treino:'C', sai:'agacho', entra:'leg' })] }, { stop_reason:'end_turn', content:[{ type:'text', text:'Troquei na proposta.' }] }]));
  assert.deepEqual(c0, copia); assert.equal(r.ops.length, 1); assert.equal(N.montar(r.c).TREINOS.C.tri[1].ex[0], 'leg'); assert.equal(r.texto, 'Troquei na proposta.');
  assert.ok(vistos[1].messages.at(-1).content.every(x => x.type === 'tool_result' && x.is_error)); assert.equal(vistos[0].model, 'claude-opus-5-5'); assert.equal(vistos[0].fallbacks, 'default'); assert.ok(!('temperature' in vistos[0]));
  // O que a pessoa guardou no perfil não sai do aparelho, nem no plano enviado nem na resposta da ferramenta.
  vistos.length = 0; const cp = comPf(['f',67.3,163,47]).c, q = await perguntar('emagreci, estou com 64 quilos', cp, { hoje:HOJE }, [], api([{ stop_reason:'tool_use', content:[uso('e','perfil',{ kg:64 })] }, { stop_reason:'end_turn', content:[{ type:'text', text:'Pronto.' }] }])); assert.equal(q.c.perfil.kg, 64); assert.equal(q.c.perfil.cm, 163); assert.ok(!/67,3|67\.3|1,63|163|47 anos/.test(JSON.stringify(vistos)), 'perfil vazou');
  await assert.rejects(perguntar('x', c0, { hoje:HOJE }, [], api([{ stop_reason:'refusal', content:[] }])), Falha);
});
// As metas e as gramas saem do peso. A prova de que ele não vaza: mesmo plano e mesmos pedidos, corpos diferentes, texto enviado idêntico.
test('assistente: peso, altura, idade e o que se calcula com eles não vão para a IA', async () => {
  let ultima; const { contexto, perguntar, semMetas } = await import('../app/assistente.js'), gente = [['m',82,178,38],['m',104,185,52],['f',58,164,29],['f',71,170,44],['m',66,172,24],['f',50,155,55],['m',130,185,25]];
  const enviado = async (g, usos) => { const v = [], l = usos.map(([name, input], i) => ({ type:'tool_use', id:`u${i}`, name, input })); ultima = await perguntar('pedido', typeof g.kcal === 'number' ? g : comPf(g).c, { hoje:HOJE, semana:'Semana 2', tendencia:-.4 }, [], () => ({ beta:{ messages:{ create:async p => { v.push(structuredClone(p)); return l.length ? { stop_reason:'tool_use', content:[l.shift()] } : { stop_reason:'end_turn', content:[{ type:'text', text:'ok' }] }; } } } })); return JSON.stringify(v); };
  for (const usos of [[], [['calorias', { delta:-100 }]], [['dieta', { plano:'apertada' }], ['calorias', { delta:200 }]], [['proteina', { gramas:400 }]], [['nao_como', { alimentos:['frango'] }]], [['nao_como', { alimentos:['aveia'] }], ['refeicoes', { quantas:3 }]], [['nao_como', { alimentos:['whey'] }], ['nao_como', { alimentos:['whey','aveia'] }]], [['novo_prato', { nome:'Meu prato', refeicao:'almoco', alimentos:['frango','arroz'] }]], [['perfil', { kg:75 }], ['refeicoes', { quantas:3 }]], [['perfil', { apagar:true }]]]) {
    // Aceitar ou recusar um corte depende do mínimo de cada um; a comparação é entre quem teve a mesma resposta.
    const l = []; for (const g of usos[0]?.[1].delta < 0 ? gente.slice(0, 5) : gente) l.push(await enviado(g, usos)); assert.ok(l.every(x => x === l[0]), `o envio muda com o corpo: ${JSON.stringify(usos)}`); if (usos[0]?.[0] === 'novo_prato') assert.match(l[0], /frango grelhado \[oculto\] g/);
  }
  const magro = await enviado(['f',50,170,30], [['dieta', { plano:'apertada' }], ['calorias', { delta:-100 }], ['perfil', { kg:49 }]]); assert.match(magro, /não aceita esse corte para esta pessoa/); assert.ok(!/baixo para a altura/.test(magro), 'o motivo fica no aparelho');
  // A IA não recebe os números, mas a pessoa vê: o motivo inteiro volta para a tela.
  assert.equal(ultima.recusas.length, 2); assert.ok(ultima.recusas.every(t => /baixo para a altura/.test(t))); assert.match(magro, /O motivo aparece para ela na tela/);
  const alto = await enviado(gente[0], [['proteina', { gramas:400 }], ['calorias', { delta:-400 }], ['tempo', { minutos:5 }], ['calorias', { delta:-100 }]]); assert.equal(ultima.recusas.length, 2, 'só entram as que foram com o número oculto'); assert.match(ultima.recusas[0], /^Use de \d+ a \d+ g de proteína\.$/); assert.match(ultima.recusas[1], /O mínimo para o seu perfil é [\d.]+ kcal/); assert.equal(ultima.c.kcal, -100); assert.ok(ultima.recusas.every(t => !alto.includes(t))); assert.match(alto, /não aceita esse corte para esta pessoa/, 'mesmo texto de quem está abaixo do peso');
  // Corte que o próprio app limitou ao mínimo da pessoa: o número saiu do corpo, então vai só o sentido.
  const dieta = k => contexto({ ...comPf(gente[0]).c, kcal:k }, { hoje:HOJE }).split('\n').find(l => l.startsWith('Dieta')); assert.match(dieta(-130), /perfil preenchido, com corte de calorias\./); assert.match(dieta(-150), /ajuste de -150 kcal por dia/); assert.ok(!/130/.test(dieta(-130)));
  assert.deepEqual(['1.850, 2.050, 2.190 kcal', 'Use de 110 a 220 g de proteína.', 'mais 100 kcal e 150 g de proteína', 'sobe de 2,5 em 2,5 kg', '3 séries, 60 s de descanso'].map(semMetas), ['[oculto] kcal', 'Use de [oculto] g de proteína.', 'mais [oculto] kcal e [oculto] g de proteína', 'sobe de 2,5 em 2,5 kg', '3 séries, 60 s de descanso']);
  assert.match(contexto(base(), { hoje:HOJE }), /a pessoa ainda não informou, e os ritmos são de exemplo\. Volume/); assert.match(contexto({ ...base(), marca:{ 5:1500 } }, { hoje:HOJE }), /Tempos atuais em segundos: \{"5":1500\}\. Volume/);
  assert.match(contexto(comPf(gente[0]).c, { hoje:HOJE }), /Dieta: ideal, perfil preenchido, sem ajuste de calorias\. Refeições: 4/);
  assert.match(contexto(base(), { hoje:HOJE }), /Peso das séries: a pessoa não anota\n/); assert.match(contexto({ ...base(), carga:true }, { hoje:HOJE }), /Peso das séries: a pessoa anota\n/);
});
// As telas não rodam aqui, porque dependem do navegador. Este teste pega erro de escrita e nome importado que não existe.
test('arquivos das telas: sem erro de escrita e com tudo o que importam', () => {
  const pasta = new URL('../app/', import.meta.url), nomes = readdirSync(pasta).filter(f => f.endsWith('.js')), txt = Object.fromEntries(nomes.map(f => [f, readFileSync(new URL(f, pasta), 'utf8')]));
  const exporta = f => new Set([...txt[f].matchAll(/^export (?:async )?(?:const|let|function|class) ([^=;(\n]+?)(?=\s*(?:=|\(|\{|extends|;|$))/gm)].flatMap(m => m[1].split(',')).concat([...txt[f].matchAll(/export (?:const|let) [^\n]*?; ?export (?:const|let) (\w+)/g)].map(m => m[1]), [...txt[f].matchAll(/export \{([^}]+)\}/g)].flatMap(m => m[1].split(',').map(x => x.trim().split(' as ').at(-1)))).map(x => x.trim()));
  for (const f of nomes) { execFileSync(process.execPath, ['--check', new URL(f, pasta).pathname.replace(/^\/([A-Z]:)/i, '$1')], { stdio:'pipe' }); for (const [, l, de] of txt[f].matchAll(/import \{([^}]+)\} from '\.\/([\w-]+\.js)'/g)) { const tem = exporta(de); for (const n of l.split(',').map(x => x.trim().split(' as ')[0]).filter(Boolean)) assert.ok(tem.has(n), `${f} importa ${n}, que não existe em ${de}`); } }
});
test('todos os arquivos do app estão na lista do modo sem internet', async () => {
  const sw = readFileSync(new URL('../app/sw.js', import.meta.url), 'utf8'); for (const f of readdirSync(new URL('../app/', import.meta.url))) if (/\.(js|css)$/.test(f) && f !== 'sw.js') assert.ok(sw.includes(`'${f}'`), f); assert.ok(sw.includes("'vendor/anthropic.js'"));
});

// ---------- treino montado no questionário ----------
const Q = { objetivo:'massa', forca:[1,3,5], corrida:[2,4,6], minutos:45, estilo:'dupla', nivel:'int' }, monta = (x = {}, c = base()) => faz(op('montar_treino', { ...Q, ...x }), c);
const DIASF = { 2:[1,4], 3:[1,3,5], 4:[1,2,4,5], 5:[1,2,3,4,5], 6:[0,1,2,3,4,5] };
test('treino montado: toda combinação cabe no tempo, respeita o formato e volta igual da cópia', () => {
  for (const objetivo of Object.keys(N.OBJETIVOS)) for (const n of [2,3,4,5,6]) for (const minutos of [30,45,60,75]) for (const estilo of ['dupla','serie','trinca']) for (const nivel of ['ini','int','av']) {
    const nome = `${objetivo} ${n}d ${minutos}min ${estilo} ${nivel}`, r = monta({ objetivo, forca:DIASF[n], corrida:[6], minutos, estilo, nivel }), X = N.montar(r.c), L = Object.keys(X.TREINOS), s = N.series(X, r.c);
    assert.deepEqual(L, N.LETRAS.slice(0, n), nome); assert.deepEqual(L.map(t => r.c.dias[t]).sort(), [...DIASF[n]].sort(), nome);
    for (const t of L) { const w = X.TREINOS[t], ex = w.tri.flatMap(x => x.ex);
      assert.ok(w.tri.length >= 2 && w.min <= minutos + 1, `${nome} ${t}: ${w.min} min`); assert.equal(new Set(ex).size, ex.length, `${nome} ${t} repetido`); 
      assert.ok(w.tri.every(x => estilo === 'dupla' ? x.ex.length <= 2 : x.ex.length === (estilo === 'serie' ? 1 : 3)), `${nome} ${t} formato`); assert.ok(!ex.some(e => X.EX[e].aq), nome);
      if (estilo === 'dupla') for (const x of w.tri) { assert.ok(new Set(x.ex.map(e => X.EX[e].q).filter(q => q !== 'corpo')).size <= 1, `${nome} ${t}: ${x.ex} em seções diferentes`); assert.equal(new Set(x.ex.map(e => X.EX[e].m)).size, x.ex.length, `${nome} ${t}: ${x.ex}`); } }
    for (const m of ['peito','costas','quad']) assert.ok(s[m] >= 3, `${nome}: ${m} ${s[m]}`); for (const m in s) assert.ok(s[m] <= 22, `${nome}: ${m} ${s[m]}`);
    conferirVolta(r.c); assert.ok(r.mudou.some(x => x.onde === 'Formato'), nome);
  }
});
test('treino montado: equipamento e dores valem, ou o app explica por que não dá', () => {
  const partes = ['joelho','ombro','lombar','punho'], sub = [...Array(16).keys()].map(i => partes.filter((_, j) => i >> j & 1));
  for (const equipamento of ['completa','halteres','corpo']) for (const poupar of sub) for (const estilo of ['dupla','serie','trinca']) {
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
  assert.equal(N.montar(faz(op('descanso', { treino:'A', bloco:2, segundos:150 }), r.c).c).TREINOS.A.tri[1].desc, 150);
  assert.throws(() => faz(op('semana', { forca:[1,3,5] }), r.c), /4 dias de musculação/); assert.deepEqual(Object.keys(N.montar(faz(op('semana', { forca:[0,2,3,6] }), r.c).c).TREINOS), ['A','B','C','D']);
  // voltar ao original tira o treino montado e as letras que sobraram
  const o = faz(op('original', { parte:'treino' }), monta({ forca:DIASF[6] }).c).c; assert.equal(o.prog, null); assert.deepEqual([o.dias.D, o.dias.E, o.dias.F], [null, null, null]); assert.deepEqual([o.dias.A, o.dias.B, o.dias.C], [1, 2, 4], 'a musculação volta para os dias do plano'); assert.equal(N.montar(o).TREINOS.A.tri.length, 4);
  // texto livre e assistente enxergam as letras novas
  const seis = monta({ forca:DIASF[6], estilo:'serie', minutos:60 }).c, F = N.montar(seis).TREINOS.F.tri[0].ex[0];
  assert.deepEqual(A.entender(`troca o ${N.montar(seis).EX[F].n.toLowerCase()} no treino f`, seis), [op('trocar_exercicio', { treino:'F', sai:F })]);
});
test('treino montado: dias novos na agenda e pares como formato padrão', () => {
  const c = monta({ forca:DIASF[6], corrida:[6] }).c, sem = d => [0,1,2,3,4,5,6].map(k => R.agenda(R.somaDias(d, k), I, c.dias).treino);
  assert.deepEqual(sem('2027-01-11').filter(Boolean).sort(), ['A','B','C','D','E','F']);
  const { estilo, ...semEstilo } = Q; assert.equal(faz(op('montar_treino', semEstilo)).c.prog.estilo, 'dupla', 'sem escolher, nunca são trincas');
  assert.ok(Object.values(monta({ minutos:60 }).c.prog.T).some(w => w.tri.some(x => x.ex.length === 2)));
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
test('aviso de troca: carga parada na maioria dos exercícios', () => {
  const s = (d, ex, kg, reps) => ({ d, log:[{ ex, kg, reps }] }), exs = ['supreto','agacho','puxada','leg','stiff'];
  const parado = exs.flatMap(e => [s('2026-11-20', e, 50, 8), s('2026-12-15', e, 50, 8)]), subiu = exs.flatMap(e => [s('2026-11-20', e, 50, 8), s('2026-12-15', e, 52.5, 8)]);
  assert.equal(R.estagnou(parado, exs, '2026-12-21'), true); assert.equal(R.estagnou(subiu, exs, '2026-12-21'), false);
  assert.equal(R.estagnou(parado.slice(0, 6), exs, '2026-12-21'), false, 'poucos exercícios não decidem');
  assert.equal(R.estagnou([...subiu.slice(0, 4), ...parado.slice(4)], exs, '2026-12-21'), true, '3 de 5 parados já conta');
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
test('aviso de troca: série de peso sem a carga anotada não conta como carga parada', () => {
  // Bloco inteiro com todas as séries no topo da faixa, como na agenda. Sem peso, só sobram os exercícios de peso do corpo.
  const bloco = kg => [...Array(42).keys()].map(i => R.somaDias(I, i)).flatMap(d => { const t = R.agenda(d, I).treino; return t ? [{ d, t, log:TREINOS[t].tri.flatMap(x => x.ex).map(ex => ({ ex, reps:EX[ex].r[1], kg:EX[ex].p ? kg(d) : null })) }] : []; });
  const exs = Object.values(TREINOS).flatMap(w => w.tri.flatMap(x => x.ex)), dePeso = exs.filter(e => EX[e].p), ver = (l, e) => [22,29,36,41].map(i => R.estagnou(l, e, R.somaDias(I, i)));
  assert.deepEqual(ver(bloco(() => 30), dePeso), [true,true,true,true], 'com a carga anotada e parada, avisa'); assert.deepEqual(ver(bloco(() => null), dePeso), [false,false,false,false]);
  assert.deepEqual(ver(bloco(d => d < '2027-01-11' ? 30 : null), dePeso), [false,false,false,false], 'parar de anotar não é parar de evoluir');
});

// ---------- dados de versões antigas ----------
// Cópia gerada pelo código da raia-7, com pessoa e números inventados: tem prova, treino montado em trincas, exercício cadastrado,
// registros nas letras D e E e trocas de exercício.
const antiga = () => JSON.parse(readFileSync(new URL('./copia-raia7.json', import.meta.url), 'utf8')), DIA = '2026-12-28';
test('cópia da versão antiga abre inteira e entra no plano novo', () => {
  const x = antiga(), S = K.validar(x, DIA); for (const k of ['pesos','cinturas','treinos','corridas','dias','opc','backup','visto']) assert.deepEqual(S[k], x[k], k);
  assert.deepEqual(S.treinos.map(t => t.t), ['A','B','D','A','E']); const E = N.montar(S.cfg).EX; for (const t of S.treinos) for (const y of t.log) assert.ok(E[y.ex].n, y.ex);
  assert.deepEqual(S.cfg.dias, N.PADRAO.dias); assert.equal(S.cfg.inicio, I); assert.ok(!('prova' in S.cfg)); assert.equal(S.cfg.prog, null); assert.deepEqual([S.cfg.slots, S.cfg.faixa, S.cfg.desc], [{}, {}, {}]);
  // O que é da pessoa continua: perfil, comida, horários, tempos de corrida e exercício cadastrado.
  for (const k of ['perfil','plano','kcal','prot','refs','fora','itens','alim','pratos','sup','marca','volume','poupar','equip','ex']) assert.deepEqual(S.cfg[k], N.arrumar(x.cfg)[k], k); assert.equal(S.cfg.perfil.kg, x.cfg.perfil.kg); assert.deepEqual(S.cfg.fora, ['atum']);
  assert.equal(S.cfg.horas.treino, 750); assert.equal(S.cfg.horas.longao, 480, 'a longa passa para as 8h');
  // Salvar de novo e abrir de novo não muda nada.
  assert.deepEqual(K.validar(JSON.parse(JSON.stringify(S)), DIA), S);
});
test('treino montado na versão antiga continua no desfazer, com os dias dele', () => {
  const x = antiga(), S = K.validar(x, DIA), h = S.hist[0]; assert.equal(h.txt, 'Plano novo de 6 semanas');
  assert.deepEqual(Object.keys(h.antes.prog.T), Object.keys(x.cfg.prog.T)); assert.deepEqual(h.antes.prog.T.A.tri.map(t => t.ex), x.cfg.prog.T.A.tri.map(t => t.ex)); assert.deepEqual([h.antes.dias.A, h.antes.dias.D], [x.cfg.dias.A, x.cfg.dias.D]);
  // Cada Desfazer que sobrou muda alguma coisa de verdade, e o que era de comida e perfil continua lá.
  for (const s of [S, K.migrar({ ...structuredClone(K.VAZIO), ...structuredClone(x), cfg:{ ...x.cfg, prog:null } }, DIA)]) { let c = s.cfg; for (const z of s.hist) { assert.ok(A.comparar(c, z.antes).length, `desfazer "${z.txt}" não muda nada`); c = z.antes; } assert.ok(s.hist.some(z => z.txt === 'Vários') && s.hist.some(z => z.txt === 'Seus dados')); assert.ok(!s.hist.some(z => /Agachamento livre/.test(z.txt)), 'troca de exercício do treino antigo sai do desfazer'); }
});
test('cópias das primeiras versões, sem os ajustes juntos, também abrem', () => {
  const { cfg, hist, ...x } = antiga(); x.treinos = x.treinos.slice(0, 2); const S = K.validar({ ...x, prova:'2027-01-30', longo:0, plano:'mediana' }, DIA); assert.deepEqual([S.cfg.dias.g, S.cfg.plano, S.cfg.inicio], [0, 'mediana', I]); assert.ok(!('longo' in S) && !('prova' in S) && !('plano' in S));
});
test('quem abre pela primeira vez entra no plano novo, e cópia estragada é recusada', () => {
  const S = K.migrar(structuredClone(K.VAZIO), '2027-03-02'); assert.equal(S.cfg.inicio, '2027-03-01'); assert.deepEqual(S.hist, []); assert.equal(S.cfg.prog, null);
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
  const r = H.cruzar(g, { corridas:[{ d:'2027-01-11', km:5, seg:2200 }], treinos:[] }, () => 'B'); assert.deepEqual(r.corridas.map(c => [c.d, c.marcar]), [['2027-01-13', true], ['2027-01-11', false]]); assert.deepEqual(r.treinos.map(t => [t.t, t.novo]), [['B', true]]);
});
test('Garmin: resposta vazia, de erro ou estranha não quebra nem inventa dado', () => {
  for (const t of ['', 'oi', '[', '{{{', '[]', '{}', 'null', '[1,2,"a"]', JSON.stringify([{ activityType:null, startTimeLocal:'x' }, { calendarDate:'<b>', sleepTimeSeconds:100 }, { calendarDate:'2027-01-01', sleepTimeSeconds:null }, { calendarDate:'2027-01-01', lastNightAvg:'9', heartRate:null }])]) { const g = G.lerGarmin(t); assert.deepEqual([g.corridas, g.forca, g.sinais], [[], [], []], t); }
  const meio = G.lerGarmin(`${JSON.stringify(ATIV)}\n{"status":429,"message":"Too Many Requests"}`); assert.deepEqual([meio.corridas.length, meio.falhas], [2, 1], 'erro no meio não some'); assert.equal(G.lerGarmin(JSON.stringify(VFC)+JSON.stringify(RESUMO)).falhas, 0);
  assert.equal(G.lerGarmin('{"status":401,"message":"Unauthorized"}').erro, 'chave'); assert.equal(G.lerGarmin('429 Too Many Requests').erro, 'limite');
  assert.deepEqual(G.juntarSinais([{ d:'2027-01-01', sono:400, fc:50 }], [{ d:'2027-01-01', sono:410 }, { d:'2026-12-31', fc:51 }]), [{ d:'2026-12-31', fc:51 }, { d:'2027-01-01', sono:410, fc:50 }]);
  assert.equal(G.juntarSinais([], Array.from({ length:90 }, (_, i) => ({ d:R.somaDias('2027-01-01', i), fc:50 }))).length, 60);
});
// Na versão anterior, 60 mil colchetes levavam perto de um minuto, com a tela parada.
test('texto colado quebrado e enorme não trava, e o que veio inteiro no meio dele entra', () => {
  const t0 = performance.now(); for (const x of ['['.repeat(6e4), '{"a":"b" "c} '.repeat(5e3), '[[[[[[[[x]]]]]]]] '.repeat(3e3), `D|${'a'.repeat(1e5)} 12:30|x|1|y`]) { assert.deepEqual([G.lerGarmin(x).atividades, H.lerTexto(x).corridas.length], [0, 0]); }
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
// Conferido em 29/12/2026: o arquivo é idêntico ao que gerar-sdk.sh monta com o pacote oficial 1.21.0. Trocou a versão? Atualize aqui.
const SDK_SHA = '6d57228eeb8f00f677ca77329dc7711374cdf98518574cfc1435278c18055f12';
test('publicação: ações presas ao código conferido, biblioteca da IA intacta e página sem permissão sobrando', () => {
  const ler = f => readFileSync(new URL('../'+f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), usos = [...ler('.github/workflows/publicar.yml').matchAll(/uses: *(\S+)/g)].map(m => m[1]);
  assert.equal(usos.length, 5); for (const u of usos) assert.match(u, /^actions\/[\w-]+@[0-9a-f]{40}$/);
  assert.equal(createHash('sha256').update(ler('app/vendor/anthropic.js')).digest('hex'), SDK_SHA, 'app/vendor/anthropic.js mudou');
  const p = Object.fromEntries(/Content-Security-Policy" content="([^"]+)"/.exec(ler('app/index.html'))[1].split(';').map(x => x.trim().split(' ')).map(([k, ...v]) => [k, v.join(' ')]));
  assert.deepEqual([p['default-src'], p['script-src'], p['connect-src'], p['img-src'], p['font-src'], p['object-src'], p['frame-src'], p['base-uri'], p['form-action']], ["'self'", "'self'", "'self' https://api.anthropic.com", "'self' data:", 'https://fonts.gstatic.com', "'none'", "'none'", "'none'", "'none'"]);
});
test('nome novo em todo lugar que a pessoa vê, chaves antigas no armazenamento', () => {
  const ler = f => readFileSync(new URL('../app/'+f, import.meta.url), 'utf8'), m = JSON.parse(ler('manifest.webmanifest')); assert.deepEqual([m.name, m.short_name], ['Treino Híbrido', 'Híbrido']);
  assert.match(ler('index.html'), /<title>Treino Híbrido<\/title>[\s\S]*apple-mobile-web-app-title" content="Híbrido"/); assert.match(ler('telas.js'), /'raia\.v1'/);
  for (const f of readdirSync(new URL('../app/', import.meta.url)).filter(f => /\.(js|html|css|webmanifest)$/.test(f))) assert.ok(!/Raia/.test(ler(f)), `nome antigo em ${f}`);
});
