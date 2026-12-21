# Pendências

Estado em 21/12/2026: versão `raia-5` no ar desde 15/12. A `raia-6`, pronta no computador e ainda não publicada, corrige a tela de perfil no iPhone: ela não ocupava a tela toda e o teclado a empurrava. 44 testes passando, conferida no navegador em tamanho de celular; falta testar no iPhone.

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

## 1. Testar no aparelho
- [ ] Preencher o perfil no iPhone: teclado numérico, prévia e botão de pular.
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
