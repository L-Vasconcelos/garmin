# Treino Híbrido

App de musculação, corrida e dieta para iPhone, em blocos de 6 semanas. Até a versão `raia-7` ele se chamava Raia; as chaves de armazenamento `raia.*` e o nome das versões continuam, para ninguém perder os registros. Funciona sem internet e guarda os dados só no aparelho. Só o assistente opcional com IA envia algo: veja `app/assistente.js`.

- `app/`: o app (HTML, CSS e JavaScript puros, sem etapa de build).
- `app/plano.js`: plano em uso, ou seja, o plano base mais os ajustes da pessoa. A musculação é a do plano (A, B e C, em blocos de 1 ou 2 exercícios da mesma seção, mais D e E, curtos e só de superiores, para quem marca 4 ou 5 dias) ou a montada no questionário (`prog`, de 2 a 6 treinos).
- `app/montador.js`: monta um treino novo pelas respostas de Montar meu treino (objetivo, dias, tempo, formato e experiência). Só regras, sem internet.
- `app/ajustes.js`: cada mudança possível, com as regras que a recusam, o antes e depois e os avisos. Botões, texto livre e assistente passam por aqui.
- `app/assistente.js`: assistente opcional com a API da Anthropic. A chave é digitada por quem usa e fica no aparelho. Vão para a API o pedido, o plano e a tendência do peso. Peso, altura, idade, metas de calorias e proteína e gramas dos pratos não vão, a menos que a pessoa escreva no pedido.
- `app/copia.js`: lê dados de versões antigas e confere a cópia de segurança.
- `app/garmin.js`: lê as respostas da API pessoal da Garmin, buscadas pelo app Atalhos e coladas no app. A chave fica só no atalho.
- `app/saude.js`: lê o texto do app Atalhos e o arquivo exportado do app Saúde.
- `app/perfil.js`: calcula calorias e proteína com peso, altura, idade e sexo, e guarda os limites de segurança. Sem perfil, valem as metas de exemplo de `app/dados-dieta.js`.
- `app/porcoes.js`: calcula as gramas de cada prato.
- `app/vendor/anthropic.js`: SDK oficial da Anthropic (licença Apache-2.0), empacotado por `ferramentas/gerar-sdk.sh`.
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
