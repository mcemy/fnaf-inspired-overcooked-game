import { k } from "./engine.js";
import { ICON } from "./icons.js";
import { isHalloween } from "./dates.js";

// ==================== MOEDAS E LOJA ====================
// No fim de cada nível, os pontos viram moedas. Eles compram skins e fundos da
// pizzaria e power-ups (gastos um por nível). Valem no solo e no online, e cada
// pessoa usa os seus.
// Tudo fica salvo no aparelho.
export const POINTS_PER_COIN = 100;
// Power-ups ligados ao mesmo tempo
export const MAX_ACTIVE = 2;

// O desenho de cada uma está em src/freddy.js
export const SKINS = [
  { id: "classic", name: "Clássico", price: 0 },
  { id: "chef", name: "Chef", price: 40 },
  { id: "pirate", name: "Pirata", price: 60 },
  { id: "ninja", name: "Ninja", price: 80 },
  { id: "zombie", name: "Zumbi", price: 100 },
  { id: "robot", name: "Robô", price: 130 },
  { id: "astronaut", name: "Astronauta", price: 160 },
  { id: "king", name: "Rei", price: 200 },
  { id: "shadow", name: "Sombra", price: 250 },
  { id: "golden", name: "Dourado", price: 400 },
];

// O desenho de cada um está em src/themes.js, e os chapéus em src/costumes.js
export const THEMES = [
  { id: "classic", name: "Clássico", price: 0 },
  { id: "halloween", name: "Halloween", price: 80 },
  { id: "christmas", name: "Natal", price: 80 },
  { id: "newyear", name: "Ano Novo", price: 120 },
  { id: "june", name: "Festa Junina", price: 120 },
  { id: "easter", name: "Páscoa", price: 120 },
];

// blackout: só serve (e só é gasto) em nível com apagão
export const POWERUPS = [
  { id: "shoes", icon: ICON.shoe, name: "Tênis leve", info: "Você anda 10%\nmais rápido", price: 12 },
  { id: "coffee", icon: ICON.coffee, name: "Café da casa", info: "Os clientes esperam\n15% a mais", price: 12 },
  { id: "wood", icon: ICON.wood, name: "Lenha seca", info: "Sua pizza assa 1s\nmais rápido", price: 12 },
  { id: "mitt", icon: ICON.mitt, name: "Luva térmica", info: "Sua pizza demora 50%\na mais pra queimar", price: 8 },
  { id: "helmet", icon: ICON.helmet, name: "Capacete", info: "Aguenta a primeira\ntrombada do nível", price: 15 },
  { id: "lantern", icon: ICON.lantern, name: "Lanterna", info: "Luz maior no apagão\n(só gasta se apagar)", price: 8, blackout: true },
];

// A prateleira suspeita (aba SUSPEITOS): baratos demais, cada um com um efeito
// colateral. Funcionam como os outros power-ups (estoque, até MAX_ACTIVE em uso).
// info: duas linhas, como estão na prateleira
export const SHADY = [
  { id: "oldCoffee", icon: ICON.coffee, name: "Café de ontem", info: ["Os clientes esperam 30%", "a mais, e reclamam alto"], price: 1, shady: true },
  { id: "clownShoes", icon: ICON.shoe, name: "Tênis de palhaço", info: ["Você anda 20% mais rápido", "e buzina a cada passo"], price: 2, shady: true },
  { id: "fingerless", icon: ICON.mitt, name: "Luva sem dedo", info: ["Tira a pizza do forno antes,", "e você solta um grito"], price: 1, shady: true },
];
// Todos os power-ups, os da prateleira de sempre e os suspeitos
export const ALL_POWERUPS = [...POWERUPS, ...SHADY];

const KEY = "wallet";
// tickets: as moedas. É o nome antigo, que ficou para ninguém perder o que já juntou.
const EMPTY = {
  tickets: 0,
  skins: ["classic"],
  skin: "classic",
  themes: ["classic"],
  theme: "classic",
  stock: {},
  active: [],
};

export const wallet = () => ({ ...EMPTY, ...k.getData(KEY, null) });

export const coins = () => wallet().tickets;

function save(changes) {
  k.setData(KEY, { ...wallet(), ...changes });
}

function pay(price) {
  if (coins() < price) return false;
  save({ tickets: coins() - price });
  return true;
}

export function giveCoins(amount) {
  save({ tickets: coins() + amount });
}

// Troca os pontos de um nível por moedas e devolve quantas ganhou
export function earnCoins(points) {
  const earned = Math.max(0, Math.floor(points / POINTS_PER_COIN));
  if (earned) giveCoins(earned);
  return earned;
}

// ==================== SKINS E FUNDOS ====================
// Compra uma vez e fica: list é o catálogo, owned e worn são os campos salvos
// free(): o item que está de graça hoje (ou null). Só vale enquanto for o dia.
function collection(list, owned, worn, free = () => null) {
  const has = (id) => list.some((item) => item.id === id);
  const owns = (id) => wallet()[owned].includes(id) || free() === id;
  return {
    list,
    has,
    owns,
    current: () => (has(wallet()[worn]) && owns(wallet()[worn]) ? wallet()[worn] : "classic"),
    use(id) {
      if (owns(id)) save({ [worn]: id });
    },
    // De presente (os certificados, em src/certificates.js): ganha sem vestir
    give(id) {
      if (has(id) && !owns(id)) save({ [owned]: [...wallet()[owned], id] });
    },
    buy(id) {
      if (owns(id) || !pay(list.find((item) => item.id === id).price)) return false;
      save({ [owned]: [...wallet()[owned], id], [worn]: id });
      return true;
    },
  };
}

export const skins = collection(SKINS, "skins", "skin");
// 31 de outubro: o fundo de Halloween de graça (src/dates.js)
export const themes = collection(THEMES, "themes", "theme", () => (isHalloween() ? "halloween" : null));
export const isSkin = skins.has;
export const currentSkin = skins.current;
export const currentTheme = themes.current;

// ==================== POWER-UPS ====================
export const stockOf = (id) => wallet().stock[id] ?? 0;
export const isActive = (id) => stockOf(id) > 0 && wallet().active.includes(id);
const activeOnes = () => ALL_POWERUPS.filter(({ id }) => isActive(id)).map(({ id }) => id);

export function setActive(id, on) {
  const others = activeOnes().filter((other) => other !== id);
  if (on && (others.length >= MAX_ACTIVE || !stockOf(id))) return false;
  save({ active: on ? [...others, id] : others });
  return true;
}

export function buyPowerup(id) {
  const item = ALL_POWERUPS.find((p) => p.id === id);
  if (!pay(item.price)) return false;
  save({ stock: { ...wallet().stock, [id]: stockOf(id) + 1 } });
  // Já fica ligado, se couber. O suspeito não pede licença: tira o mais antigo.
  if (!setActive(id, true) && item.shady) {
    save({ active: [...activeOnes().filter((other) => other !== id).slice(1), id] });
  }
  return true;
}

// Lista que chega pela rede: só o que existe, e no máximo o que dá para ligar
export function powerupsFrom(ids) {
  const known = ALL_POWERUPS.filter(({ id }) => Array.isArray(ids) && ids.includes(id));
  return new Set(known.slice(0, MAX_ACTIVE).map(({ id }) => id));
}

// Começo de um nível: gasta um de cada power-up ligado e devolve quais valem
export function spendPowerups({ blackout }) {
  const used = ALL_POWERUPS.filter((p) => isActive(p.id) && (blackout || !p.blackout));
  const stock = { ...wallet().stock };
  used.forEach(({ id }) => stock[id]--);
  save({ stock });
  return new Set(used.map(({ id }) => id));
}
