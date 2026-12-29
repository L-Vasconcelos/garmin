// Ponte entre o Treino Híbrido e a API pessoal da Garmin, que recusa chamadas feitas por uma página. Roda como função na Vercel.
// Recebe a chave, ou o acesso de 24 horas que ela rendeu, pergunta à Garmin e devolve só o que o app usa.
// Não guarda nem registra nada: não há banco nem console aqui, e a resposta de erro nunca repete o que chegou.
const APP = 'https://l-vasconcelos.github.io', GARMIN = 'https://personal.connectapi.garmin.com';
const TROCAR = '/personalapitoken-service/personal-api/personal-api-key/token', LISTAR = '/activitylist-service/activities/search/activities?start=0&limit=99&startDate=';
const segredo = x => typeof x === 'string' && /^[\x21-\x7e]{8,8000}$/.test(x), dia = x => typeof x === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x);

const CORS = { 'Access-Control-Allow-Origin':APP, Vary:'Origin' }, SO_AGORA = { 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' };
const responder = (status, corpo) => Response.json(corpo, { status, headers:{ ...CORS, ...SO_AGORA } });
// Só a página do app é atendida. O navegador de quem abrir outra página nem chega a mandar a chave.
const deFora = pedido => pedido.headers.get('origin') === APP ? null : new Response(null, { status:403, headers:{ Vary:'Origin', ...SO_AGORA } });

const garmin = (caminho, acesso, method = 'GET') => fetch(GARMIN + caminho, { method, headers:{ Authorization:acesso }, redirect:'error', signal:AbortSignal.timeout(12000) });
// O que a resposta da Garmin quer dizer para quem usa o app. 403 pode ser barreira contra robôs, e não chave errada.
const motivo = (r, seRecusar) => r.status === 401 ? seRecusar : r.status === 403 ? 'barrada' : r.status === 429 ? 'limite' : 'garmin';
const CODIGO = { pedido:400, chave:401, acesso:401, limite:429, barrada:502, garmin:502 }, negar = (erro, acesso) => responder(CODIGO[erro], { erro, ...(acesso && { acesso }) });

// Só corridas e musculação, e só os campos que o app lê. Nome, lugar, trajeto e fotos param aqui.
const CAMPOS = ['activityId','startTimeLocal','distance','duration','movingDuration','averageHR','maxHR'];
function enxugar(x, f = 0) {
  if (!x || typeof x !== 'object' || f > 4) return []; if (Array.isArray(x)) return x.flatMap(y => enxugar(y, f+1));
  if (!x.startTimeLocal || !x.activityType) return Object.values(x).flatMap(y => enxugar(y, f+1));
  const activityType = String(x.activityType.typeKey ?? x.activityType); return /run|strength/i.test(activityType) ? [{ activityType, ...Object.fromEntries(CAMPOS.filter(k => ['string','number'].includes(typeof x[k])).map(k => [k, x[k]])) }] : [];
}

export function OPTIONS(pedido) { return deFora(pedido) || new Response(null, { status:204, headers:{ ...CORS, 'Access-Control-Allow-Methods':'POST', 'Access-Control-Allow-Headers':'Content-Type', 'Access-Control-Max-Age':'86400' } }); }

// Pedido: { chave, desde } ou { acesso, desde }. Resposta: { atividades, acesso } ou { erro }. acesso só vem quando é novo, também junto de um erro,
// para o app não precisar trocar a chave de novo.
export async function POST(pedido) {
  const fora = deFora(pedido); if (fora) return fora; let p = null; try { const t = await pedido.text(); if (t.length < 20000) p = JSON.parse(t); } catch {}
  const usa = segredo(p?.acesso) ? p.acesso : null; if (!dia(p?.desde) || !(usa || segredo(p.chave))) return negar('pedido');
  let novo = null;
  try {
    if (!usa) { const r = await garmin(TROCAR, `ApiKey ${p.chave}`, 'POST'); if (!r.ok) return negar(motivo(r, 'chave')); const t = (await r.text()).trim(); if (!segredo(t)) return negar('garmin'); novo = t; }
    const r = await garmin(LISTAR + p.desde, `Bearer ${usa || novo}`); if (!r.ok) return negar(motivo(r, usa ? 'acesso' : 'barrada'), novo);
    const x = JSON.parse(await r.text() || '[]'), atividades = enxugar(x); if (!atividades.length && !Array.isArray(x)) return negar('garmin', novo);
    return responder(200, { atividades, ...(novo && { acesso:novo }) });
  } catch { return negar('garmin', novo); }
}
