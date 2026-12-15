# Pendências

Estado em 15/12/2026: versão `raia-4` publicada (plano de corrida se ajusta à data da prova), 34 testes passando. Nada começado e deixado pela metade.

## Próxima etapa: tela de perfil
Decidido em 15/12/2026, para fazer em uma sessão nova. Hoje a dieta parte de calorias e proteína fixas (`METAS`, gerado por `ferramentas/gerar-dieta.mjs`), pensadas para uma pessoa só. Quem for diferente precisa acertar tudo à mão em Ajustar > Comida.

- [ ] Perfil com peso, altura, idade e sexo, preenchido na primeira abertura e editável depois em Evolução > Ajustar plano.
- [ ] Calorias e proteína calculadas a partir do perfil, para os tipos de dia (descanso, treino e longo) e para as dietas Apertada e Mediana.
- [ ] Quem já usa o app não perde nada nem vê a dieta mudar sem conferir antes.
- [ ] Dados do perfil só no aparelho e na cópia de segurança da pessoa. Nunca no repositório, que é público.

A definir antes de programar: a fórmula do gasto e a fonte; como o ajuste de calorias e a correção pela balança (`calibrar`) convivem com o perfil; se o peso registrado atualiza a conta sozinho; o que fazer com menores de 18, gestantes e valores fora do comum; e o que mostrar a quem pular o preenchimento.

## 1. Testar no aparelho
- [ ] Instalar no iPhone e fazer um treino completo: som do descanso, tela acesa, teclado, colar.
- [ ] Montar o atalho Raia seguindo a tela e corrigir os nomes das ações que estiverem diferentes.
- [ ] Trazer o histórico com um arquivo exportado de verdade (só testei com arquivo simulado).
- [ ] Ligar o assistente com uma chave válida e fazer alguns pedidos reais. Até agora só a recusa de chave errada foi testada na API; o resto, com respostas simuladas.
- [ ] Testar em Android, se o app não for ficar só no iPhone.

## 2. Confirmar
- [x] Prova: 10 km em 30/01/2027. O app já usa esses valores.
- [ ] O que grava cada treino: corrida e musculação saem do mesmo aparelho?

## 3. Melhoria futura: dados da Garmin
Decidido em 15/12/2026: as corridas vão ficar no Garmin Connect, e a integração espera. Integrando pelo aplicativo, o modelo do relógio não importa.

Sem conexão com o Strava: a política da API limita a guarda dos dados a 7 dias e proíbe uso com IA (https://www.strava.com/legal/api_policy), e criar a conexão exige assinatura paga.

Hoje o app recebe dados do Atalhos do iPhone e do arquivo do app Saúde (`app/saude.js`). Falta a Garmin.

- [ ] **Arquivo da Garmin.** Ler `.fit`, `.tcx` e `.gpx` de uma atividade e o `.csv` da lista de atividades. É o caminho que funciona em qualquer celular, sem chave. Começar por aqui.
- [ ] **Acesso pessoal à API da Garmin.** A Garmin oferece uma chave para a pessoa ler os próprios dados (atividades em JSON e FIT, saúde em JSON, só leitura): https://developer.garmin.com/gc-developer-program/overview. A página não informa custo, limite de uso, validade nem se aceita chamada direto do navegador.
  - Se o navegador for bloqueado: testar um atalho do iPhone que busca os dados e copia, ou um servidor pequeno. A chave nunca vai para o repositório nem para a cópia de segurança.
- [ ] **Garmin pelo app Saúde.** O Garmin Connect pode enviar dados ao Saúde, então o atalho atual talvez já sirva. Há relatos de envio sem batimentos. Testar com uma corrida real: a distância pode vir em uma amostra só.
- [ ] **Tela única "Trazer treinos"** no lugar de "Trazer do iPhone", com as origens Garmin, Apple e arquivo, e textos que não falem só de iPhone.
- [ ] **Duplicados entre origens.** Hoje vale uma corrida por dia, a mais longa. Comparar por horário de início e permitir duas no mesmo dia.
- [ ] **Enviar o treino para o relógio.** Não aparece no acesso pessoal da Garmin, só no de empresas. Alternativa a estudar: gerar o treino de tiros em arquivo `.fit`.
