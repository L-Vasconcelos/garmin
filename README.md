# Treino Híbrido

App de musculação, corrida e dieta para iPhone, em blocos de 6 semanas. Até a versão `raia-7` ele se chamava Raia; as chaves de armazenamento `raia.*` e o nome das versões continuam, para ninguém perder os registros. Funciona sem internet e guarda os dados só no aparelho. A única coisa que sai dele é a chave da Garmin, de quem a ligar, e só na hora da busca. A pessoa muda o plano escrevendo do jeito dela ("mais um treino", "não vou treinar amanhã"), e o app mostra como fica antes de aplicar.

- `app/`: o app (HTML, CSS e JavaScript puros, sem etapa de build).
- `app/plano.js`: plano em uso, ou seja, o plano base mais os ajustes da pessoa. A musculação tem os treinos A, B e C, em blocos de 1 ou 2 exercícios da mesma seção, mais D e E, curtos e só de superiores, para quem quer 4 ou 5 dias. `dias` vale para todas as semanas; `sem`, só para a semana indicada.
- `app/ajustes.js`: cada mudança possível, com as regras que a recusam, o antes e depois e os avisos. Botões e texto livre passam por aqui. O texto livre daqui cuida de comida, dor, equipamento, exercícios e tempos.
- `app/semana.js`: lê os pedidos sobre treinos e corridas: mais, menos, tirar, pôr, mudar de dia, distância, só esta semana ou sempre. O texto chega arrumado por `app/frase.js` (abreviações, datas, erros de digitação). As frases e o que cada uma faz estão em `ferramentas/frases.mjs`.
- `app/copia.js`: lê dados de versões antigas e confere a cópia de segurança.
- `app/garmin.js`: busca as corridas e a musculação do relógio pela ponte e decide o que entra sozinho. Também lê o que for colado do app Atalhos.
- `ponte/`: função na Vercel que repassa a busca à API pessoal da Garmin, porque ela recusa chamadas feitas por uma página. Só atende o endereço do app, devolve só os campos usados e não guarda nem registra nada. A chave fica no aparelho, fora da cópia de segurança. Para publicar: copie a pasta para fora deste repositório, rode nela `vercel link --project ponte-treino-hibrido` e depois `vercel deploy --prod`. Não apague esse projeto na Vercel enquanto o app apontar para ele: outra pessoa poderia pegar o endereço e receber a chave.
- `app/perfil.js`: calcula calorias e proteína com peso, altura, idade e sexo, e guarda os limites de segurança. Sem perfil, valem as metas de exemplo de `app/dados-dieta.js`.
- `app/porcoes.js`: calcula as gramas de cada prato.
- `app/dados-treino.js`: exercícios, treinos, bloco de corrida, dietas em texto e estudos.
- `app/dados-dieta.js`: cardápios gerados. Para mudar, edite `ferramentas/gerar-dieta.mjs` e rode `node ferramentas/gerar-dieta.mjs`.
- `ferramentas/testes.mjs`: `node --test ferramentas/testes.mjs`. `ferramentas/copia-raia7.json` é uma cópia da versão antiga, com dados inventados, usada nos testes.

Ver no computador: `python -m http.server 5178 --directory app` e abrir http://localhost:5178.

A cada publicação, aumente `VERSAO` em `app/sw.js`; sem isso o iPhone continua com a versão antiga.

## Instalar no iPhone
1. Abra o endereço no Safari.
2. Toque em Compartilhar e depois em Adicionar à Tela de Início.
3. Abra pelo ícone uma vez com internet. Depois disso funciona offline.
4. Na primeira abertura, preencha peso, altura, idade e sexo para a dieta ser calculada para você (dá para pular e mudar depois em Evolução > Ajustar plano > Seus dados).
