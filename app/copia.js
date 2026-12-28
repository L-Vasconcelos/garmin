// Formato dos dados guardados: leitura de versões antigas e conferência da cópia de segurança. Sem tela, para os testes cobrirem tudo.
import { LETRAS, arrumar, montar, eAntigo, inicioPara } from './plano.js';

export const VAZIO = { v:1, cfg:null, hist:[], pesos:[], cinturas:[], treinos:[], corridas:[], sinais:[], dias:{}, opc:{}, sessao:null, backup:null, visto:null, adiado:null, garmin:null };
// As primeiras versões guardavam prova, dia do longão e dieta soltos; depois eles foram para os ajustes.
// Quem vinha do plano com prova entra no plano de 6 semanas. Um treino montado no questionário não se perde: fica no desfazer.
export function migrar(S, hoje) {
  if (!S.cfg) S.cfg = S.prova ? { prova:S.prova, plano:S.plano, dias:{ g:S.longo === 0 ? 0 : 6 } } : {};
  const velho = eAntigo(S.cfg) ? S.cfg : null; S.cfg = arrumar(S.cfg); S.cfg.inicio ||= inicioPara(hoje);
  if (velho) {
    const l = (Array.isArray(S.hist) ? S.hist : []).filter(h => h?.antes && typeof h.antes === 'object').map(h => ({ ...h, antes:arrumar(h.antes) }));
    if (velho.prog) {
      const antes = arrumar({ ...S.cfg, prog:velho.prog, dias:{ ...velho.dias, x:null }, foco:velho.foco, slots:velho.slots, faixa:velho.faixa, desc:velho.desc });
      if (antes.prog) l.unshift({ d:hoje, txt:'Plano novo de 6 semanas', antes });
    }
    // Mudanças que só mexiam nos treinos antigos não têm mais o que desfazer; as de comida, perfil e horários continuam.
    let atual = JSON.stringify(S.cfg); S.hist = l.filter(h => { const x = JSON.stringify(h.antes), muda = x !== atual; atual = x; return muda; }).slice(0, 15);
  }
  delete S.prova; delete S.longo; delete S.plano; return S;
}

const dia = s => /^\d{4}-\d\d-\d\d$/.test(s), n = x => typeof x === 'number' && Number.isFinite(x);
// Confere uma cópia inteira antes de trocar o que está no app. Aceita letras de treino e exercícios que já saíram do plano:
// eles continuam no catálogo, porque os registros antigos usam.
export function validar(x, hoje) {
  if (!x || x.v !== 1 || (x.cfg ? typeof x.cfg !== 'object' : !dia(x.prova))) throw new Error('cópia inválida');
  const S = migrar({ ...structuredClone(VAZIO), ...structuredClone(x), sessao:null }, hoje), E = montar(S.cfg).EX, id = v => typeof v === 'string' && Object.hasOwn(E, v);
  const ok = ['pesos','cinturas','treinos','corridas'].every(k => Array.isArray(S[k]))
    && S.pesos.every(p => dia(p.d) && n(p.kg)) && S.cinturas.every(p => dia(p.d) && n(p.cm)) && S.corridas.every(c => dia(c.d) && n(c.km) && n(c.seg) && (!c.fc || n(c.fc)))
    && S.treinos.every(t => dia(t.d) && LETRAS.includes(t.t) && n(t.id) && n(t.ini) && n(t.fim) && (!t.fc || n(t.fc)) && Array.isArray(t.log) && t.log.every(y => id(y.ex) && n(y.reps) && (y.kg === null || n(y.kg))));
  if (!ok) throw new Error('cópia inválida');
  // Dados do relógio: entram só os campos conhecidos, e um dia estragado não impede de abrir a cópia.
  S.sinais = (Array.isArray(S.sinais) ? S.sinais : []).filter(z => z && dia(z.d)).slice(-60).map(z => ({ d:z.d, ...Object.fromEntries(['sono','fc','vfc','vmin'].filter(k => n(z[k])).map(k => [k, z[k]])), ...(/^[A-Z]{3,10}$/.test(z.vs) ? { vs:z.vs } : {}) }));
  S.garmin = n(S.garmin) ? S.garmin : null;
  S.hist = (Array.isArray(S.hist) ? S.hist : []).slice(0, 15).filter(h => dia(h.d) && h.antes).map(h => ({ d:h.d, txt:String(h.txt).slice(0, 200), antes:arrumar(h.antes) }));
  return S;
}
