# Raia

App de treino em trincas, corrida e dieta para iPhone. Funciona sem internet e guarda os dados só no aparelho.

- `app/`: o app (HTML, CSS e JavaScript puros, sem etapa de build).
- `app/dados-treino.js`: exercícios, treinos, plano de corrida, dietas em texto e fontes.
- `app/dados-dieta.js`: cardápios gerados. Para mudar, edite `ferramentas/gerar-dieta.mjs` e rode `node ferramentas/gerar-dieta.mjs`.
- `ferramentas/testes.mjs`: `node --test ferramentas/testes.mjs`.

Ver no computador: `python -m http.server 5178 --directory app` e abrir http://localhost:5178.

A cada publicação, aumente `VERSAO` em `app/sw.js`; sem isso o iPhone continua com a versão antiga.

## Instalar no iPhone
1. Abra o endereço no Safari.
2. Toque em Compartilhar e depois em Adicionar à Tela de Início.
3. Abra pelo ícone uma vez com internet. Depois disso funciona offline.
