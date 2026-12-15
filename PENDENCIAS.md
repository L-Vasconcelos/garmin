# Pendências

Estado em 15/12/2026: versão `raia-2` publicada, 32 testes passando. Nada começado e deixado pela metade.

## 1. Relógio e dados: não depender só da Apple
Hoje o app recebe dados do Atalhos do iPhone e do arquivo do app Saúde (`app/saude.js`). Falta a Garmin.

- [ ] **Arquivo da Garmin.** Ler `.fit`, `.tcx` e `.gpx` de uma atividade e o `.csv` da lista de atividades. É o caminho que funciona em qualquer celular, sem chave. Começar por aqui.
- [ ] **Acesso pessoal à API da Garmin.** A Garmin oferece uma chave para a pessoa ler os próprios dados (atividades em JSON e FIT, saúde em JSON, só leitura): https://developer.garmin.com/gc-developer-program/overview. A página não informa custo, limite de uso, validade nem se aceita chamada direto do navegador.
  - Se o navegador for bloqueado: testar um atalho do iPhone que busca os dados e copia, ou um servidor pequeno. A chave nunca vai para o repositório nem para a cópia de segurança.
- [ ] **Garmin pelo app Saúde.** O Garmin Connect pode enviar dados ao Saúde, então o atalho atual talvez já sirva. Há relatos de envio sem batimentos. Testar com uma corrida real: a distância pode vir em uma amostra só.
- [ ] **Tela única "Trazer treinos"** no lugar de "Trazer do iPhone", com as origens Garmin, Apple e arquivo, e textos que não falem só de iPhone.
- [ ] **Duplicados entre origens.** Hoje vale uma corrida por dia, a mais longa. Comparar por horário de início e permitir duas no mesmo dia.
- [ ] **Enviar o treino para o relógio.** Não aparece no acesso pessoal da Garmin, só no de empresas. Alternativa a estudar: gerar o treino de tiros em arquivo `.fit`.

## 2. Testar no aparelho
- [ ] Instalar no iPhone e fazer um treino completo: som do descanso, tela acesa, teclado, colar.
- [ ] Montar o atalho Raia seguindo a tela e corrigir os nomes das ações que estiverem diferentes.
- [ ] Trazer o histórico com um arquivo exportado de verdade (só testei com arquivo simulado).
- [ ] Ligar o assistente com uma chave válida e fazer alguns pedidos reais. Até agora só a recusa de chave errada foi testada na API; o resto, com respostas simuladas.
- [ ] Testar em Android, se o app não for ficar só no iPhone.

## 3. Confirmar
- [ ] Data e distância da prova (o app assume 10 km em 28/02/2027).
- [ ] Modelo do relógio Garmin, e se também há Apple Watch.
- [ ] O que grava cada treino: corrida e musculação saem do mesmo aparelho?

## 4. Melhorias menores
- [ ] Mais alimentos prontos para troca. Hoje faltam frutas e cortes de carne; dá para cadastrar pelo rótulo.
- [ ] Atualizar as ações do GitHub, que avisam sobre o Node 20 antigo. A publicação funciona.
