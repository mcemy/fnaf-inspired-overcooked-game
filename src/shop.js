import { k } from "./engine.js";
import { ICON } from "./icons.js";

// ==================== TICKETS E LOJA ====================
// No fim de cada nível, os pontos viram tickets. Eles compram skins (valem em
// todos os modos) e power-ups (gastos um por nível, só no jogo solo).
// Tudo fica salvo no aparelho.
export const POINTS_PER_TICKET = 100;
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

// blackout: só serve (e só é gasto) em nível com apagão
export const POWERUPS = [
  { id: "shoes", icon: ICON.shoe, name: "Tênis leve", info: "Você anda 10%\nmais rápido", price: 12 },
  { id: "coffee", icon: ICON.coffee, name: "Café da casa", info: "Os clientes esperam\n15% a mais", price: 12 },
  { id: "wood", icon: ICON.wood, name: "Lenha seca", info: "O forno assa 1s\nmais rápido", price: 12 },
  { id: "mitt", icon: ICON.mitt, name: "Luva térmica", info: "A pizza demora 50%\na mais pra queimar", price: 8 },
  { id: "helmet", icon: ICON.helmet, name: "Capacete", info: "Aguenta a primeira\ntrombada do nível", price: 15 },
  { id: "lantern", icon: ICON.lantern, name: "Lanterna", info: "Luz maior no apagão\n(só gasta se apagar)", price: 8, blackout: true },
];

const KEY = "wallet";
const EMPTY = { tickets: 0, skins: ["classic"], skin: "classic", stock: {}, active: [] };

export const isSkin = (id) => SKINS.some((s) => s.id === id);
export const wallet = () => ({ ...EMPTY, ...k.getData(KEY, null) });

function save(changes) {
  k.setData(KEY, { ...wallet(), ...changes });
}

function pay(price) {
  const { tickets } = wallet();
  if (tickets < price) return false;
  save({ tickets: tickets - price });
  return true;
}

// Troca os pontos de um nível por tickets e devolve quantos ganhou
export function earnTickets(points) {
  const earned = Math.max(0, Math.floor(points / POINTS_PER_TICKET));
  if (earned) save({ tickets: wallet().tickets + earned });
  return earned;
}

// ==================== SKINS ====================
export function currentSkin() {
  const { skin } = wallet();
  return isSkin(skin) ? skin : "classic";
}

export const ownsSkin = (id) => wallet().skins.includes(id);

export function buySkin(id) {
  const skin = SKINS.find((s) => s.id === id);
  if (ownsSkin(id) || !pay(skin.price)) return false;
  save({ skins: [...wallet().skins, id], skin: id });
  return true;
}

export function wearSkin(id) {
  if (ownsSkin(id)) save({ skin: id });
}

// ==================== POWER-UPS ====================
export const stockOf = (id) => wallet().stock[id] ?? 0;
export const isActive = (id) => stockOf(id) > 0 && wallet().active.includes(id);
const activeOnes = () => POWERUPS.filter(({ id }) => isActive(id)).map(({ id }) => id);

export function setActive(id, on) {
  const others = activeOnes().filter((other) => other !== id);
  if (on && (others.length >= MAX_ACTIVE || !stockOf(id))) return false;
  save({ active: on ? [...others, id] : others });
  return true;
}

export function buyPowerup(id) {
  if (!pay(POWERUPS.find((p) => p.id === id).price)) return false;
  save({ stock: { ...wallet().stock, [id]: stockOf(id) + 1 } });
  // Já fica ligado, se couber
  setActive(id, true);
  return true;
}

// Começo de um nível solo: gasta um de cada power-up ligado e devolve quais valem
export function spendPowerups({ blackout }) {
  const used = POWERUPS.filter((p) => isActive(p.id) && (blackout || !p.blackout));
  const stock = { ...wallet().stock };
  used.forEach(({ id }) => stock[id]--);
  save({ stock });
  return new Set(used.map(({ id }) => id));
}
