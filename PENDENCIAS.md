# Pendências

Estado em 21/12/2026: versão `raia-7` no ar, com Montar meu treino e a tela de perfil em tela inteira. 51 testes passando e conferida no navegador em tamanho de celular; Montar meu treino e o perfil testados no iPhone pelo usuário em 21/12/2026, tudo certo.

## Retomar aqui: repaginação do app (parada em 24/12/2026)
Protótipo pronto, esperando aprovação. Nada foi construído; o app no ar continua na `raia-7`. O link do protótipo está na memória do projeto.

Decidido:
- O app deixa de girar em torno da prova, que não vai mais acontecer. O foco passa a ser perder gordura mantendo músculo e evoluir na corrida.
- Por semana: 3 musculações (A, B e C), 1 coringa opcional só de superiores e 3 corridas (terça forte, quinta leve, sábado longa).
- A alimentação continua igual; só muda a aparência.
- Garmin sem servidor. O app é só para uso próprio.

Falta aprovar:
- [ ] Nome. Sugestão: Liga. Outras opções: Ferro e Fôlego, Compasso.
- [ ] Visual: a semana como uma barra com anilhas, musculação de um lado e corrida do outro. Abas Hoje, Semana, Comida e Evolução.
- [ ] Plano de corrida em blocos de 6 semanas (17,5, 19,5, 20, 22, 21,5 e 13 km), com teste de 5 km na sexta. Blocos: base, resistência e velocidade.

Depois do sim, nesta ordem:
- [ ] Testar a Garmin com uma chave real pelo app Atalhos: se a chamada funciona, até que data o histórico volta, quais dados o relógio traz e quanto demora para um treino aparecer.
- [ ] Trocar a prova pelos blocos em `plano.js`, `regras.js`, `dados-treino.js`, `telas.js`, `ajustes.js`, `telas-ajustar.js`, `assistente.js`, `app.js` e nos testes. Cópias de segurança antigas precisam continuar abrindo.
- [ ] Construir as telas novas e mostrar antes de publicar.

Como a Garmin funciona:
- A API pessoal é oficial, para uso próprio. A chave é criada em https://connect.garmin.com/app/settings/personalApiToken, vale de 30 dias a 1 ano e aparece uma vez só. Dúvidas: https://developer.garmin.com/gc-developer-program/personal/personal-faq/.
- Ela recusa chamadas do navegador (erro 403, testado em 24/12/2026). Por isso o atalho do iPhone busca e copia, e a pessoa cola no app.
- A chave fica só no atalho: nunca no repositório, na cópia de segurança nem em conversa.
- Carga e repetições continuam marcadas no app; o relógio completa com tempo e batimentos.

Regras propostas:
- Nenhuma corrida mais de 10% acima da mais longa dos últimos 30 dias.
- Sinais do dia: variação do coração abaixo do normal, repouso 5 bpm acima e sono abaixo de 6 h. Um sinal mantém o treino, dois deixam mais leve, três pedem descanso.
- Calorias do relógio nunca mudam a dieta.

## Tela de perfil: como ficou
- [x] Perfil com peso, altura, idade e sexo na primeira abertura, editável em Evolução > Ajustar plano > Seus dados.
- [x] Calorias, proteína e porções calculadas para descanso, treino e longão e para as dietas Ideal, Apertada e Mediana (`app/perfil.js`).
- [x] Quem já usa o app só vê um convite. A dieta muda depois da prévia e dá para desfazer. Cópias antigas continuam abrindo.
- [x] Dados só no aparelho e na cópia de segurança. O que está guardado no perfil não vai para o assistente com IA.
- [x] `raia-6`: o perfil abre em tela inteira, com Voltar, de qualquer lugar do app. As folhas com campos não abrem mais o teclado sozinhas e, com ele aberto, ocupam só a parte visível da tela.

Regras decididas em 15/12/2026:
- Gasto em repouso pela fórmula de Mifflin-St Jeor, vezes 1,35 no descanso, 1,5 no treino e 1,6 no longão. Os multiplicadores são estimativa; a balança corrige.
- Corte de 13% na Ideal (até 500 kcal), 24% na Apertada (até 750 kcal) e 7,5% na Mediana. Proteína perto de 2 g por quilo, até 220 g.
- Mínimo de 1.200 kcal para mulheres e 1.500 para homens, e nunca abaixo do repouso. Com IMC abaixo de 20, não há corte.
- Menores de 18, gestantes e quem amamenta veem os pratos sem calorias, gramas nem suplementos.
- O primeiro perfil zera os ajustes manuais de calorias e proteína; depois eles são mantidos. O peso registrado não muda a dieta sozinho: com 3 kg de diferença, aparece um botão para refazer a conta.

## Montar meu treino: como ficou (`raia-7`)
- [x] Questionário em tela inteira, uma pergunta por vez: objetivo, dias de musculação (2 a 6), dias de corrida (1 a 3), tempo (30 a 75 min), formato, experiência, equipamento, dores e foco. Abre em Treino, em Ajustar > Treino e pelo aviso.
- [x] Divisão pelos dias: 2 ou 3 dias, corpo inteiro; 4, superior e inferior; 5 ou 6 em séries tradicionais, grupos musculares (empurrar, puxar, pernas); 5 ou 6 em trincas, superior, inferior e corpo inteiro.
- [x] Trincas continuam o padrão. Séries tradicionais só quando a pessoa escolhe.
- [x] Prévia com o resumo de cada treino, as séries por semana e os dias. Dá para desfazer, e "Voltar ao original" volta às trincas. Os registros de carga continuam.
- [x] Aviso em Hoje e em Treino quando o mesmo treino passa de 12 semanas ou quando a carga para de subir na maioria dos exercícios por 3 semanas. Perto da prova, sugere esperar. "Agora não" cala o aviso por 2 semanas.

Regras decididas em 21/12/2026:
- Até 20 séries por músculo na semana, e no máximo 22 contando a meia série de quem ajuda. Com 5 ou 6 dias, cada treino tem no máximo 3 trincas ou 7 exercícios.
- Descanso. Séries tradicionais: 180 s nos compostos e 90 s nos isolados para força; 120 s e 75 s para massa; 90 s e 60 s para perder gordura; 60 s e 45 s para condicionamento. Trincas: de 150 a 45 s, conforme o objetivo e a ordem da trinca.
- Força: de 4 a 6 repetições nos dois primeiros exercícios de cada treino (de 6 a 8 com halteres). Condicionamento: de 12 a 15 nos compostos e de 15 a 20 nos isolados. Massa e gordura usam a faixa de cada exercício.
- Quem está começando: mais máquinas, menos barra e no máximo 3 trincas ou 6 exercícios.
- Treino que cansa a perna não cai no mesmo dia nem na véspera dos tiros e do longão, quando os dias escolhidos permitem.

## 1. Testar no aparelho
- [x] Montar meu treino no iPhone: responder o questionário, conferir a prévia, fazer um treino em séries tradicionais e voltar ao original.
- [x] Preencher o perfil no iPhone: teclado numérico, prévia e botão de pular.
- [ ] Instalar no iPhone e fazer um treino completo: som do descanso, tela acesa, teclado, colar.
- [ ] Montar o atalho Raia seguindo a tela e corrigir os nomes das ações que estiverem diferentes.
- [ ] Trazer o histórico com um arquivo exportado de verdade (só testei com arquivo simulado).
- [ ] Ligar o assistente com uma chave válida e fazer alguns pedidos reais. Até agora só a recusa de chave errada foi testada na API; o resto, com respostas simuladas.
- [ ] Testar em Android, se o app não for ficar só no iPhone.

## 2. Confirmar
- [x] Prova de 10 km em 30/01/2027: não vai mais acontecer (24/12/2026). O app no ar ainda conta os dias para ela, até a repaginação.
- [x] O que grava cada treino: corrida e musculação saem do mesmo relógio (confirmado em 21/12/2026). Os dois vão para o Garmin Connect, então a integração com a Garmin traria também a musculação.

## 3. Melhoria futura: dados da Garmin
Decidido em 15/12/2026: as corridas vão ficar no Garmin Connect, e a integração espera. Retomado em 24/12/2026: vale o que está em "Retomar aqui", no começo deste arquivo. Integrando pelo aplicativo, o modelo do relógio não importa.

Sem conexão com o Strava: a política da API limita a guarda dos dados a 7 dias e proíbe uso com IA (https://www.strava.com/legal/api_policy), e criar a conexão exige assinatura paga.

Hoje o app recebe dados do Atalhos do iPhone e do arquivo do app Saúde (`app/saude.js`). Falta a Garmin.

- [ ] **Arquivo da Garmin.** Ler `.fit`, `.tcx` e `.gpx` de uma atividade e o `.csv` da lista de atividades. É o caminho que funciona em qualquer celular, sem chave. Começar por aqui.
- [ ] **Acesso pessoal à API da Garmin.** A Garmin oferece uma chave para a pessoa ler os próprios dados (atividades em JSON e FIT, saúde em JSON, só leitura): https://developer.garmin.com/gc-developer-program/overview. A página não informa custo, limite de uso, validade nem se aceita chamada direto do navegador.
  - Se o navegador for bloqueado: testar um atalho do iPhone que busca os dados e copia, ou um servidor pequeno. A chave nunca vai para o repositório nem para a cópia de segurança.
- [ ] **Garmin pelo app Saúde.** O Garmin Connect pode enviar dados ao Saúde, então o atalho atual talvez já sirva. Há relatos de envio sem batimentos. Testar com uma corrida real: a distância pode vir em uma amostra só.
- [ ] **Tela única "Trazer treinos"** no lugar de "Trazer do iPhone", com as origens Garmin, Apple e arquivo, e textos que não falem só de iPhone.
- [ ] **Duplicados entre origens.** Hoje vale uma corrida por dia, a mais longa. Comparar por horário de início e permitir duas no mesmo dia.
- [ ] **Enviar o treino para o relógio.** Não aparece no acesso pessoal da Garmin, só no de empresas. Alternativa a estudar: gerar o treino de tiros em arquivo `.fit`.
