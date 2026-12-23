import { ICON } from "./icons.js";
import { settings, setSetting } from "./settings.js";

// ==================== IDIOMA ====================
// O texto em português é a própria chave: t("Queijo") devolve "Queijo" ou "Cheese".
// Entre chaves entram os valores de vars ({n}) ou, se não houver, um ícone ({star}).
//
// No online o host manda o texto sem traduzir, e cada aparelho traduz para si:
// dá para jogar um em português e outro em inglês na mesma sala.
const EN = {
  // Botões
  "JOGAR SOZINHO": "SINGLE PLAYER",
  "CRIAR SALA": "CREATE ROOM",
  "ENTRAR NA SALA": "JOIN ROOM",
  "VOLTAR": "BACK",
  "JOGAR": "PLAY",
  "CRIAR": "CREATE",
  "ENTRAR": "JOIN",
  "PRONTO": "DONE",
  "CONTINUAR": "RESUME",
  "PULAR": "SKIP",
  "PULAR (T)": "SKIP (T)",
  "INICIAR": "START",
  "ENCERRAR": "CLOSE ROOM",
  "ENCERRAR SALA": "CLOSE ROOM",
  "SAIR DA SALA": "LEAVE ROOM",
  "VOLTAR PRA SALA": "BACK TO ROOM",
  "SALA": "ROOM",
  "TENTAR DE NOVO": "TRY AGAIN",
  "ESPAÇO": "SPACE",

  // Opções
  "{gear} OPÇÕES": "{gear} OPTIONS",
  "OPÇÕES": "OPTIONS",
  "{note}  Música": "{note}  Music",
  "{soundOn}  Efeitos": "{soundOn}  Effects",
  "{tv}  Tela de tubo (CRT)": "{tv}  CRT screen",
  "Idioma / Language": "Language / Idioma",
  "LIGADA": "ON",
  "DESLIGADA": "OFF",
  "LIGADO": "ON",
  "VER DE NOVO": "REPLAY",

  // Nome e entrada na sala
  "Seu nome vai pro ranking": "Your name goes on the ranking",
  "Seu nome aparece em cima do seu Freddy": "Your name shows above your Freddy",
  "SEU NOME": "YOUR NAME",
  "ID DA SALA": "ROOM ID",
  "Escolhe pelo menos 1 letra": "Pick at least 1 letter",
  "Toque na tela pra abrir o teclado, ou use as setas": "Tap the screen to open the keyboard, or use the arrows",
  "Toque num campo pra abrir o teclado, ou use as setas": "Tap a field to open the keyboard, or use the arrows",
  "ENTER: confirmar · ESC: voltar": "ENTER: confirm · ESC: back",
  "TAB: trocar campo · ENTER: entrar · ESC: voltar": "TAB: switch field · ENTER: join · ESC: back",
  "Coloque o ID que o host passou e o seu nome": "Type the ID the host gave you and your name",
  "O ID da sala tem {n} letras": "The room ID has {n} letters",
  "Coloca seu nome (até 4 letras)": "Type your name (up to 4 letters)",
  "Conectando...": "Connecting...",

  // Sala de espera
  "Criando sala...": "Creating room...",
  "SALA ONLINE": "ONLINE ROOM",
  "SALA {code}": "ROOM {code}",
  "{clipboard} COPIAR LINK DE CONVITE": "{clipboard} COPY INVITE LINK",
  "{check} LINK COPIADO!": "{check} LINK COPIED!",
  "esperando": "waiting",
  "VOCÊ": "YOU",
  "{n}/{max} jogadores": "{n}/{max} players",
  "{n}/{max} jogadores · {phone} com celular na sala o limite é 2": "{n}/{max} players · {phone} with a phone in the room the limit is 2",
  "Esperando o host começar...": "Waiting for the host to start...",
  "Chama pelo menos mais 1 pessoa! {players}": "Invite at least 1 more person! {players}",

  // Erros de conexão
  "Sala não encontrada. Confere o código?": "Room not found. Is the ID right?",
  "Esse navegador não suporta o modo online.": "This browser can't play online.",
  "Sem conexão com o servidor de salas. Verifica a internet.": "Can't reach the room server. Check your internet.",
  "Não deu pra criar a sala. Tenta de novo.": "Couldn't create the room. Try again.",
  "A conexão falhou. Tenta de novo.": "The connection failed. Try again.",
  "Versão diferente do jogo. Recarrega a página.": "Different game version. Reload the page.",
  "A partida já começou. Espera voltarem pra sala.": "The match already started. Wait for them to come back.",
  "No celular o online é de até 2 pessoas.": "With a phone, online is up to 2 people.",
  "Sala cheia: tem gente no celular, então o limite é 2.": "Room full: someone is on a phone, so the limit is 2.",
  "Sala cheia ({max} jogadores).": "Room full ({max} players).",
  "A sala não respondeu. Confere o código e tenta de novo.": "The room didn't answer. Check the ID and try again.",
  "O host encerrou a sala.": "The host closed the room.",
  "A sala fechou a conexão.": "The room closed the connection.",
  "Perdemos a conexão com a sala.": "We lost the connection to the room.",

  // Estações
  "Massa": "Dough",
  "Molho": "Sauce",
  "Queijo": "Cheese",
  "Cogumelo": "Mushroom",
  "Milho": "Corn",
  "Pimenta": "Pepper",
  "Forno 1": "Oven 1",
  "Forno 2": "Oven 2",
  "Forno 3": "Oven 3",
  "Entrega": "Delivery",
  "Lixo": "Trash",

  // Pizzas
  "Queijo Duplo": "Double Cheese",
  "Branca": "White",
  "Apimentada": "Spicy",
  "Bacon Duplo": "Double Bacon",
  "Especial da Casa": "House Special",
  "Diabólica": "Diavola",

  // Cozinha
  "PONTOS": "SCORE",
  "NÍVEL {n}/{max}": "LEVEL {n}/{max}",
  "PEDIDOS": "ORDERS",
  "Aguardando...": "Waiting...",
  "NÍVEL {level} · meta: {n} receitas pra {star}": "LEVEL {level} · goal: {n} pizzas for {star}",
  "Pizzas novas: {names}": "New pizzas: {names}",
  "{bolt} CUIDADO: AS LUZES VÃO APAGAR!": "{bolt} WATCH OUT: THE LIGHTS WILL GO OUT!",
  "{moon} NOITE FINAL: TODO MUNDO ACORDOU!": "{moon} FINAL NIGHT: EVERYONE IS AWAKE!",
  "SEM PIZZA!": "NO PIZZA!",
  "QUEIMADA! {trash}": "BURNT! {trash}",
  "ASSE PRIMEIRO!": "BAKE IT FIRST!",
  "{anger} ERRADO!": "{anger} WRONG!",
  "{stars} ESTRELA!": "{stars} STAR!",
  "JÁ ASSOU!": "ALREADY BAKED!",
  "FALTA RECHEIO!": "NEEDS TOPPINGS!",
  "{clock} ASSANDO...": "{clock} BAKING...",
  "MÃOS CHEIAS!": "HANDS FULL!",
  "MASSA PRIMEIRO!": "DOUGH FIRST!",
  "JÁ TEM MASSA!": "ALREADY HAS DOUGH!",
  "BLOQUEADO! {box}": "BLOCKED! {box}",
  "QUEIMOU!": "IT BURNED!",
  "PEDIDO PERDIDO!": "ORDER LOST!",
  "{boom} DERRUBOU!": "{boom} DROPPED!",
  "{anger} BICADA!": "{anger} PECKED!",
  "{clock} FIM DE TURNO! {clock}": "{clock} SHIFT OVER! {clock}",
  "{name} saiu": "{name} left",
  "{pause} O host saiu da aba do jogo...\nA partida volta quando ele voltar.": "{pause} The host left the game tab...\nThe match resumes when they come back.",
  "{wifi} Conexão instável...": "{wifi} Unstable connection...",

  // Pausa e menu da sala
  "PAUSADO": "PAUSED",
  "ESC: continuar · Q: menu": "ESC: resume · Q: menu",
  "O jogo continua rolando!": "The game keeps going!",

  // Tutorial
  "a MASSA": "the DOUGH",
  "o MOLHO": "the SAUCE",
  "o QUEIJO": "the CHEESE",
  "o BACON": "the BACON",
  "o COGUMELO": "the MUSHROOM",
  "o MILHO": "the CORN",
  "a PIMENTA": "the PEPPER",
  "Pegue {item}": "Grab {item}",
  "Pedido: {pizza}. Coloque {item}": "Order: {pizza}. Add {item}",
  "PRONTA! Tire do forno antes que queime": "READY! Take it out before it burns",
  "Assando... espere o aviso em cima do forno": "Baking... wait for the sign over the oven",
  "Queimou! Tire do forno": "It burned! Take it out of the oven",
  "Pizza queimada vai pro LIXO": "Burnt pizza goes in the TRASH",
  "Agora leve na ENTREGA!": "Now take it to DELIVERY!",
  "Ninguém pediu essa: jogue no LIXO": "Nobody ordered this one: TRASH it",
  "Essa não bate com o pedido: jogue no LIXO": "This doesn't match the order: TRASH it",
  "Tudo pronto: leve pro FORNO": "All set: take it to the OVEN",
  "Espere um forno ficar livre": "Wait for a free oven",
  "É ISSO AÍ! Agora é com você.": "THAT'S IT! You're on your own now.",

  // Resultados
  "NÍVEL {n} CONCLUÍDO!": "LEVEL {n} COMPLETE!",
  "NÍVEL {n}": "LEVEL {n}",
  "NÍVEL {n} ({seconds})": "LEVEL {n} ({seconds})",
  "Receitas: {n}  ·  Pontos da fase: {score}": "Pizzas: {n}  ·  Level score: {score}",
  "Total da equipe: {score}": "Team total: {score}",
  "{trophy} MELHORES DA FASE": "{trophy} BEST OF THE LEVEL",
  "Receitas entregues: {n}": "Pizzas delivered: {n}",
  "Pontos do nível: {score}": "Level score: {score}",
  "Faltou {n} receita para {stars}": "{n} pizza short of {stars}",
  "Faltaram {n} receitas para {stars}": "{n} pizzas short of {stars}",
  "Esperando o host": "Waiting for the host",
  "ESPAÇO: continuar · ESC: voltar pra sala": "SPACE: continue · ESC: back to room",
  "ESPAÇO: continuar · ESC: menu": "SPACE: continue · ESC: menu",
  "ESPAÇO: repetir · ESC: voltar pra sala": "SPACE: retry · ESC: back to room",
  "ESPAÇO: repetir · ESC: menu": "SPACE: retry · ESC: menu",
  "{trophy} A EQUIPE VENCEU! {trophy}": "{trophy} YOUR TEAM WON! {trophy}",
  "{trophy} VOCÊ VENCEU! {trophy}": "{trophy} YOU WIN! {trophy}",
  "{levels} níveis  ·  {star} {stars}  ·  {score} pontos": "{levels} levels  ·  {star} {stars}  ·  {score} points",
  "{trophy} RANKING DA SALA": "{trophy} ROOM RANKING",
  "{clock} TEMPO ESGOTADO! {clock}": "{clock} TIME'S UP! {clock}",
  "NÍVEL {level}  ·  Receitas: {n}  ·  precisa de {goal} para {star}": "LEVEL {level}  ·  Pizzas: {n}  ·  you need {goal} for {star}",
  "Receitas: {n}  ·  precisa de {goal} para {star}": "Pizzas: {n}  ·  you need {goal} for {star}",
  "Pontuação da equipe: {score}": "Team score: {score}",
  "Pontuação: {score}": "Score: {score}",
  "{trophy} MELHORES ATÉ AGORA": "{trophy} BEST SO FAR",

  // Ranking
  "NOME": "NAME",
  "{n}º": "{n}",
  "Buscando": "Loading",
  "Ninguém aqui ainda. Bora jogar! {pizza}": "Nobody here yet. Let's play! {pizza}",
  "{trophy} Os melhores do mundo todo": "{trophy} The best in the whole world",
  "{wifi} Sem o ranking global: só partidas deste aparelho": "{wifi} No world ranking: only games from this device",
  "{star} RECORDE MUNDIAL! {star}": "{star} WORLD RECORD! {star}",
  "{trophy} {n}º lugar no ranking global!": "{trophy} #{n} in the world ranking!",
  "{star} NOVO RECORDE! {star}": "{star} NEW RECORD! {star}",
  "{trophy} {n}º lugar no ranking!": "{trophy} #{n} in the ranking!",
  "Recorde: {score}": "Best: {score}",
  "Ainda sem recorde": "No record yet",

  // Página, fora do jogo
  "VIRE O CELULAR!": "TURN YOUR PHONE!",
  "O jogo é na horizontal.": "The game runs in landscape.",
  "Vire o celular: o jogo é na horizontal": "Turn your phone: the game runs in landscape",
  "Usar estação": "Use station",
  "Aumentar zoom": "Zoom in",
  "Diminuir zoom": "Zoom out",
};

// Sem escolha salva, segue o idioma do navegador
export const language = () =>
  settings.lang ?? (/^pt/i.test(navigator.language) ? "pt" : "en");

export const toggleLanguage = () =>
  setSetting("lang", language() === "en" ? "pt" : "en");

export function t(text, vars = {}) {
  const template = language() === "en" ? (EN[text] ?? text) : text;
  return String(template).replace(/\{(\w+)\}/g, (all, name) => vars[name] ?? ICON[name] ?? all);
}
