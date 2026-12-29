# Pendências

Estado em 29/12/2026: versão `raia-14` no ar, o Treino Híbrido com a opção de 4 ou 5 dias de musculação, também pedida por texto livre, publicada com o sim do usuário. Ele vai testar o app como está; ligar a Garmin ficou como melhoria (parte 3, no fim deste arquivo).

## Retomar aqui: repaginação do app (construída em 28/12/2026)
Nome, visual, semana nova, treinos e quilometragem aprovados em 28/12/2026 e construídos no mesmo dia, como `raia-8`. O link do protótipo está na memória do projeto.

Falta, nesta ordem:
- [x] O usuário viu o resultado e mandou publicar em 28/12/2026. Um push na `main` publica sozinho.
- [ ] Reinstalar no iPhone, uma vez só, depois de publicar (passos em "Depois do sim").
- [x] Testar a Garmin com uma chave real: em 28/12/2026 as atividades chegaram ao app. Sono e coração ficaram para depois, a pedido do usuário (parte 3).
- [ ] Aprovar a quilometragem dos blocos 2 e 3 antes de 15/02/2027. Até lá, depois da semana 6, o app repete as quantidades da semana 3 e oferece recomeçar o bloco.

Dois dias a mais de musculação (`raia-9`, pedido em 28/12/2026, sem atrapalhar as corridas):
- [x] Musculação D e E, curtas e só de superiores, para completar o que A, B e C treinam menos: braço, ombro, ombro de trás e abdômen. Entram ao marcar 4 ou 5 dias em Semana > Ajustar semana. Com 5 dias: A segunda, B terça, D quarta, C quinta, E sexta, e domingo livre.
- [x] D, 30 min: face pull + abdominal na polia; rosca com halteres + crucifixo inverso; rosca martelo + prancha. E, 31 min: desenvolvimento + remada com peito apoiado; tríceps francês + elevação lateral; rosca na polia + tríceps na corda. Tudo com 3 séries e 60 s de descanso (75 s no primeiro bloco da E).
- [x] Séries por semana com os dois: bíceps 15, tríceps 13,5, ombro 12, ombro de trás 7,5, abdômen 12, costas 12. Peito e toda a perna ficam iguais.
- [x] Publicado em 28/12/2026 com o sim do usuário.
- [x] D e E apareceram no iPhone dele em 28/12/2026. Sugestão dada: começar na semana 2, em 11/01.
- [x] `raia-10`, publicada em 28/12/2026 com o sim do usuário: o texto livre entende "mais dois dias de musculação" e "treinar 5 dias". Ele tinha pedido assim e recebeu "Não entendi esse pedido".
  - Só passa o que é claramente musculação; na dúvida, o app diz que não entendeu. Os dias a mais caem em dia útil quando dá (dois a mais: quarta e sexta).
  - Corrigido junto: "mais musculação na quarta e na sexta" trocava os dias em vez de somar, e "dois dias de ombro" era lido como dor no ombro.
- [ ] Ele testar no iPhone o pedido "mais dois dias de musculação".
- [x] `raia-11`, publicada em 28/12/2026 com o sim do usuário. Corrige os 12 pontos graves da revisão completa do app:
  - Texto livre: dor que continua não libera mais a parte do corpo; todos os alimentos citados saem, e alergia a castanha ou amendoim tira os dois; dor no peito, falta de ar e tontura mostram orientação para procurar atendimento (192) antes de qualquer ajuste.
  - Dor e alergia ficam salvas mesmo quando nada do plano de hoje muda. Exercício proibido sem substituto dá lugar a outro permitido; na B, um isolado de perna só como último recurso, e na D e na E nunca.
  - Teste de 5 km em dia de cansaço vira corrida leve também no texto. Com três sinais do corpo, Hoje mostra caminhada no lugar do treino.
  - Uma corrida não apaga outra sem perguntar, e mudar a data não duplica. Apagar corrida e descartar treino pedem confirmação. Toque duplo na sessão não vale. Falha ao gravar não é mais coberta por "Salvo.".
  - Musculação do relógio feita fora do dia do plano entra, com a escolha de qual treino foi, e o que não entra tem motivo.
- [x] `raia-12`, publicada em 28/12/2026 com o sim do usuário. Corrige os pontos da revisão que davam resultado errado:
  - Texto livre: "de quarta para quinta" move só a sessão daquele dia; dia vetado ("não posso na terça") nunca vira dia de treino; "4,5 km" não é lido como 5 km, e meta não vira tempo atual.
  - Dois sinais do corpo encurtam também a leve e a coringa para 4 km, como combinado. Montar meu treino em pares respeita o limite de exercícios.
  - "Menos tempo hoje" nunca aumenta séries. Trocar o exercício não traz a carga do anterior. Treino parado há mais de 6 horas pergunta se continua hoje ou se fica no dia em que começou.
  - Duas abas não se apagam. Na virada da meia-noite, a tela muda de dia. Registros que não abrem ficam guardados à parte, com aviso.
  - Aviso de dor na corrida para joelho e lombar, e de confirmação médica para menores, gestantes e quem amamenta.
  - App Saúde: parada de até 20 minutos não divide a corrida. Teste novo confere os arquivos de tela antes de publicar.
- [x] `raia-13`, publicada em 29/12/2026 com o sim do usuário. Corrige os 9 pontos de uso da revisão:
  - A aba Semana abre na semana atual, com o período no alto e a data em cada dia.
  - No treino, o botão Ocupado deixa fazer os exercícios da seção um de cada vez, começando pelo que estiver livre.
  - Série sem carga pergunta antes de salvar, uma vez por exercício. O descanso mostra a carga da próxima série, e pular não dispara descanso à toa.
  - Aviso de que o apito não toca com o iPhone no silencioso. Tocar mesmo assim poderia parar a música: decisão do usuário.
  - Ajustar > Treino ganhou Dias de musculação; Menos tempo hoje subiu para o começo da tela; Hoje deixa registrar corrida em dia sem corrida no plano.
  - Folhas: o X fica visível ao rolar, o leitor de tela lê o título, e o aviso não fica mais escondido atrás delas.
- [ ] Ver a `raia-13` e a `raia-14` no iPhone. O aviso dentro da folha, o X ao rolar e a leitura por VoiceOver só foram testados no computador.
- [x] `raia-14`, publicada em 29/12/2026 com o sim do usuário. Corrige 4 pontos de privacidade e segurança da revisão:
  - "Apagar meus dados" e "Apagar sono e coração" apagam também os batimentos de corridas e treinos. Do histórico de mudanças saem as calorias e as gramas.
  - Com a IA ligada, metas de calorias e proteína e gramas dos pratos não são mais enviadas, porque dariam para calcular o peso. O app diz o que vai e o que fica. Quando ele recusa um pedido feito à IA, a tela mostra o motivo com os números.
  - Texto enorme e quebrado, colado na tela Garmin ou App Saúde, não trava mais o app.
  - Ações da publicação presas ao código conferido, biblioteca da IA conferida a cada teste e página sem permissões sobrando.
- [ ] Faltam 2 pontos da mesma revisão, que dependem de decisão do usuário. A lista fica fora do repositório, em `REVISAO.md`, só no computador do usuário.
- Início do bloco 1 em 04/01/2027 confirmado de novo pelo usuário em 28/12/2026.

Como ficou:
- [x] Abas Hoje, Semana, Comida e Evolução, mais Musculação, Corrida, Estudos e Garmin. A barra com anilhas mostra a semana.
- [x] Blocos de 6 semanas no lugar da prova, com começo em 04/01/2027. Dá para adiar ou recomeçar em Ajustar > Corrida.
- [x] Antes do bloco começar, o app mostra musculação com 2 séries e só corrida leve. Escolha minha: a forte e a longa entram na semana 1.
- [x] Quem vem da `raia-7` entra no plano novo. Registros, comida, perfil, horários, dores e equipamento continuam. As trocas de exercício feitas nos treinos antigos saem, e um treino montado no questionário volta com Desfazer, em Ajustar. O texto original fica guardado no aparelho, na chave `raia.v1.antiga`, como rede de segurança; Apagar meus dados também o remove.
- [x] Montar meu treino usa pares na mesma seção como padrão. Trincas ficaram como última opção, com aviso.
- [x] Uma corrida feita em outro dia da semana conta para a sessão mais parecida.
- [x] Comida igual. A única diferença: sexta conta como dia de descanso, a não ser que a coringa seja corrida; segunda e quarta contam como dia de treino.
- [x] Sono e coração: um sinal mantém o treino, dois trocam a corrida do dia por uma leve de 4 km e tiram uma série da musculação, três pedem descanso. Só funciona depois que a Garmin mandar os dados. Dá para apagar sono e coração na tela Garmin.
- [x] 62 testes passando, incluindo uma cópia gerada pelo código da `raia-7`. Telas conferidas em 390 e 320 px, atualização da `raia-7` para a `raia-8` e uso sem internet conferidos no navegador do computador, não no iPhone.

Decidido:
- Nome: Treino Híbrido. Embaixo do ícone fica só "Híbrido", porque o iPhone corta nomes longos. As chaves de armazenamento `raia.*` não mudam, para não perder os registros.
- Visual: aprovado; o protótipo foi refeito em 28/12/2026 com a semana nova, no mesmo link. A semana como uma barra com anilhas, musculação em azul e corrida em amarelo. Abas Hoje, Semana, Comida e Evolução.
- O app deixa de girar em torno da prova, que não vai mais acontecer. O foco passa a ser perder gordura mantendo músculo e evoluir na corrida.
- Por semana: 3 musculações (A, B e C), 3 corridas (segunda leve, quarta forte, longa no sábado ou no domingo) e 1 corrida coringa, se der. Mudou em 28/12/2026: antes o coringa era de superiores.
- Sem trincas: a academia separa os aparelhos por seção. Exercícios em pares na mesma seção.
- A musculação serve à corrida: mais perna, exercícios com uma perna só e fortalecimento da canela (tibial) e da panturrilha. Pedido em 28/12/2026.
- A alimentação continua igual; só muda a aparência.
- Garmin sem servidor, então não precisa de conta no Cloudflare. O app é só para uso próprio.

Aprovado pelo usuário em 28/12/2026 (terceira proposta do dia):
- [x] Semana, musculação em pares e bloco de 6 semanas abaixo, com início em 04/01/2027. O protótipo já mostra tudo isto.

Pedido do usuário em 28/12/2026: corridas na segunda, na quarta, uma coringa e a longa no sábado ou no domingo; musculação com foco em perna para a corrida; sem trincas, porque a academia separa os aparelhos por seção; tudo com base científica.

| Dia | Meio-dia | Noite |
|---|---|---|
| Segunda | Musculação A, perna | Corrida leve |
| Terça | Musculação B, superiores | |
| Quarta | | Corrida forte |
| Quinta | Musculação C, perna pesada | |
| Sexta | | Coringa leve, se der |
| Sábado ou domingo | Corrida longa, 8h; o outro dia é descanso | |

Musculação. Cada par fica na mesma seção: faz os dois, descansa e repete. Aparelho ocupado: um de cada vez. Semanas 1 e 6 com 2 séries em tudo.

| Treino | Seção | Exercícios | Séries e repetições | Descanso |
|---|---|---|---|---|
| A, segunda, 46 min | Banco e halteres | Subida no banco* + prancha lateral | 3 × 8 por perna; 3 × 30 s por lado | 60 s |
| | Banco e colchonete | Elevação pélvica* + dead bug | 3 × 8 a 10 por perna; 3 × 10 por lado | 60 s |
| | Aparelhos de perna | Mesa flexora* + panturrilha sentado | 3 × 10 por perna; 3 × 12 a 15 | 60 s |
| | Quadril e canela | Cadeira abdutora + ponta do pé | 3 × 12 a 15; 3 × 15 a 20 | 45 s |
| B, terça, 44 min | Banco e halteres | Supino reto com halteres + serrote | 3 × 8 a 12 | 90 s |
| | Banco inclinado | Supino inclinado + elevação lateral | 3 × 8 a 12; 3 × 12 a 15 | 75 s |
| | Polia alta | Puxada na frente + tríceps na corda | 3 × 8 a 12; 3 × 10 a 15 | 60 s |
| | Polias | Crucifixo na polia + remada baixa | 3 × 12 a 15; 3 × 8 a 12 | 60 s |
| C, quinta, 45 min | Aquecimento | Saltinhos no lugar | 3 × 15 | 45 s |
| | Barra livre | Agachamento livre | 3 × 5 a 6 | 2min30 |
| | Banco e halteres | Búlgaro* + ponta do pé | 3 × 6 a 8 por perna; 3 × 15 a 20 | 90 s |
| | Halteres | Stiff em uma perna* | 3 × 8 por perna | 60 s |
| | Aparelhos de perna | Panturrilha em pé | 3 × 6 a 10 | 60 s |

\* Uma perna de cada vez. Na A, parar com 3 repetições sobrando; na C, com 2.

Corridas. Leve e longa: 7:00 a 7:50 por km. Firme: 5:55 a 6:15. Forte: 5:25 a 5:40. A forte começa com 10 min leves e termina com 8 min leves (5 min na semana 1).

| Semana | Segunda, leve | Quarta, forte | Longa | Total | Coringa na sexta |
|---|---|---|---|---|---|
| 1, 04/01 | 4,5 km | 5 km: 8 × 1 min forte, 1min30 de trote | 8 km | 17,5 | 4 km |
| 2, 11/01 | 5 km | 6 km: 6 × 400 m forte, 1min30 de trote | 8,5 km | 19,5 | 4 km |
| 3, 18/01 | 5 km | 6 km: 3 × 6 min firme, 2 min de trote | 9 km | 20 | 4 km |
| 4, 25/01 | 5 km | 7,5 km: 5 × 800 m forte, 2 min de trote | 9,5 km | 22 | 5 km |
| 5, 01/02 | 5,5 km | 6 km: 2 × 10 min firme, 3 min de trote | 10 km | 21,5 | 5 km |
| 6, 08/02 | 4 km | 4 km leve | Teste: 1 km leve e 5 km | 14 | sem |

Séries por semana, contando meia para músculo que ajuda: canela 6, panturrilha 6, quadríceps 9, glúteo 12, posterior 7,5, peito 9, costas 9, tríceps 6, ombro 6, bíceps 4,5, abdômen 6.

Base científica, conferida em 28/12/2026:
- Carga de 80% do máximo ou mais melhora o tempo de prova: revisão com 38 estudos e 894 corredores (https://pmc.ncbi.nlm.nih.gov/articles/PMC11258194/). Saltos melhoram a economia até 12 km/h (https://pmc.ncbi.nlm.nih.gov/articles/PMC11052887/).
- Musculação de perna atrapalha a corrida por 24 a 48 h, mais nas primeiras sessões (https://doi.org/10.1139/apnm-2017-0214, 12 homens sem prática). Outra revisão viu pouco efeito nas corridas leves (https://pmc.ncbi.nlm.nih.gov/articles/PMC9385928/). Ponto fraco do plano: perna ao meio-dia e corrida leve na mesma segunda.
- Correr de 10% a 30% além da maior corrida dos últimos 30 dias elevou lesões em 64% (https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110/). A longa sobe no máximo 6% por semana.
- Fortalecer pé e tornozelo reduziu lesões em 118 corredores (https://doi.org/10.1177/0363546520969205). Juntando todos os programas de exercício, o efeito não é claro (https://pmc.ncbi.nlm.nih.gov/articles/PMC11127851/). Não há prova boa só para a canela.
- Três treinos por semana renderam o mesmo que quatro, com 17% menos tempo (https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2019.00070/full).
- Uma perna ou as duas: empate em 27 corredores, com saltos (https://journal.iusca.org/index.php/Journal/article/view/36).

Depois do sim, nesta ordem:
- [x] Corridas no Garmin Connect, montadas pelo site em 28/12/2026: 17 treinos e 23 datas no calendário, de 04/01 a 13/02/2027 (longa e teste no sábado, coringa na sexta, marcado como opcional). Conferido no calendário do site.
- Musculação fora do Garmin, a pedido do usuário no mesmo dia: os três treinos de força criados foram apagados. O plano de musculação aprovado continua valendo para o app. O site aceita pares no mesmo bloco de repetição, se um dia voltar.
- A quilometragem ficou como aprovada, por escolha do usuário, avisado de que a primeira longa, de 8 km, passa do que ele vinha correndo.
- [ ] Sincronizar o relógio pelo app Garmin Connect do celular e ver se o treino de 04/01 aparece.
- [x] Testar a Garmin com uma chave real pelo app Atalhos: a chamada funciona. O que ficou sem resposta está na parte 3.
- [x] Trocar a prova pelos blocos e entrar com a musculação nova. Cópias de segurança antigas continuam abrindo.
- [x] Construir as telas novas.
- [x] Mostrar antes de publicar.
- [ ] Reinstalar no iPhone pelo endereço novo, uma vez só, quando a versão nova estiver no ar: o nome e o ícone só mudam reinstalando. Antes, salvar a cópia no ícone antigo (Evolução > Cópia de segurança > Salvar cópia) e só apagar esse ícone depois de restaurar a cópia no novo.

Como a Garmin funciona:
- A API pessoal é oficial, para uso próprio. A chave é criada em https://connect.garmin.com/app/settings/personalApiToken, vale 30, 90 ou 180 dias ou 1 ano e aparece uma vez só. Dúvidas: https://developer.garmin.com/gc-developer-program/personal/personal-faq/.
- São duas chamadas, conferidas em 28/12/2026 no exemplo oficial (https://github.com/garmin/connect-personal-api-python). Servidor: `https://personal.connectapi.garmin.com`.
  1. `POST /personalapitoken-service/personal-api/personal-api-key/token` com o cabeçalho `Authorization: ApiKey CHAVE`. A resposta é o acesso, em texto puro, que vale 24 horas.
  2. `GET` dos dados com `Authorization: Bearer ACESSO`. Atividades: `/activitylist-service/activities/search/activities?start=0&limit=20&startDate=AAAA-MM-DD`. Sono: `/sleep-service/sleep/dailySleepSummariesByDate?startDate=INICIO&endDate=FIM`, até 31 dias. Variação do coração: `/hrv-service/hrv/daily/INICIO/FIM`. Resumo do dia: `/usersummary-service/v2/dailysummaries?startDate=INICIO&endDate=FIM`.
- Campos conferidos na documentação oficial em 28/12/2026 (https://developer.garmin.com/gc-developer-program/personal/swagger-docs/, só abre com JavaScript): atividades com `activityType.typeKey`, `startTimeLocal`, `distance` em metros, `duration` e `movingDuration` em segundos, `averageHR` e `maxHR`; sono com `calendarDate` e `sleepTimeSeconds`; variação em `hrvSummaries` com `lastNightAvg`, `status` e `baseline.balancedLow`; repouso em `data[].heartRate.restingValue`. O leitor é `app/garmin.js`.
- O passo a passo do atalho, com o nome Buscar Garmin, está na tela Garmin do app.
- O limite de chamadas e o alcance do histórico não estão nas páginas lidas; o teste com chave real responde.
- Ela recusa chamadas do navegador (erro 403, testado em 24/12/2026). Por isso o atalho do iPhone busca e copia, e a pessoa cola no app.
- A chave fica só no atalho: nunca no repositório, na cópia de segurança nem em conversa.
- Carga e repetições continuam marcadas no app; o relógio completa com tempo e batimentos.

Regras propostas:
- Nenhuma corrida mais de 10% acima da mais longa dos últimos 30 dias. Não entrou no app: a quilometragem aprovada passa disso na primeira longa.
- Sinais do dia: variação do coração abaixo do normal, repouso 5 bpm acima e sono abaixo de 6 h. Um sinal mantém o treino, dois deixam mais leve, três pedem descanso. Entrou no app.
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
- [ ] Conferir os nomes das ações do atalho na tela Garmin (ver a parte 3). O atalho do app Saúde, antes chamado Raia, agora é Buscar Saúde e só serve para quem não usa a Garmin.
- [ ] Trazer o histórico com um arquivo exportado de verdade (só testei com arquivo simulado).
- [ ] Ligar o assistente com uma chave válida e fazer alguns pedidos reais. Até agora só a recusa de chave errada foi testada na API; o resto, com respostas simuladas.
- [ ] Testar em Android, se o app não for ficar só no iPhone.

## 2. Confirmar
- [x] Prova de 10 km em 30/01/2027: não vai mais acontecer (24/12/2026).
- [x] O que grava cada treino: corrida e musculação saem do mesmo relógio (confirmado em 21/12/2026). Os dois vão para o Garmin Connect, então a busca na Garmin traz também a musculação, sem as cargas.

## 3. Melhoria futura: dados da Garmin
Decidido em 15/12/2026: as corridas vão ficar no Garmin Connect, e a integração espera. Retomado em 24/12/2026: vale o que está em "Retomar aqui", no começo deste arquivo. Integrando pelo aplicativo, o modelo do relógio não importa.

Sem conexão com o Strava: a política da API limita a guarda dos dados a 7 dias e proíbe uso com IA (https://www.strava.com/legal/api_policy), e criar a conexão exige assinatura paga.

Em 28/12/2026 o usuário decidiu testar primeiro o app como está e ver os dados do Garmin Connect depois. Não insistir: ele retoma quando quiser.

Onde parou:
- [x] Chave criada e atalho curto testado, com 4 ações: Texto com a chave, chamada do acesso, busca das atividades (`start=0&limit=20`, sem data) e copiar. O app leu a resposta de verdade.
- [ ] Sono, variação do coração e repouso. No mesmo atalho: apagar a ação de copiar; criar as datas Hoje e De (30 dias antes) no formato `yyyy-MM-dd`; levar a busca das atividades para o fim e duplicar 3 vezes, trocando só o endereço; juntar as quatro respostas em um Texto, sem o acesso; copiar. Endereços em "Como a Garmin funciona".
- [ ] Ver o que o relógio manda de sono e coração, quanto demora para um treino aparecer e até onde vai o histórico.
- [ ] Tela Garmin do app: ensinar em duas partes, primeiro só as atividades. O aviso de que o caminho nunca foi testado saiu na `raia-13`.

Hoje o app recebe dados do Atalhos do iPhone, do arquivo do app Saúde (`app/saude.js`) e das atividades da Garmin coladas (`app/garmin.js`).

- [ ] **Arquivo da Garmin.** Ler `.fit`, `.tcx` e `.gpx` de uma atividade e o `.csv` da lista de atividades. É o caminho que funciona em qualquer celular, sem chave.
- [x] **Acesso pessoal à API da Garmin.** Escolhido e funcionando pelo atalho, sem servidor. A chave nunca vai para o repositório nem para a cópia de segurança.
- [ ] **Garmin pelo app Saúde.** O Garmin Connect pode enviar dados ao Saúde, então o atalho atual talvez já sirva. Há relatos de envio sem batimentos. Testar com uma corrida real: a distância pode vir em uma amostra só.
- [ ] **Tela única "Trazer treinos"** no lugar de "Trazer do iPhone", com as origens Garmin, Apple e arquivo, e textos que não falem só de iPhone.
- [ ] **Duplicados entre origens.** Hoje vale uma corrida por dia, a mais longa. Comparar por horário de início e permitir duas no mesmo dia.
- [ ] **Enviar o treino para o relógio.** Não aparece no acesso pessoal da Garmin, só no de empresas. Alternativa a estudar: gerar o treino de tiros em arquivo `.fit`.
