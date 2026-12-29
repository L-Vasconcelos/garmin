// Assistente: entende um pedido em texto livre e responde com as mesmas operações dos botões.
// Ele nunca grava nada. As mudanças rodam em uma cópia dos ajustes e só valem depois que você confere e aplica.
// A chave da API é sua, fica só neste aparelho (fora da cópia de segurança) e vai apenas para api.anthropic.com.
import * as P from './plano.js';
import { OPS, comparar, avisos, DO_CORPO, Recusa, hora } from './ajustes.js';

const CH = 'raia.chave', MO = 'raia.modelo';
export const MODELOS = { 'claude-opus-5-5':'Opus 5.5, entende melhor', 'claude-sonnet-5-5':'Sonnet 5.5, intermediário', 'claude-haiku-5-5':'Haiku 5.5, o mais barato' };
export const chave = { ler:() => localStorage.getItem(CH) || '', por:v => v ? localStorage.setItem(CH, v) : localStorage.removeItem(CH) };
export const modelo = { ler:() => MODELOS[localStorage.getItem(MO)] ? localStorage.getItem(MO) : 'claude-opus-5-5', por:v => localStorage.setItem(MO, v) };

const campo = v => {
  if (typeof v === 'string') { const o = v.startsWith('?'), t = v.replace(/^\?/, ''); return [/^lista de números/.test(t) ? { type:'array', items:{ type:'integer' } } : /^lista/.test(t) ? { type:'array', items:{ type:'string' }, description:t } : /^(número|segundos)/.test(t) ? { type:'number', description:t } : /^verdadeiro/.test(t) ? { type:'boolean', description:t } : { type:'string', ...(t ? { description:t } : {}) }, o]; }
  const o = v.includes('?'), l = v.filter(x => x !== '?'); return Array.isArray(l[0]) ? [{ type:'array', items:{ type:'string', enum:l[0] } }, o] : [typeof l[0] === 'number' ? { type:'number', enum:l } : { type:'string', enum:l }, o];
};
export const FERRAMENTAS = Object.entries(OPS).map(([name, o]) => {
  const properties = {}, required = []; for (const [k, v] of Object.entries(o.p)) { const [s, op] = campo(v); properties[k] = s; if (!op) required.push(k); }
  return { name, description:o.d, input_schema:{ type:'object', properties, required, additionalProperties:false } };
});

const SISTEMA = `Você é o assistente de ajustes do Treino Híbrido, um app que junta musculação, corrida e dieta para perder gordura mantendo músculo e evoluir na corrida. O plano é um bloco de 6 semanas, sem prova: musculação A (perna, um lado de cada vez), B (superiores) e C (perna pesada), mais D e E, curtos e só de superiores, se a pessoa quiser 4 ou 5 dias (ferramenta semana), corrida leve, forte e longa e uma corrida coringa opcional. Os exercícios vêm em blocos de 1 ou 2 na mesma seção da academia. A pessoa escreve o que quer mudar e você traduz em chamadas de ferramenta.

Como trabalhar:
- Use as ferramentas para toda mudança. O app confere as regras, recalcula o resto e mostra antes e depois; a pessoa decide se aplica. Você só propõe, então não diga que a mudança já foi feita.
- Faça só o que foi pedido. Se a ferramenta devolver um aviso que pesa, conte em uma frase. Se ela recusar, tente outra saída dentro do mesmo pedido ou explique o motivo.
- Se faltar uma informação que muda o resultado, pergunte em uma frase em vez de adivinhar. Se o pedido for uma pergunta sobre o plano, responda sem usar ferramenta.
- Mantenha nas listas completas (poupar, nao_como) o que já estava marcado, a menos que a pessoa peça para tirar.
- Os dois exercícios de um bloco devem trabalhar músculos diferentes e ficar na mesma seção da academia. Não proponha trincas. A corrida forte e a longa não devem cair em dias seguidos nem no dia seguinte à perna pesada.
- Dor: use poupar. Dor forte, inchaço, dor no peito, tontura ou falta de ar: diga para parar e procurar atendimento, sem propor treino.
- Se o contexto disser que a dieta está sem conta, não fale de calorias, gramas, cortes nem suplementos: sugira um nutricionista.
- As metas de calorias e proteína e as gramas dos pratos ficam só no aparelho, porque dariam para calcular o peso da pessoa. Nas respostas das ferramentas esses números vêm como [oculto]. Não estime e não peça o peso: a pessoa vê os números na conferência e, quando o app recusa, no motivo que aparece junto da sua resposta. Se ela só quiser saber um número, diga que está em Comida. Se pedirem mais ou menos proteína sem dizer quanto, pergunte quantos gramas por dia.
- Não passe de 400 kcal de corte além da dieta, não indique remédios nem hormônios e não faça diagnóstico.

Responda em português do Brasil, em até três frases simples, sem listas, sem markdown e sem emojis.`;

// As metas e as gramas saem do peso: com elas daria para chegar nele. No plano enviado elas não aparecem, e na resposta
// de uma ferramenta todo número seguido de kcal ou grama vira [oculto].
const NUM = String.raw`\d+(?:[.,]\d+)*`, METAS = new RegExp(`${NUM}(?:(?:,\\s*|\\s+(?:a|e|em|por)\\s+)${NUM})*\\s*(kcal|calorias|gramas?|g)\\b`, 'g');
export const semMetas = t => String(t).replace(METAS, '[oculto] $1');
// O app limita um corte ao mínimo da pessoa, e aí o ajuste também sai do corpo. Vai só o número que alguém escolheria, de 50 em 50.
const ajuste = k => !k ? 'sem ajuste de calorias' : k%50 ? `com ${k < 0 ? 'corte' : 'acréscimo'} de calorias` : `ajuste de ${k} kcal por dia em relação à dieta original`;

// Um prato que não fecha a meta sai do cardápio, então a lista de pratos também muda com o corpo. O que vai para a API é montado
// como se o perfil estivesse vazio. Quem não tem conta de calorias já não tem meta nenhuma.
const neutro = c => P.semConta(c.perfil) ? c : { ...c, perfil:null };

export function contexto(c, extra = {}) {
  const X = P.montar(neutro(c)), ids = l => l.map(([k, x]) => `${k}=${x.n}`).join('; ');
  return [`Hoje: ${extra.hoje}, ${P.DIAS[new Date(extra.hoje+'T12:00').getDay()].toLowerCase()}. ${extra.semana || ''}`,
    `Formato do treino de força: ${c.prog ? `montado no questionário (${P.ESTILOS[c.prog.estilo].toLowerCase()}, objetivo ${c.prog.obj}, ${c.prog.min} min, nível ${c.prog.nivel})` : 'plano de 6 semanas, em pares na mesma seção'}`,
    ...Object.keys(X.TREINOS).map(t => `Musculação ${t} (${X.TREINOS[t].dia}, ${X.TREINOS[t].min} min): ${X.TREINOS[t].tri.map((x, i) => `bloco ${i+1} [${x.ex.map(e => `${e} ${X.EX[e].r.join('-')}`).join(', ')}], ${P.voltas(x, 3)} séries, ${x.desc}s`).join(' | ')}`),
    `Dias (0 domingo a 6 sábado; l leve, q forte, x coringa opcional, g longa): ${JSON.stringify(c.dias)}`,
    `Séries por músculo na semana: ${Object.entries(P.series(X, c)).map(([k, v]) => `${k} ${v}`).join(', ')}`,
    `Poupar: ${c.poupar.join(', ') || 'nada'}. Equipamento: ${c.equip}. Foco: ${c.foco || 'nenhum'}. Tempo por treino: ${c.tempo || 'padrão'}. Peso das séries: ${c.carga ? 'a pessoa anota' : 'a pessoa não anota'}`,
    `Bloco de ${X.SEMANAS.length} semanas começando em ${c.inicio}, com teste de 5 km na última. ${P.semTempos(c) ? 'Tempos de 5 e 10 km: a pessoa ainda não informou, e os ritmos são de exemplo' : `Tempos atuais em segundos: ${JSON.stringify(c.marca)}`}. Volume: ${c.volume}%`,
    `Ritmos em s/km: ${Object.entries(X.RITMOS).map(([k, r]) => `${k} ${r.f.join('-')}`).join(', ')}. Km por semana, sem a coringa: ${X.SEMANAS.map(P.kmSemana).join(', ')}`,
    P.semConta(c.perfil) ? `Dieta: sem conta de calorias nem gramas para esta pessoa. Refeições: ${c.refs}. Não come: ${c.fora.join(', ') || 'sem restrição'}` : `Dieta: ${c.plano}, perfil ${c.perfil ? 'preenchido' : 'não preenchido, metas de exemplo'}, ${ajuste(c.kcal)}${c.prot ? ', proteína escolhida à mão' : ''}. Refeições: ${c.refs}. Não come: ${c.fora.join(', ') || 'sem restrição'}`,
    `Horários: ${Object.entries(c.horas).map(([k, v]) => `${k} ${hora(v)}`).join(', ')}`,
    `Pratos: ${X.REFS.map(r => `${r}: ${X.CARDAPIO[r].map(o => `${o.id}=${o.n} (${o.i.join(',')})`).join('; ')}`).join(' || ')}`,
    `Exercícios: ${Object.entries(X.EX).map(([k, e]) => `${k}=${e.n}/${e.m}/${e.q}`).join('; ')}`, `Alimentos: ${ids(Object.entries(X.ALIMENTOS))}`, `Suplementos: ${X.SUPLEMENTOS.map(s => `${s.id}=${s.n}`).join('; ')}`,
    extra.tendencia != null ? `Tendência do peso: ${extra.tendencia.toFixed(2)} kg por semana` : ''].filter(Boolean).join('\n');
}

const validar = (nome, p) => {
  const f = FERRAMENTAS.find(x => x.name === nome); if (!f) return 'ferramenta desconhecida'; if (!p || typeof p !== 'object') return 'parâmetros inválidos'; const s = f.input_schema;
  for (const k of s.required) if (p[k] === undefined) return `faltou ${k}`;
  for (const [k, v] of Object.entries(p)) { const t = s.properties[k]; if (!t) return `${k} não existe`; if (v === null) continue; if (t.type === 'array' ? !Array.isArray(v) : t.type === 'integer' ? !Number.isInteger(v) : typeof v !== t.type) return `${k} deveria ser ${t.type}`; if (t.enum && !t.enum.includes(v)) return `${k} deve ser um de: ${t.enum.join(', ')}`; }
  return null;
};
export class Falha extends Error {}
// conversa: mensagens anteriores desta mesma conversa, para responder a uma pergunta do assistente.
export async function perguntar(texto, c0, extra, conversa = [], criar = null) {
  const { default:Anthropic } = criar ? { default:null } : await import('./vendor/anthropic.js');
  const mod = modelo.ler(), cli = criar ? criar() : new Anthropic({ apiKey:chave.ler(), dangerouslyAllowBrowser:true, timeout:90e3, maxRetries:1 });
  const ms = [...conversa, { role:'user', content:`${conversa.length ? '' : `<plano_atual>\n${contexto(c0, extra)}\n</plano_atual>\n\n`}${texto}` }]; let c = structuredClone(c0), ops = []; const recusas = new Set(); // motivos que a IA recebeu sem os números, para a tela mostrar inteiros
  try {
    for (let i = 0; i < 6; i++) {
      const r = await cli.beta.messages.create({ model:mod, max_tokens:8000, system:SISTEMA, tools:FERRAMENTAS, messages:ms, output_config:{ effort:'low' }, cache_control:{ type:'ephemeral' },
        // Se o filtro de segurança recusar por engano, a própria API tenta outro modelo. O Haiku não tem esse recurso.
        ...(mod === 'claude-haiku-5-5' ? {} : { betas:['server-side-fallback-2026-07-01'], fallbacks:'default' }) });
      if (r.stop_reason === 'refusal') throw new Falha('O assistente não quis responder a esse pedido. Tente escrever de outro jeito ou use os botões.');
      if (r.stop_reason === 'max_tokens') throw new Falha('A resposta ficou longa demais. Peça uma mudança de cada vez.');
      ms.push({ role:'assistant', content:r.content });
      const usos = r.content.filter(b => b.type === 'tool_use');
      if (!usos.length) return { texto:r.content.filter(b => b.type === 'text').map(b => b.text).join(' ').trim(), c, ops, recusas:[...recusas], conversa:ms };
      ms.push({ role:'user', content:usos.map(u => {
        const erro = validar(u.name, u.input); if (erro) return { type:'tool_result', tool_use_id:u.id, is_error:true, content:erro };
        try { const n = structuredClone(c); OPS[u.name].f(n, u.input, extra.hoje); const d = P.arrumar(n), mudou = comparar(c, d).length, a = avisos(d, c, extra.hoje, DO_CORPO), m = mudou ? comparar(neutro(c), neutro(d)).filter(x => x.onde !== 'Seus dados') : [];
          // Peso, altura e idade guardados no perfil não vão para a API: ela só fica sabendo que mudaram.
          if (JSON.stringify(c.perfil) !== JSON.stringify(d.perfil)) m.push({ onde:'Seus dados', de:'antes', para:'atualizados' }); c = d; if (mudou) ops.push({ op:u.name, p:u.input });
          return { type:'tool_result', tool_use_id:u.id, content:semMetas((mudou ? `Proposta montada: ${m.slice(0,30).map(x => `${x.onde}: ${x.de} -> ${x.para}`).join('; ') || 'a mudança aparece na conferência'}` : 'Nada mudou: o plano já está assim.') + (a.length ? ` Avisos: ${a.join(' ')}` : '')) }; }
        catch (e) { const t = e instanceof Recusa ? e.api || semMetas(e.message) : 'Não consegui aplicar com esses parâmetros.'; if (e instanceof Recusa && t !== e.message) recusas.add(e.message); return { type:'tool_result', tool_use_id:u.id, is_error:true, content:t }; }
      }) });
    }
    throw new Falha('O pedido ficou complexo demais. Peça uma mudança de cada vez.');
  } catch (e) {
    if (e instanceof Falha || !Anthropic) throw e;
    if (e instanceof Anthropic.AuthenticationError) throw new Falha('A chave não foi aceita. Confira se copiou inteira.');
    if (e instanceof Anthropic.PermissionDeniedError) throw new Falha('Essa chave não tem permissão para usar este modelo.');
    if (e instanceof Anthropic.RateLimitError) throw new Falha('Muitos pedidos agora. Espere um minuto e tente de novo.');
    if (e instanceof Anthropic.BadRequestError) throw new Falha(/credit|billing/i.test(e.message) ? 'A conta da API está sem crédito.' : 'A API recusou o pedido. Tente escrever de outro jeito.');
    if (e instanceof Anthropic.APIConnectionError) throw new Falha('Sem conexão com o assistente. Os botões continuam funcionando.');
    if (e instanceof Anthropic.APIError) throw new Falha('O assistente está fora do ar agora. Tente mais tarde ou use os botões.');
    throw new Falha('Algo deu errado com o assistente. Use os botões por enquanto.');
  }
}
