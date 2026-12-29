// Dados do Garmin Connect. A API pessoal da Garmin recusa chamadas do navegador, então quem busca é o app Atalhos do iPhone:
// ele guarda a chave, faz as chamadas e copia as respostas; a pessoa cola aqui. O app nunca vê a chave.
// Os nomes dos campos vêm da documentação oficial, lida em 28/12/2026
// (https://developer.garmin.com/gc-developer-program/personal/swagger-docs/). As atividades já foram lidas com uma chave de verdade; sono e coração, ainda não.
import { lerData, isoDia } from './saude.js';

// O atalho cola as respostas uma embaixo da outra. Aqui cada bloco { } ou [ ] é separado, com ou sem texto entre eles.
// Texto quebrado faz a leitura recomeçar em cada colchete. Para um texto enorme não travar a tela, há um limite de letras
// lidas no total, que dá para reler 50 vezes um texto de 1 milhão de letras. A Garmin não passa de uns 10 níveis de colchetes.
const LETRAS_LIDAS = 5e7, NIVEIS = 60;
export function blocosJson(txt) {
  const r = []; let i = 0, lidas = 0;
  while (i < txt.length && lidas < LETRAS_LIDAS) {
    if (txt[i] !== '{' && txt[i] !== '[') { i++; continue; }
    let n = 0, aspas = false, j = i, fim = 0;
    for (; j < txt.length && n <= NIVEIS; j++) {
      const c = txt[j]; if (aspas) { if (c === '\\') j++; else if (c === '"') aspas = false; continue; }
      if (c === '"') aspas = true; else if (c === '{' || c === '[') n++; else if ((c === '}' || c === ']') && !--n) { fim = j+1; break; }
    }
    lidas += j-i+1;
    // Colchete solto no meio de um texto não é resposta: pula só ele e continua procurando.
    if (fim) try { r.push(JSON.parse(txt.slice(i, fim))); i = fim; continue; } catch { lidas += fim-i+500; } // cada tentativa que falha custa bem mais do que ler as letras
    i++;
  }
  return r;
}
const n = (x, a, b) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b ? x : null, dia = x => /^\d{4}-\d\d-\d\d$/.test(String(x ?? '').slice(0, 10)) ? String(x).slice(0, 10) : null;

// Devolve corridas e treinos de força no mesmo formato do app Saúde, para usar a mesma conferência, e os sinais do corpo por dia.
export function lerGarmin(txt) {
  const corridas = [], forca = [], S = {}, vistos = new Set(); let atividades = 0;
  const sinal = (d, x) => { if (!d) return; const l = Object.entries(x).filter(([, v]) => v !== null); if (l.length) Object.assign(S[d] ||= { d }, Object.fromEntries(l)); };
  const atividade = a => {
    if (a.activityId != null) { if (vistos.has(a.activityId)) return; vistos.add(a.activityId); } atividades++;
    const tipo = String(a.activityType?.typeKey ?? a.activityType ?? ''), ini = lerData(a.startTimeLocal), m = n(a.distance, 0, 2e5) || 0, dur = n(a.duration, 1, 86400) || 0; if (Number.isNaN(ini) || !dur) return;
    const fc = n(a.averageHR, 30, 240), fcmax = n(a.maxHR, 30, 250), x = { d:isoDia(ini), ini, fc:fc && Math.round(fc), fcmax:fcmax && Math.round(fcmax) };
    // Tempo em movimento, quando ele faz sentido: na esteira e em alguns relógios ele vem zerado ou pela metade.
    const mov = n(a.movingDuration, dur*.6, dur), seg = Math.round(mov || dur);
    if (/run/i.test(tipo)) { if (m >= 900) corridas.push({ ...x, km:Math.round(m/10)/100, seg }); } else if (/strength/i.test(tipo)) forca.push({ ...x, fim:ini + Math.round(dur*1000) });
  };
  const andar = (x, f = 0) => {
    if (!x || typeof x !== 'object' || f > 8) return; if (Array.isArray(x)) return x.forEach(y => andar(y, f+1));
    if (x.startTimeLocal && x.activityType) return atividade(x);
    const d = dia(x.calendarDate);
    if ('sleepTimeSeconds' in x) sinal(d, { sono:n(x.sleepTimeSeconds, 1, 86400) && Math.round(x.sleepTimeSeconds/60) });
    if ('lastNightAvg' in x) sinal(d, { vfc:n(x.lastNightAvg, 1, 300), vmin:n(x.baseline?.balancedLow, 1, 300), vs:typeof x.status === 'string' && /^(POOR|LOW|UNBALANCED|BALANCED)$/.test(x.status) ? x.status : null });
    const fc = n(x.heartRate?.restingValue ?? x.restingHeartRate, 25, 130); if (fc) sinal(d, { fc });
    Object.values(x).forEach(y => andar(y, f+1));
  };
  const blocos = blocosJson(String(txt)); blocos.forEach(b => andar(b));
  return { blocos:blocos.length, atividades, corridas:corridas.sort((a, b) => a.ini-b.ini), forca:forca.sort((a, b) => a.ini-b.ini), fc:[], sinais:Object.values(S).sort((a, b) => a.d < b.d ? -1 : 1),
    // falhas: respostas de erro no meio das que deram certo, uma por chamada que a Garmin recusou.
    falhas:blocos.filter(b => b && !Array.isArray(b) && (Number(b.status ?? b.statusCode ?? b.httpStatusCode) >= 400 || typeof b.error === 'string')).length,
    // Respostas de erro vêm no lugar dos dados. Os textos mais comuns são de chave vencida ou limite de uso.
    erro:/\b40[13]\b|unauthorized|forbidden|expired|invalid.{0,12}(token|key)/i.test(txt) ? 'chave' : /\b429\b|too many/i.test(txt) ? 'limite' : null };
}
// Junta os sinais novos com os guardados: o que chegou agora vale mais, e ficam os últimos 60 dias.
export function juntarSinais(velhos, novos) {
  const m = new Map((velhos || []).map(x => [x.d, x])); for (const x of novos) m.set(x.d, { ...m.get(x.d), ...x });
  return [...m.values()].sort((a, b) => a.d < b.d ? -1 : 1).slice(-60);
}
