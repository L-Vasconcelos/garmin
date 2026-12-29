// Pedidos do jeito que a pessoa escreve e o que cada um faz no plano padrão, em uma terça (29/12/2026).
// O plano: A segunda, B terça, C quinta; l leve segunda, q forte quarta, x coringa sexta, g longa sábado. Dias: 0 domingo a 6 sábado.
// S vale para toda semana, 0 só para esta, 1 só para a próxima. C- sai, C>5 vai para sexta, D+5 entra na sexta, km:g10 muda a distância.
// "já" é porque o plano já está assim. "=" responde sem mudar nada, "?" pergunta, "-" não é da semana ou não entendeu.
// Frase nova que falhar entra aqui, com o que ela deveria fazer. Os testes conferem uma por uma.
export default `
quero mais treinos | S D+5
quero menos treinos | S A-
mais um treino na semana | S D+5
quero mais um dia de musculação | S D+5
mais dois dias de musculação | S D+3 E+5
quero treinar 5 dias | S D+3 E+5
quero treinar só 3 dias | =
quero treinar 2 dias | S A-
tira um dia de musculação | S A-
tirar o treino de quinta | 0 C-
colocar treino na sexta | 0 D+5
colocar um treino de braço na sexta | 0 D+5
quero correr mais | ?
quero correr menos | S x-
mais uma corrida | ?
mais uma corrida na semana | ?
quero correr só 2 vezes na semana | S l- x-
quero correr 4 vezes por semana | =
tira a corrida de sexta | 0 x-
tirar a corrida forte | S q-
colocar corrida na terça | 0 x>2
quero correr amanhã | =
voltar a corrida de quarta | =
colocar o longo no domingo | 0 g>0
quero a corrida longa no final de semana | =
aumentar o longo para 10 km | S km:g10
essa semana só consigo treinar 2 dias | =
essa semana só posso treinar terça e quinta | =
vou viajar semana que vem | ?
não vou treinar amanhã | 0 q-
passar o treino de hoje para amanhã | 0 B>3
hoje não consigo treinar | 0 B>5
semana que vem quero só corrida | 1 A- B- C-
quero descansar amanhã | 0 q-
mais um trieno | S D+5
tira a corida de sexta | 0 x-
quero mais treino | S D+5
menos uma corrida | S x-
menos um treino | S A-
essa semana quero menos um treino | 0 B-
essa semana quero mais um treino | 0 D+5
só essa semana, tira a corrida de sexta | 0 x-
não quero correr na sexta | 0 x-
não posso correr às quartas | S q>2
não consigo treinar na quinta | 0 C-
amanhã não vou correr | 0 q-
não vou treinar hoje | 0 B>5
não vou treinar essa semana | 0 B- C- q- x- g-
semana que vem não vou treinar | 1 A- B- C- l- q- x- g-
semana que vem só musculação | 1 l- q- x- g-
quero só correr | S A- B- C-
passar a corrida de amanhã para sexta | 0 q>5 x-
adiar o longo para domingo | 0 g>0
passar o longo desse sábado para domingo | 0 g>0
trocar o treino de terça com o de quinta | 0 B>4 C>2
fazer o treino de quinta na sexta | 0 C>5
mudar o longo para domingo | 0 g>0
a corrida de quarta pode ser na quinta | 0 q>4
passar a corrida de quarta para quinta | 0 q>4
mudar de segunda para terça | ?
treinar segunda, quarta e sexta | S B>3 C>5
correr terça e quinta | S l- q>2 x- g>4
treinar de segunda a sexta | S D+3 E+5
3 dias de musculação e 2 corridas | S l- x-
4 treinos por semana | S D+5
quero 3 corridas por semana | S x-
quero treinar 6 dias | =
mais um dia de perna | =
quero treinar no sábado | 0 D+6
treino extra na sexta | 0 D+5
leve de segunda 7km | S km:l7
quero a corrida leve de segunda com 8 km | S km:l8
longo de 8 a 10 km | já
diminuir a leve para 5 km | S km:l5
tiros de 5 km | =
correr mais longe | ?
diminuir as distâncias | vol90
a corrida de sexta com 5 km | S km:x5
cadê a corrida de amanhã | =
qual o treino de amanhã | =
o que eu treino amanhã | =
quando é o longo | =
cancela o longo | 0 g-
cancelar o treino de hoje | 0 B-
sem corrida na sexta | 0 x-
descanso na quinta | 0 C-
folga amanhã | 0 q-
colocar mais dois dias da semana, pode ser superior como braço completo ou fortalecimento e manter os de inferiores que ja tem | S D+3 E+5
quero a corrida leve de segunda 7km, a de quarta e corrida forte com tiros e longo de 8 a 10km | S km:l7 km:g8-10
tira a musculação de segunda | 1 A-
quero só dois treinos essa semana | =
semana que vem só consigo treinar 2 dias | 1 A-
semana que vem só posso correr no sábado | 1 l- q- x-
não quero mais musculação | S A- B- C-
não quero mais correr na sexta | S x-
trocar o dia do longo | S g>0
muda o treino de quinta | ?
aumentar o longo | ?
diminuir a leve | ?
correr 2x essa semana | 0 x-
hoje quero correr | 0 x>2
vou correr hoje em vez de amanhã | 0 q>2
posso fazer o treino de amanhã hoje? | 0 q>2
posso correr amanhã? | =
treinar 4x por semana | S D+5
quero malhar mais | S D+5
adicionar mais um treino de superiores | S D+5
quero treinar todo dia | ?
colocar corrida na terça e na quinta | =
treinar terça, quarta e sexta | S A>2 B>3 C>5
só posso correr sábado e domingo | S l- q>0 x-
passa a leve pra terça | 0 l>2
corrida leve na terça | 0 l>2
tira o treino b | S B-
passar o treino c para sexta | 0 C>5
dia 31 não vou treinar | 0 C-
dia 2 não posso correr | 0 g>0
vou descansar no final de semana | 0 g-
essa semana vou descansar | 0 B- C- q- x- g-
bom dia | -
trocar o almoço de hoje | -
não gosto de atum | -
quero mais proteína | -
quero comer menos | -
tirar a creatina | -
troca o agachamento livre por leg press | -
trocar o supino por flexão nos treinos de terça e quinta | -
só tenho 30 minutos | -
corri 5 km em 26:30 | -
quero foco no peito | -
começar o bloco em 11 de janeiro de 2027 | -
só tenho halteres | -
estou com dor no joelho | -
dor no ombro depois de dois dias de treino | -
mais dois dias de cardio | -
mais um treino de bike | -
mais dois dias de férias | -
faz 2 dias que não treino | -
faltei 2 dias de treino | =
treinar 2 vezes por dia | -
minha meta é 5 km em 25 min | -
não quero mais dois dias de musculação | -
voltei de viagem | -
3 refeições por dia | -
academia completa | -
quero secar a barriga | -
mais dois dias na dieta apertada | -
posso treinar 2 dias seguidos | -
tem treino amanhã? | =
amanhã é dia de treino? | =
amanhã é dia de treino | =
tem corrida na sexta? | =
hoje tem treino? | =
vai ter treino na sexta? | =
vou treinar amanhã? | =
quero ver o treino de amanhã | =
quero saber se tem treino amanhã | =
tem corrida no fim de semana? | =
treino de amanhã? | =
mostra a corrida de sábado | =
desmarca o treino de quinta | 0 C-
desmarca o treino de amanhã | 0 q-
não estou bem hoje | 0 B>5
hoje estou cansado | 0 B>5
sem vontade de treinar hoje | 0 B>5
quero um dia de descanso na sexta | 0 x-
mais um dia de descanso na quinta | 0 C-
um dia de folga na quarta | 0 q-
quero a quinta livre | 0 C-
deixa a sexta livre | 0 x-
tenho 3 dias livres, quero treinar | =
tenho um dia livre na sexta, quero treinar | 0 D+5
estou livre na sexta, posso treinar | 0 D+5
quero um treino na sexta | 0 D+5
põe um treino na sexta | 0 D+5
marca um treino na sexta | 0 D+5
coloca um treino na sexta | 0 D+5
treino de peito na sexta | 0 D+5
treino na sexta | 0 D+5
quero uma corrida na terça | 0 x>2
corrida na terça | 0 x>2
quero superiores na segunda | =
superiores na quarta | 0 D+3
quero treinar superiores na sexta | 0 D+5
treinar pelo menos 4 dias | S D+5
quero treinar mais de 3 vezes na semana | S D+5
quero treinar menos de 3 dias | S A-
não consigo treinar mais de 2 dias por semana | S A-
não quero mais de 2 corridas por semana | S l- x-
pular dois treinos essa semana | 0 B- C-
cancela um treino essa semana | 0 B-
mais um treino, mas não na sexta | S D+3
mais um treino, não posso na sexta | S D+3
no mínimo 4 treinos | S D+5
leve com pelo menos 6 km | S km:l6
leve de mais ou menos 6 km | S km:l6
longo de pelo menos 10 km | S km:g10
menos 1 km na leve | S km:l6
mais 1 km na leve | S km:l8
estou com dor no pé, não vou correr amanhã | 0 q-
machuquei o pé, quero descansar amanhã | 0 q-
machuquei o pé não vou correr essa semana | 0 q- x- g-
estou com dor no pé, não quero correr mais de 5 km | =
dor no pé, quero descansar mais | ?
sou alérgico a ovo e quero mais um treino | S D+5
estou cansada de peixe, sou alérgica | -
tenho intolerância a lactose, treino amanhã | 0 D+3
o treino de hoje está muito puxado | =
aumenta o treino a | -
quero treinar na sexta de novo | 0 D+5
passar o longo para outro dia | S g>0
mudar o longo | S g>0
estou cansado, passa o treino de hoje para amanhã | 0 B>3
quinta tenho reunião até tarde, não rola treinar | 0 C-
hj n vou conseguir ir na academia | 0 B>5
bota o treino D no sábado | 0 D+6
quero mais um dia de musculação essa semana | 0 D+5
semana que vem a longa pode ser de 10km | 1 km:g10
quanto eu tenho que correr sábado? | =
dá pra empurrar os tiros pra quinta | 0 q>4
pula a perna pesada | 0 C-
sexta não vou correr nem a pau | 0 x-
a leve de segunda passa pra 5 km daqui pra frente | S km:l5
o que tem pra hoje? | =
amanha vou estar viajando, sem treino | 0 q-
troca o dia da longa pra domingo | 0 g>0
quero descansar mais | ?
acrescenta o E na sexta e tira a coringa | 0 E+5 x-
semana que vem não vou poder na segunda | 1 A- l>2
pode tirar a corrida leve só dessa vez | =
nao quero mais fazer a corrida de sexta, nunca faço | S x-
a partir de agora corro a longa no domingo | S g>0
feriado sexta, vou viajar e só volto domingo | 0 x- g>0
me lembra qual dia é o de superiores | =
aumenta a corrida | ?
aumenta a longa pra 9 | S km:g9
essa semana só consigo correr 5km no sabado | 0 km:g5
volta a coringa | =
quero voltar a fazer a corrida opcional, pode ser na sexta mesmo | =
dia 31 não treino | 0 C-
1o de janeiro é feriado, quero ficar de boa | 0 x-
sabado dia 2 tô fora | 0 g>0
passa o treino de hoje pra sexta | 0 B>5
perdi o treino de ontem, consigo fazer hoje? | =
ontem não fui | =
não corri segunda, joga a leve pra quinta | 0 l>4
troca quarta com quinta | 0 C>3 q>4
inverte perna pesada e superiores | S B>4 C>2
semana q vem quero 4 dias de musculação | 1 D+5
coloca mais dois treinos de braço e peito | S D+3 E+5
bora encaixar o D no domingo | 0 D+0
domingo quero correr os 8k em vez de sábado | 0 g>0
to sem pique, alivia a semana pra mim | ?
semana corrida no trampo, preciso cortar alguma coisa | ?
vou dar um tempo nos tiros | S q-
sem tiro essa semana | 0 q-
quero parar com a musculação de perna por enquanto | S A- C-
só corrida semana que vem, nada de academia | 1 A- B- C-
essa semana só academia, zero corrida | 0 q- x- g-
tira tudo de quinta | 0 C-
segunda vou fazer só a perna, sem correr | 1 l-
na segunda só a corrida, o treino de perna vai pra sexta | 1 A>5
tenho consulta quarta, consigo correr outro dia? | ?
quinta não dá, muda pra sábado | 0 C>6
a corrida longa vai ser 12 km nesse sábado | 0 km:g12
diminui a leve pra 6km | S km:l6
de agora em diante a opcional vai ter 5 km | S km:x5
bota 3k na coringa só semana que vem | 1 km:x3
os tiros podem ser 6 km? | =
qual a distancia da corrida de amanha | =
tem treino domingo? | =
quantos km dá a semana toda | =
pq a coringa é opcional? | =
e se eu faltar quinta, o que acontece? | 0 C-
o D é de que msm? | =
semana que vem como fica? | semana 1
já tá marcado corrida no dia 4? | =
vou ter q faltar terça que vem | 1 B>5
dia 6/1 tenho prova na facul, sem treino | 1 q-
de 4 a 6 de janeiro estarei fora | 1 A- B- l- q-
essa semana acabou pra mim, tô gripado de preguiça, só volto segunda | 0 B- C- q- x- g-
virada do ano vou tirar folga qui e sex | 0 C- x-
sabado casamento da minha prima, antecipa a longa pra sexta | 0 x- g>5
consegue jogar o treino C pro sábado e a longa pro domingo? | 0 C>6 g>0
nao quero treinar fim de semana | 0 g-
nunca mais me põe treino no sabado | S g>0
toda quinta agora tenho aula, não dá mais | S C>5
segunda é meu novo dia de folga | S A>0 l>2
quero a sexta livre pra sempre | S x-
mudei de ideia, hoje vou fazer os tiros em vez de superiores | 0 B- q>2
adianta o tiro pra hj | 0 q>2
hoje faço o E no lugar do B | 0 B- E+2
queria correr hoje tb | 0 x>2
bora por uma corridinha no domingo | 0 x>0
mais uma corrida por semana, pode ser? | ?
quero trocar um treino de dia | ?
muda a quinta | ?
não vou conseguir fazer tudo essa semana | ?
menos perna e mais braço | -
tá puxado demais, o q vc sugere tirar? | ?
semana q vem pega leve | ?
faltei | =
academia fecha dia 31 e dia 1 | 0 C-
so da pra ir na academia seg ter e sab semana que vem, joga o C no sabado | 1 C>6
skip nos superiores de hoje | 0 B-
deixa os superiores pra amanhã, junto com a corrida | 0 B>3
corrida longa cancelada, vai chover o sábado inteiro | 0 g-
chuva amanhã, tiro vai pra sexta no lugar da coringa | 0 q>5 x-
pode deixar o longão com 10 sempre | S km:g10
na próxima semana tira a leve e põe o D na segunda | 1 l-
perna A só semana q vem, essa eu não faço | -
quero retomar o D toda sexta | S D+5
pode remover o E que eu coloquei? | =
desisti do D | =
essa sexta quero correr 7 em vez de 4 | 0 km:x7
n vou dar conta dos 7km de seg que vem, faz 4 | 1 km:l4
qnd é a proxima corrida longa | =
ja fiz o treino de perna da quinta adiantado? | -
terça e quinta que vem to de plantão | 1 B>5 C-
reveillon né, não me cobra nada dia 31 | 0 C-
minha folga vai ser quarta em vez de domingo | 0 q-
quarta nao, quinta sim: tiros | 0 q-
empurra tudo de hoje em diante um dia pra frente | -
treinar menos perna | S A-
quero mais perna | -
não aguento mais correr na segunda | S l>2
to sem tempo essa semana | ?
amanha tenho médico não vou treinar | 0 q-
hoje vou correr 5km | 0 x>2 km:x5
correr 5 km amanhã | =
quero correr 30 km por semana | =
quero correr 3 km hoje | 0 x>2 km:x3
longo no sábado | =
tiros na quinta | 0 q>4
fazer tiros na terça | 0 q>2
trocar treino a pelo b | S A>2 B>1
inverter terça e quinta | 0 B>4 C>2
quinta e sexta não consigo | 0 C- x-
só consigo treinar de manhã | horarios
quero treinar no almoço | horarios
começar a correr mais leve | =
corrida mais leve amanhã | =
não quero treinar perna amanhã | =
esta muito puxado | ?
diminui os treinos | S A-
aumenta os treinos | S D+5
volta tudo como era | desfazer
desfazer | desfazer
cancela tudo | 0 B- C- q- x- g-
quero 4 treinos e 3 corridas | S D+5 x-
treinar 3x e correr 2x | S l- x-
correr dia sim dia não | -
treino amanhã | 0 D+3
corrida amanhã | =
amanhã é feriado, academia fechada | =
semana que vem a academia vai estar fechada | ?
tirar a coringa | S x-
não quero a coringa | S x-
sem coringa | S x-
colocar a coringa no domingo | 0 x>0
longo de 21 km | S km:g21
correr 10 km no sábado | 0 km:g10
aumentar um pouco o longo | ?
reduzir o longo dessa semana | ?
essa semana longo de 6 km | 0 km:g6
estou gripado, não vou treinar hoje nem amanhã | 0 B>5 q-
não vou treinar hoje nem amanhã | 0 B>5 q-
quero treinar hoje e amanhã | 0 D+3
trocar o supino | -
passar musculação para a noite | horarios
treinar em casa amanhã | -
correr na esteira amanhã | =
não corri ontem | =
não treinei ontem, posso fazer hoje? | =
pular o treino de hoje | 0 B-
adiar o treino de hoje | ?
antecipar o longo para sexta | 0 x- g>5
treino c na sexta só essa semana | 0 C>5
domingo quero correr | 0 x>0
quero folga toda sexta | S x-
quero descansar às sextas | S x-
mais dois dias | S D+3 E+5
quero colocar mais dois dias, quarta e sexta | S D+3 E+5
quero mais 2 dias de braço | S D+3 E+5
mais dois dias com foco em braço | S D+3 E+5
dois dias a mais de treino | S D+3 E+5
colocar mais dois treinos de superiores sem atrapalhar a corrida | S D+3 E+5
mais dois dias de musculação, quarta e sexta | S D+3 E+5
mais dois dias de musculação, quarta e sexta, e não mexer nas pernas | S D+3 E+5
mais dois dias de musculação e domingo livre | S D+3 E+5
mais dois dias de treino de 30 minutos | S D+3 E+5
mais musculação na quarta e na sexta | S D+3 E+5
acrescentar musculação na quarta e na sexta | S D+3 E+5
bota mais dois dias de ombro e braço | S D+3 E+5
adicionar 2 dias de treino | S D+3 E+5
mais dois dias de treino, no sábado não posso | S D+3 E+5
quero mais dois dias pra malhar braço | S D+3 E+5
quero treinar pelo menos 5 dias | S D+3 E+5
quero treinar 5 dias, de segunda a sexta | S D+3 E+5
5 dias de musculação | S D+3 E+5
treinar cinco vezes por semana | S D+3 E+5
quero treinar 5x por semana | S D+3 E+5
quero ir na academia 5 dias por semana | S D+3 E+5
aumentar para 5 dias de musculação | S D+3 E+5
mais dois dias de musculação sem mexer na corrida de sábado | S D+3 E+5
manter a corrida de segunda, quarta e sábado e colocar mais dois dias de musculação | S D+3 E+5
mais dois dias de braço, o longão continua no domingo | S D+3 E+5
a corrida leve fica no sábado, quero mais dois dias de musculação | S D+3 E+5
mais um dia de musculação | S D+5
mais um dia de musculação na quarta | S D+3
mais um dia de musculação no domingo | S D+0
quero treinar 3 dias, segunda, quarta e sexta | S B>3 C>5
treinar segunda, quarta e sexta, domingo livre | S B>3 C>5
só consigo treinar 3 dias | =
só tenho 30 minutos e quero treinar 3 vezes por semana | =
tenho 30 minutos para treinar 3 vezes por semana | -
mais um dia de corrida | ?
mais um treino de corrida | ?
mais um treino leve de corrida | ?
correr mais dois dias | ?
quero treinar corrida 2 vezes por semana | S l- x-
mais um dia de natação | -
mais dois dias de perna | =
treinar perna 2 vezes por semana | =
quero treinar braço 2 vezes por semana | S D+5
treinar 2 dias de braço | S D+5
mais dois dias de descanso | ?
quero mais um dia de folga | ?
mais um dia livre | ?
mais um dia livre do treino | ?
adiar o bloco mais 2 dias | -
fiquei sem treinar por 3 dias | -
volto a treinar em 2 dias | -
treinar 2 dias a menos | S A- B-
quero treinar menos 2 dias | S A- B-
treinar 2 dias essa semana | =
treinar 2 dias na praia | -
3 dias de musculação e 2 dias de corrida | S l- x-
mais um dia de musculação e mais um de corrida | S D+5
com dois dias de treino por semana eu emagreço | -
colocar 2 dias de treino | S D+3 E+5
não consigo treinar 5 dias | -
não quero mais dois dias de musculação, quarta e sexta | -
dois dias mais leves | -
mais uma vez | -
treino de 30 minutos | -
mudar a corrida de segunda para terça | 0 l>2
passar a musculação de quinta para sexta | 0 C>5
mudar o treino de terça para quarta | 0 B>3
jogar o treino de quarta para quinta | 0 q>4
passar a longa de sábado para domingo | 0 g>0
mover a academia de segunda para quarta | 0 A>3
mudar de terça para quarta | 0 B>3
trocar a musculação de segunda por quarta | 1 A>3
trocar a corrida de segunda pela de quarta | 1 l>3 q>1
a corrida de quarta pode ser na quinta? | 0 q>4
troca o jantar de quarta para quinta | -
fiz musculação na segunda e volto só na quinta | 0 B>5
passar a corrida de terça para quinta | =
não posso correr na segunda e na quarta | 0 q-
não consigo ir à academia na terça e quinta | 0 B>5 C-
não posso fazer a longa no sábado | 0 g>0
não quero treinar segunda e terça | 0 B>5
não tenho como correr segunda e quarta | 0 q-
mudar a folga de quarta para sexta | -
correr às terças e quintas | S l- q>2 x- g>4
musculação às segundas, quartas e aos sábados | S B>3 C>6
não consigo fazer a longa no sábado, passa para domingo | 0 g>0
não vou poder fazer o longão no sábado, muda para domingo | 0 g>0
muda a longa para domingo, no sábado não posso | 0 g>0
musculação terça-feira, quinta-feira e sábado | S A>2 B>6
treinar segunda, quarta e sexta, no sábado não posso | S B>3 C>5 0 B>3 C>5 g>0
trocar os dias de treino para terça e quinta | S A-
mais um treino | S D+5
quero treinar 3 dias | =
tirar o treino de quarta | 0 q-
leve de segunda 8km | S km:l8
longo de 9 a 12 km | S km:g9-12
quero a corrida leve de segunda 6km, a de quarta e corrida forte com tiros e longo de 9 a 11km | S km:l6 km:g9-11
cadê a corrida de quarta | =
amanhã não vou conseguir correr, passa pra sexta | 0 q>5 x-
quero treinar amanhã | 0 D+3
quero fazer o longo no domingo essa semana | 0 g>0
essa semana quero correr só no sábado | 0 q- x-
tirar tudo de amanhã | 0 q-
hoje vou descansar | 0 B>5
posso correr no domingo em vez de sábado | 0 g>0
trocar terça por quarta | 0 B>3
coloca a musculação c na quarta | 0 C>3
trocar a corrida de quarta com a de sexta | 0 q>5 x>3
não posso treinar na quinta | 0 C-
na segunda não posso treinar | 1 A- l>2
mais um dia de descanso | ?
mais um dia de folga | ?
quero 2 dias de descanso | ?
quero descansar 2 dias | ?
está muito puxado | ?
quero treinar mais leve | =
treino mais leve amanhã | =
ontem não consegui treinar | =
não quero correr mais de 5 km | =
não consigo correr mais que 8 km | =
quero treinar de manhã | horarios
treinar mais cedo | horarios
amanhã vou treinar mais cedo | horarios
não vou conseguir treinar de manhã | horarios
quero correr às 18h | horarios
desfaz isso | desfazer
tira o supino do treino de quinta | -
tira o agachamento do treino de quinta | -
treino de hoje sem o supino | -
treino de hoje sem equipamento | -
não consigo fazer flexão no treino a | -
trocar o pão de hoje por aveia | -
amanhã vou treinar em casa | -
tira 2 km do longo | S km:g6-8
aumentar a leve em 2 km | S km:l9
mais 1 km no longo | S km:g9-11
aumentar a leve para 8 km | S km:l8
não quero mais treinar perna | S A- C-
não vou treinar perna essa semana | 0 C-
hoje de manhã não posso treinar | 0 B>5
machuquei o pé, não vou correr essa semana | 0 q- x- g-
cadê a corrida de sexta | =
não quero mais frango no almoço | -
esquece o treino de amanhã | 0 q-
amanhã não vai dar pra treinar | 0 q-
não tem como treinar amanhã | 0 q-
não estou a fim de treinar amanhã | 0 q-
estou cansado para treinar amanhã | 0 q-
amanhã não dá | 0 q-
não tenho tempo amanhã | 0 q-
sem tempo amanhã | 0 q-
inverter terça e quinta só essa semana | 0 B>4 C>2
inverter segunda e quinta só essa semana | =
não vou correr amanhã | 0 q-
colocar mais um dia de musculação, pode ser superior | S D+5
quero 5 treinos por semana | S D+3 E+5
põe D sexta que vem | 1 D+5
incluir E no sábado dia 2 | 0 E+6
menos um dia de corrida | S x-
corrida só 3x por semana, corta a opcional | S x-
excluir tiros da rotina | S q-
remover musculação C | S C-
sem a corrida do dia 2 | 0 g-
limpa a sexta | 0 x-
tirar superiores de terça | 0 B-
quinta sem perna | 0 C-
longa 9km | S km:g9
corrida leve 6k | S km:l6
coringa com 3 km | S km:x3
tiros: 5km no total | =
sábado agora faço 11km | 0 km:g11
leve de segunda que vem com 8 | 1 km:l8
a partir de agora longo de 12 | S km:g12
tiro agora é na quinta, perna pesada vai pra quarta, sempre assim | S C>3 q>4
longa passa a ser domingo | S g>0
B na sexta daqui pra frente | S B>5
mover C pra sexta essa semana | 0 C>5
jogar a leve pra terça | 0 l>2
quarta que vem faço C, quinta os tiros | 1 C>3 q>4
o longão vai pro dia 3 | 0 g>0
sexta: trocar corrida por treino D | 0 D+5 x-
domingo entra uma corrida leve | 0 l>0
mudar dia do treino | ?
reduzir volume | vol90
quero mexer nas corridas | ?
tá faltando desafio, o que dá pra acrescentar? | -
dia 30 fora, trabalho | 0 q-
sem academia quinta, vou pra praia | 0 C-
sábado plantão | 0 g>0
hoje não, visita em casa | 0 B>5
amanhã é niver da minha mãe, fico devendo | -
dia 1 de folga total | 0 x-
semana que vem viajo segunda e terça a serviço | 1 A- B>5 l>4
bate e volta pro interior quinta, esquece treino | 0 C-
de sexta a domingo vou estar na serra sem chance de fazer nada | 0 x- g-
dia 8 vou pro Rio | -
6 e 7 de janeiro congresso, não vai dar | 1 C- q-
mudança de apartamento no dia 9, pula | 1 g-
quais dias eu corro? | =
quanto é a longa mesmo | =
amanhã é dia de quê | =
sobrou algum treino de superior fora da semana? | =
quantas vezes vou na academia essa semana | =
qual meu dia de descanso | =
me mostra a próxima semana | semana 1
segunda que vem tem corrida? | =
tiro é quarta ou quinta? | =
tem como saber quanto já rodei de km? | -
ô, hoje a preguiça venceu, não vou | 0 B>5
na real não curto a corrida coringa, pode sumir com ela de vez | S x-
essa quarta queria só descansar dos tiros | 0 q-
meu chefe marcou um jantar na quinta, então o treino de perna tem que ir pro sábado | 0 C>6
acordei animado, enfia um treino extra de superior no domingo pra mim | 0 D+0
semana que vem tô de férias e quero aproveitar pra fazer os dois treinos extras | -
dá um jeito de colocar a corrida forte na sexta, que quarta vou buscar meu pai | 0 q>5 x-
ando com tempo sobrando, daria pra ter um quarto dia de academia toda semana | -
o sábado tá complicado, leva aquela corrida comprida pro domingo | 0 g>0
semana que vem não quero saber de tiro | 1 q-
por causa da formatura, sexta e sábado tão fora de cogitação | 0 x- g>0
tô pensando em correr mais longe no sábado, faz 10 | 0 km:g10
aquela corridinha de segunda podia ser menor, uns 5 já tá ótimo | S km:l5
já que amanhã vai cair um toró, deixa os tiros pra quinta | 0 q>4
esquece o que falei, quero a coringa de volta toda sexta | =
semana que vem só dá pra ir na academia duas vezes, tira o de perna pesada | 1 C-
queria deixar o domingo pra correr e folgar no sábado, só dessa vez | 0 x- g>0
resolvi que perna agora é uma vez só, fica a A e sai a outra | S C-
preciso de um respiro dos treinos, mas não sei bem o que cortar | ?
será que dá pra reorganizar as coisas? tá ruim do jeito que tá | -
dá pra fazer o B amanhã? hoje não rola | 0 B>3
voltar com os tiros semana que vem | =
quero a perna leve na terça e superiores na segunda | 1 A>2 B>1
amanhã tiros e C juntos | 0 C>3
tira corrida e musculação de segunda | 1 A- l-
nada de corrida semana que vem, canela de molho não, é a esteira que quebrou | 1 l- q- x- g-
zera a musculação dessa semana | 0 B- C-
quero só duas corridas: a de quarta e a de sábado | S l- x-
incluir corrida domingo, 4km | 0 x>0 km:x4
leve 7, tiros quarta, longa 8 | S km:l7 km:g8
não treino mais domingo nem sexta | S x-
quarta virou dia de curso o semestre todo | -
D no lugar do B hoje | 0 B- D+2
antecipar a perna de quinta pra amanhã | 0 C>3
soma o D na minha semana | S D+5
pode subir pra 4 musculacoes por semana | S D+5
quero fazer o E tambem, sabado | 0 E+6
mete um superior a mais na sexta | 0 D+5
2 treinos a mais toda semana | S D+3 E+5
uma musculacao a menos | S A-
corta o C da minha rotina | S C-
apaga a corrida de segunda | 1 l-
so 3 corridas por semana, sem a coringa | S x-
remove a longa do dia 2 | 0 g-
acrescentar corrida no domingo | 0 x>0
quero correr mais vezes | ?
dispenso os tiros desta quarta | 0 q-
tira o D, voltei atras | =
devolve a corrida leve pra segunda | =
tiros na sexta essa semana | 0 q>5 x-
C vai pra sabado | 0 C>6
superiores de hoje ficam pra quinta | 0 B>4 C>2
troca a longa de sabado pro domingo dia 3 | 0 g>0
quero a perna A na quarta que vem | 1 A>3
a partir de agora leve na terça | S l>2
troca B e C de dia | S B>4 C>2
puxa a coringa pra quinta | 0 x>4
muda os tiros pra terca sempre | S q>2
semana que vem longa na sexta | 1 x- g>5
segunda que vem faço o B no lugar do A | 1 A- B>1
deixa a perna pesada pra sexta | 0 C>5
volta tudo como era, a longa no sabado | desfazer
quero mudar o dia de uma corrida | ?
passa o E pra domingo | 0 E+0
quinta to fora | 0 C-
sem treino amanha, dentista | 0 q-
dia 2 nao posso | 0 g>0
sexta vou emendar o feriado, nada de treino | 0 x-
hoje nao da, transito travado | 0 B>5
segunda que vem estarei em audiencia o dia todo | 1 A- l>2
quarta e quinta em sp a trabalho | 0 C- q-
folga dia 7 | 1 C-
semana que vem sexta eu nao consigo | 1 x-
domingo nao conta comigo nunca | =
toda terca tenho ingles agora, sem treino | S B>5
nao fui quarta que passou | =
longa de 8,5 km | S km:g8.5
quero a leve com 5km | S km:l5
sobe a coringa pra 6 | S km:x6
tiros com 8km no total | =
baixa a longa pra 7 neste sabado | 0 km:g7
segunda dia 4 quero rodar 10k | 1 km:l10
semana q vem longao de 11 | 1 km:g11
sexta faço só 2km | 0 km:x2
corrida de quarta: 6km | =
domingo longa agora é 10k toda semana | S km:g10
diminui a distancia | vol90
aumentar 1km na leve, fica 8 | S km:l8
qual treino é sexta? | =
quantas corridas tenho | =
o C cai que dia | =
hj é corrida? | =
semana que vem tem quantos km | =
tiro é quantos km? | =
o que ficou pra domingo | =
da pra ver o treino E? | =
tira a coringa e sobe a longa pra 10 | S x- S km:g10
quinta nao vou, joga o C pra sexta | 0 C>5
bota D no sabado e E no domingo | 0 D+6 E+0
leve 6 e coringa 3 | S km:l6 km:x3
sem B hoje e sem tiros amanha | 0 B- q-
semana que vem sem coringa e com D na sexta | 1 D+5 x-
sabado nao posso, longa vai pra sexta | 0 x- g>5
terca que vem folgo e quarta faço o B | 1 B>3
não vou treinar hoje, coloca a leve na segunda | 0 B>5
hoje não vou treinar, segunda também não | 0 B>5 1 A- l>2
não vou treinar hoje, e semana que vem quero só corrida | 0 B>5 1 A- B- C-
não vou treinar hoje e semana que vem quero só corrida | 0 B>5 1 A- B- C-
não vou treinar amanhã, e tira a coringa para sempre | S x- 0 q- x-
tira a corrida de quarta e põe a leve na segunda | 0 q-
tira a coringa e troca o arroz por batata | S x-
tira a coringa e quero treinar só 3 dias | S x-
tira a coringa e quero treinar 4 dias | S D+5 x-
tira a coringa e quero correr 2 vezes | S l- x-
quero treinar 4 dias e tira o treino C | S C- D+4 E+5
quero treinar só 2 dias, tira o B | S B-
tira o treino C, quero só 2 treinos essa semana | 0 C-
essa semana quero menos corridas, tira o longo | 0 g-
essa semana troca o treino A com o C | =
essa semana não vou fazer o treino A | =
essa semana o D em vez do A | =
essa semana leve de 5 km | =
quero uma semana mais leve | ?
tira a coringa, o longo no domingo | 0 x- g>0
tira a corrida de sexta, o longo no domingo | 0 x- g>0
tira o treino C, os tiros na quinta | 0 C- q>4
tira a corrida na sexta e o treino na quinta | 0 C- x-
semana que vem só musculação, não gosto de atum | 1 l- q- x- g-
tira a coringa e não posso na quinta | 0 C- x-
não posso na quinta, mais um treino | 0 C- D+5
quinta quero descansar, quero treinar 4 dias | S D+5 0 C- D+5
amanhã corro 5 km e quinta quero descansar | 0 C-
hoje não consigo treinar e leve de 6 km | 0 B>5 S km:l6
leve de 6 km e o longo no domingo | 0 g>0 S km:l6
mais um treino e o longo no domingo | 0 D+5 g>0
não vou treinar até sexta | 0 B- C- q- x-
não vou treinar até segunda | 0 B- C- q- x- g-
não vou treinar até dia 3 | 0 B- C- q- x- g-
folga até quinta | 0 B- C- q-
não posso treinar de quarta até sexta | 0 C- q- x-
vou viajar até domingo | ?
posso treinar até sexta | =
adia o treino de hoje até sexta | 0 B>5
semana sem treino | 0 B- C- q- x- g-
semana livre | 0 B- C- q- x- g-
quero voltar a correr quinta | 0 x>4
não quero mais correr na sexta e semana que vem só musculação | S x- 1 l- q- x- g-
quinta não posso, passa o treino de quinta para sexta | 0 C>5
leve de 6 km, quero só 2 treinos essa semana | S km:l6
quero mais um treino sem mexer nas pernas porque sou alérgica a pimenta | S D+5
quero mais um treino mas sem mexer na perna porque meu joelho dói | S D+5
quero descansar no fim de semana em vez de correr | 0 g-
mudar o treino D e o longo de dia | ?
quero a coringa amanhã em vez da leve | 0 q>5 x>3
essa semana o D na sexta no lugar do A | 0 D+5
`.trim().split('\n').map(l => [l.slice(0, l.lastIndexOf(' | ')), l.slice(l.lastIndexOf(' | ') + 3)]);
