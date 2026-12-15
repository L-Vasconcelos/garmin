// node --test ferramentas/testes.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../app/regras.js';
import { EX, TREINOS, SEMANAS } from '../app/dados-treino.js';
import { CARDAPIO, METAS } from '../app/dados-dieta.js';

const P = '2027-02-28', semana = (s, p = P, l = 6) => [0,1,2,3,4,5,6].map(k => R.agenda(R.somaDias(s, k), p, l));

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
  assert.equal(R.agenda('2026-12-27', P, 0).corrida.tipo, 'g'); assert.equal(R.agenda('2026-12-26', P, 0).corrida, null);
});
test('volume de corrida nunca passa de 15% acima do maior volume anterior', () => {
  let m = 0; for (const s of SEMANAS) { const t = s.q.km+s.l.km+s.g.km; if (m) assert.ok(t <= m*1.15, `${m} -> ${t}`); m = Math.max(m, t); }
});
test('exercícios e trocas existem', () => {
  for (const t of Object.values(TREINOS)) for (const x of t.tri) { assert.equal(x.ex.length, 3); x.ex.forEach(e => assert.ok(EX[e], e)); }
  for (const [k, e] of Object.entries(EX)) e.t.forEach(x => assert.ok(EX[x] && x !== k, `${k}>${x}`));
});
test('tempo estimado cabe em 50 minutos', () => {
  for (const [k, t] of Object.entries(TREINOS)) {
    const min = (5*60 + t.tri.reduce((a, x) => a + 3*(3*40 + 2*20 + x.desc), 0))/60;
    assert.ok(min <= 50, `${k} ${min}`); assert.ok(Math.abs(min - t.min) <= 3, `${k} estimado ${min}, escrito ${t.min}`);
  }
});
test('posição na sessão', () => {
  const T = TREINOS.A.tri;
  assert.deepEqual(R.posicao(0,T,3), { fim:false, total:27, t:0, v:0, l:0 }); assert.deepEqual(R.posicao(4,T,3), { fim:false, total:27, t:0, v:1, l:1 });
  assert.deepEqual(R.posicao(9,T,3), { fim:false, total:27, t:1, v:0, l:0 }); assert.ok(R.posicao(27,T,3).fim);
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
