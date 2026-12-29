// ==================== OPÇÕES (salvas no navegador) ====================
// Sem depender do Kaplay: o engine já precisa saber do CRT na hora de abrir.
const KEY = "fnaf-pizza-options";

const DEFAULTS = {
  music: 7,
  sfx: 8,
  // null: ligado no computador, desligado no celular (ver src/crt.js)
  crt: null,
  tutorialDone: false,
  // null: segue o idioma do navegador (ver src/i18n.js)
  lang: null,
  // Menos flashes: nada que cubra a tela pisca mais de 3 vezes por segundo (W3C)
  calm: false,
};
export const VOLUME_MAX = 10;

function read() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...DEFAULTS };
  }
}

export const settings = read();
const listeners = new Set();

export function setSetting(name, value) {
  settings[name] = value;
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Navegador sem armazenamento (aba anônima): vale só até fechar
  }
  listeners.forEach((fn) => fn(name, value));
}

export const onSettingChange = (fn) => listeners.add(fn);

export const isCalm = () => settings.calm === true;
