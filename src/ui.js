import {
  k,
  C,
  WHITE,
  ORANGE,
  YELLOW,
  GRAY,
  RED,
  toColor,
  snap,
  drawText,
  drawSpriteAt,
  frameAt,
} from "./engine.js";
import { GAME_WIDTH, GAME_HEIGHT } from "./config.js";
import { ICON } from "./icons.js";
import { t, language, toggleLanguage } from "./i18n.js";
import { box, drawBox, drawShade } from "./draw.js";
import { isMuted, toggleMute, playSfx } from "./audio.js";
import {
  canFullscreen,
  isFullscreen,
  isMobile,
  toggleFullscreen,
} from "./device.js";
import { padIcons, showPadHints, usingTouch } from "./gamepad.js";
import {
  closeModal,
  currentModal,
  isFocused,
  isFocusShown,
  isModalOpen,
  registerButton,
  setModal,
  setTyping,
} from "./nav.js";
import { toggleCrt, isCrtOn } from "./crt.js";
import { settings, setSetting, isCalm, VOLUME_MAX } from "./settings.js";
import { sceneSprite } from "./themes.js";

// Enquanto alguém digita um nome/código, a tecla M não pode mutar o jogo
const typing = { active: false };

export function setTypingActive(active) {
  typing.active = active;
}

// ==================== UI HELPERS ====================
// scene: "spotlight" (menu) ou "backroom" (outras telas)
export function addBackdrop(scene = "backroom") {
  return k.add([
    k.z(0),
    {
      draw() {
        drawSpriteAt(sceneSprite(scene), 0, 0);
      },
    },
  ]);
}

// Luz piscando de vez em quando, como as lâmpadas da pizzaria
// often: pisca umas três vezes mais (sexta-feira 13, src/dates.js)
export function addLightFlicker(
  area = { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT },
  { often = false } = {},
) {
  const gap = often ? 1 / 3 : 1;
  let nextFlicker = k.rand(4, 9) * gap;
  let flickerTime = 0;

  return k.add([
    k.z(80),
    {
      update() {
        nextFlicker -= k.dt();
        flickerTime = Math.max(0, flickerTime - k.dt());
        if (nextFlicker <= 0) {
          flickerTime = 0.35;
          nextFlicker = k.rand(6, 14) * gap;
        }
      },
      draw() {
        // Com menos flashes, a luz só baixa um pouco, sem piscar
        if (flickerTime > 0 && (isCalm() || Math.sin(flickerTime * 60) > 0)) {
          drawShade(area.x, area.y, area.width, area.height, 1);
        }
      },
    },
  ]);
}

export function addPanel(width, height, pos, parent = k) {
  return parent.add([
    k.z(10),
    {
      draw() {
        drawBox(pos.x, pos.y, width, height, {
          fill: C.night,
          border: ORANGE,
          shadow: 8,
        });
      },
    },
  ]);
}

// scale: 1 (texto) ou 2, 3... (títulos)
export function addLabel(
  text,
  pos,
  { scale = 1, color = WHITE, outline = false, parent = k } = {},
) {
  return parent.add([
    k.z(11),
    {
      text,
      color,
      draw() {
        drawText({ text: this.text, pos, scale, color: this.color, outline });
      },
    },
  ]);
}

// Cada tom de botão: frente, brilho em cima e sombra embaixo
const TONES = {
  green: [C.green, C.lime, C.forest],
  orange: [C.orange, C.yellow, C.wood],
  blue: [C.blue, C.sky, C.navy],
  red: [C.red, C.tomato, C.maroon],
  dim: [C.plum, C.haze, C.dusk],
};
const PRESS_TIME = 0.07;
const DEPTH = 4;

// first: o que já vem selecionado para quem joga no controle
// focusable: false deixa o botão só para o mouse e o toque
export function addButton(
  text,
  pos,
  onPress,
  {
    width = 240,
    height = 54,
    scale = 1,
    tone = "green",
    parent = k,
    first = false,
    focusable = true,
  } = {},
) {
  const button = parent.add([
    k.rect(width, height),
    k.pos(snap(pos.x), snap(pos.y)),
    k.anchor("center"),
    k.opacity(0),
    k.area(),
    k.z(20),
    {
      tone,
      first,
      label: { text },
      pressed: false,
      // Com o mouse em cima, ou selecionado no controle
      isHot() {
        return isFocusShown() ? isFocused(this) : this.isHovering() && canPress();
      },
      // Afunda primeiro, age logo depois: dá tempo de ver o botão descer
      press() {
        if (this.hidden || this.pressed || !canPress()) return;
        this.pressed = true;
        playSfx("blip");
        k.wait(PRESS_TIME, () => {
          if (!this.exists()) return;
          this.pressed = false;
          onPress();
        });
      },
      draw() {
        const [face, light, dark] = TONES[this.tone];
        const hover = this.isHot();
        const sink = this.pressed ? DEPTH : 0;
        // Moldura piscando em volta do selecionado: dá para achar de longe, na TV
        if (isFocused(this)) {
          drawBox(0, DEPTH / 2, width + 12, height + 12 + DEPTH, {
            fill: C.ink,
            border: frameAt(4, 2) ? YELLOW : ORANGE,
          });
        }
        drawBox(0, sink, width, height, {
          fill: hover ? light : face,
          border: hover ? WHITE : C.ink,
          shadow: DEPTH - sink,
          light: hover ? null : light,
          dark,
        });
        drawText({
          text: this.label.text,
          pos: k.vec2(0, sink - 1),
          scale,
          outline: true,
        });
      },
    },
  ]);

  const canPress = () => !isModalOpen() || button.parent === currentModal();

  button.onHover(() => canPress() && k.setCursor("pointer"));
  button.onHoverEnd(() => k.setCursor("default"));
  button.onClick(() => button.press());
  if (focusable) registerButton(button);

  return button;
}

// Botão pequeno da faixa de cima, contando da direita para a esquerda
export function addCornerButton(icon, slot, onPress) {
  const button = addButton(icon, k.vec2(968 - slot * 46, 16), onPress, {
    width: 40,
    height: 28,
    tone: "dim",
  });
  button.z = 150;
  button.corner = true;
  return button;
}

export function addSoundButton() {
  const icon = () => (isMuted() ? ICON.soundOff : ICON.soundOn);
  const toggle = () => {
    toggleMute();
    button.label.text = icon();
  };

  const button = addCornerButton(icon(), 0, toggle);
  k.onKeyPress("m", () => {
    if (!typing.active) toggle();
  });
  return button;
}

// color pode ser uma cor do Kaplay ou o nome dela ("RED"), que é o que vem pela rede
export function showFeedback(
  text,
  pos,
  { color = WHITE, scale = 1, duration = 0.9, rise = true } = {},
) {
  let age = 0;
  const lines = String(text).split("\n").length;
  return k.add([
    k.z(200),
    {
      update() {
        age += k.dt();
        if (age >= duration) this.destroy();
      },
      draw() {
        // No fim pisca em vez de ficar transparente
        if (duration - age < 0.3 && Math.floor(age * 20) % 2) return;
        const jump = age < 0.06 ? 6 : age < 0.12 ? -4 : 0;
        drawText({
          text,
          pos: k.vec2(pos.x, pos.y + jump - (rise ? age * 34 : 0)),
          scale,
          color: toColor(color),
          outline: true,
          align: lines > 1 ? "center" : "left",
        });
      },
    },
  ]);
}

export function addStars(count, y, { spacing = 92 } = {}) {
  const half = 38;
  [-1, 0, 1].forEach((offset, i) => {
    const earned = i < count;
    const x = GAME_WIDTH / 2 + offset * spacing - half;
    const star = k.add([
      k.z(11),
      {
        shown: false,
        age: 0,
        update() {
          if (this.shown) this.age += k.dt();
        },
        draw() {
          drawSpriteAt("star-big", x, y - half, { frame: 1 });
          if (!this.shown) return;
          // Cai em cima da vazia e quica
          const drop = [-40, -16, 0, -8, -2, 0][Math.min(5, Math.floor(this.age * 24))];
          drawSpriteAt("star-big", x, y - half + drop, { frame: 0 });
        },
      },
    ]);
    if (!earned) return;
    k.wait(0.5 + i * 0.3, () => {
      star.shown = true;
      playSfx("star");
    });
  });
}

// ==================== OPÇÕES ====================
// extra: linhas a mais no fim, cada uma { label, button, onPress }
// onLanguage: trocou o idioma; quem abriu refaz os textos e abre as opções de novo
export function openOptions({ extra = [], onLanguage } = {}) {
  if (isModalOpen()) return;
  const cx = GAME_WIDTH / 2;
  const ROW = 42;
  const height = 146 + (5 + extra.length + (canFullscreen ? 1 : 0)) * ROW;
  const top = GAME_HEIGHT / 2 - height / 2;
  const parent = k.add([k.z(500)]);
  setModal(parent);

  parent.add([
    k.z(1),
    {
      draw() {
        drawShade(0, 0, GAME_WIDTH, GAME_HEIGHT, 2);
      },
    },
  ]);
  addPanel(560, height, k.vec2(cx, GAME_HEIGHT / 2), parent);
  addLabel(t("{gear} OPÇÕES"), k.vec2(cx, top + 38), { scale: 2, color: ORANGE, parent });

  let y = top + 92;
  const row = (label) => {
    const rowY = y;
    parent.add([
      k.z(11),
      {
        draw() {
          drawText({ text: label, pos: k.vec2(cx - 240, rowY), anchor: "left" });
        },
      },
    ]);
    y += ROW;
    return rowY;
  };

  const volume = (label, name) => {
    const rowY = row(label);
    const change = (step) => () => {
      setSetting(name, k.clamp(settings[name] + step, 0, VOLUME_MAX));
      playSfx("interaction");
    };
    addButton(ICON.left, k.vec2(cx - 60, rowY), change(-1), { width: 44, height: 36, tone: "dim", parent });
    addButton(ICON.right, k.vec2(cx + 216, rowY), change(1), { width: 44, height: 36, tone: "dim", parent });
    parent.add([
      k.z(11),
      {
        draw() {
          for (let i = 0; i < VOLUME_MAX; i++) {
            const on = i < settings[name];
            const color = on ? (i > 7 ? RED : i > 5 ? YELLOW : C.lime) : C.plum;
            box(cx - 28 + i * 22, rowY - 12, 16, 24, color);
          }
        },
      },
    ]);
  };
  volume(t("{note}  Música"), "music");
  volume(t("{soundOn}  Efeitos"), "sfx");

  const toggle = (label, isOn, change) => {
    const button = addButton("", k.vec2(cx + 160, row(label)), change, { width: 156, height: 36, parent });
    const refresh = () => {
      button.label.text = t(isOn() ? "LIGADA" : "DESLIGADA");
      button.tone = isOn() ? "green" : "dim";
    };
    refresh();
    button.onUpdate(refresh);
  };
  toggle(t("{tv}  Tela de tubo (CRT)"), isCrtOn, toggleCrt);
  toggle(t("{bolt}  Menos flashes"), isCalm, () => setSetting("calm", !isCalm()));
  if (canFullscreen) {
    toggle(t("{tv}  Tela cheia"), isFullscreen, () =>
      toggleFullscreen().catch(() => playSfx("error")),
    );
  }

  // Com o nome nos dois idiomas, para quem não entende o que está na tela
  const english = language() === "en";
  const languageY = row(`${english ? ICON.flagUS : ICON.flagBR}  ${t("Idioma / Language")}`);
  addButton(
    english ? "ENGLISH" : "PORTUGUÊS",
    k.vec2(cx + 160, languageY),
    () => {
      toggleLanguage();
      onLanguage?.();
    },
    { width: 156, height: 36, tone: "blue", parent },
  );

  extra.forEach(({ label, button, onPress }) => {
    const rowY = row(label);
    const b = addButton(
      button,
      k.vec2(cx + 160, rowY),
      () => {
        b.label.text = onPress() ?? button;
      },
      { width: 156, height: 36, tone: "blue", parent },
    );
  });

  addButton(t("PRONTO"), k.vec2(cx, y + 8), closeModal, { width: 200, height: 44, parent, first: true });
}

// ==================== CODE INPUT (estilo fliperama) ====================
// Casinhas de letras: digita direto no teclado, ou ↑↓ troca a letra e ←→ muda de casinha.
// No toque, as setas em cada casinha: o teclado do celular taparia a tela toda.
//
// Vários campos na mesma tela (ID da sala + nome) formam um grupo: o teclado
// vai só para o campo ativo, TAB troca de campo, e tocar num campo ativa ele.
export function createInputGroup() {
  const group = { inputs: [], active: null };

  group.focus = (input, { selectAll = false } = {}) => {
    group.active = input;
    input.focused(selectAll);
  };

  group.next = () => {
    if (group.inputs.length < 2) return;
    const i = group.inputs.indexOf(group.active);
    group.focus(group.inputs[(i + 1) % group.inputs.length], { selectAll: true });
  };

  // Um handler por tecla para o grupo todo: se cada campo escutasse sozinho,
  // a letra que completa um campo também cairia no próximo
  const toActive = (key) => (...args) => group.active?.keys[key]?.(...args);
  setTyping({
    onStep: (step) => toActive({ left: "onLeft", right: "onRight", up: "onUp", down: "onDown" }[step])(),
    onPad(pressed) {
      if (pressed.has("start")) toActive("onEnter")();
      else if (pressed.has("south")) toActive("onAdvance")();
      else if (pressed.has("west")) toActive("onBackspace")();
      else if (pressed.has("north")) group.next();
    },
  });
  k.onCharInput(toActive("onChar"));
  k.onKeyPressRepeat("backspace", toActive("onBackspace"));
  k.onKeyPressRepeat("left", toActive("onLeft"));
  k.onKeyPressRepeat("right", toActive("onRight"));
  k.onKeyPressRepeat("up", toActive("onUp"));
  k.onKeyPressRepeat("down", toActive("onDown"));
  k.onKeyPress("enter", toActive("onEnter"));
  k.onKeyPress("tab", () => group.next());

  return group;
}

// Casinhas com uma letra cada, sem desenho nenhum: também servem para os nomes da
// partida local (src/scenes/local.js). onChange(texto) e onComplete são opcionais.
export function createSlots({ length, charset, initial = "", onChange, onComplete }) {
  const slots = Array.from({ length }, (_, i) =>
    charset.includes(initial[i]) ? initial[i] : "",
  );
  const last = length - 1;
  const editor = {
    slots,
    cursor: Math.min(slots.filter(Boolean).length, last),
    // Já veio com texto: a primeira letra digitada substitui tudo
    fresh: false,
    value: () => slots.join(""),
    type(ch) {
      const c = ch.toUpperCase();
      if (c.length !== 1 || !charset.includes(c)) return;
      if (editor.fresh) editor.clear();
      const filledLast = editor.cursor === last;
      slots[editor.cursor] = c;
      editor.cursor = Math.min(editor.cursor + 1, last);
      changed();
      if (filledLast) onComplete?.();
    },
    clear() {
      slots.fill("");
      editor.cursor = 0;
      editor.fresh = false;
    },
    backspace() {
      if (editor.fresh) editor.clear();
      else if (slots[editor.cursor]) slots[editor.cursor] = "";
      else if (editor.cursor > 0) slots[--editor.cursor] = "";
      changed();
    },
    move(step) {
      editor.fresh = false;
      editor.cursor = k.clamp(editor.cursor + step, 0, last);
    },
    cycle(step, i = editor.cursor) {
      editor.fresh = false;
      editor.cursor = i;
      // indexOf("") daria 0: casinha vazia começa do primeiro caractere
      const idx = slots[i] ? charset.indexOf(slots[i]) : -1;
      const next =
        idx === -1
          ? step > 0
            ? 0
            : charset.length - 1
          : (idx + step + charset.length) % charset.length;
      slots[i] = charset[next];
      changed();
    },
    // A/X no controle: vai para a próxima letra e, no fim, devolve true (pode confirmar)
    advance() {
      if (editor.fresh || !slots[editor.cursor] || editor.cursor === last) return true;
      editor.move(1);
      return false;
    },
  };
  const changed = () => onChange?.(editor.value());
  return editor;
}

// Segurando a seta, as letras vão passando
const HOLD_FIRST = 0.4;
const HOLD_NEXT = 0.12;
function repeatWhileHeld(button, action) {
  let next = null;
  button.onClick(() => (next = HOLD_FIRST));
  button.onUpdate(() => {
    if (next === null) return;
    if (!k.isMouseDown() || !button.isHovering()) {
      next = null;
      return;
    }
    next -= k.dt();
    if (next > 0) return;
    next = HOLD_NEXT;
    action();
  });
}

export function addCodeInput({
  length,
  charset,
  initial = "",
  pos,
  label = "",
  onSubmit,
  onChange,
  // Chamado quando a última casinha é preenchida digitando
  onComplete,
  group = createInputGroup(),
  slotWidth = 64,
  slotHeight = 76,
  textScale = 3,
}) {
  typing.active = true;

  const editor = createSlots({ length, charset, initial, onChange, onComplete });
  const { slots, value } = editor;
  let enabled = true;
  const whenEnabled = (action) => (...args) => enabled && action(...args);

  const gap = slotWidth + Math.round(slotWidth * 0.22);
  const startX = pos.x - ((length - 1) * gap) / 2;
  const slotX = (i) => snap(startX + i * gap);
  // No celular são o único jeito de escrever: maiores, para o dedo
  const arrowHeight = isMobile ? 40 : Math.round(slotHeight * 0.38);
  const arrowOffset = slotHeight / 2 + arrowHeight / 2 + 6;

  const input = {};
  const isActive = () => group.active === input;
  const submit = () => onSubmit?.(value());

  input.keys = {
    onChar: whenEnabled(editor.type),
    onBackspace: whenEnabled(editor.backspace),
    onLeft: whenEnabled(() => editor.move(-1)),
    onRight: whenEnabled(() => editor.move(1)),
    onUp: whenEnabled(() => editor.cycle(1)),
    onDown: whenEnabled(() => editor.cycle(-1)),
    onEnter: whenEnabled(submit),
    // No último campo confirma; nos outros, passa para o próximo
    onAdvance: whenEnabled(() => {
      if (!editor.advance()) return;
      if (group.inputs.at(-1) === input) submit();
      else group.next();
    }),
  };
  input.focused = (selectAll) => {
    editor.fresh = selectAll && slots.some(Boolean);
    if (editor.fresh) editor.cursor = 0;
    else if (!slots[editor.cursor]) editor.cursor = Math.max(0, slots.indexOf(""));
  };

  // Clicar/tocar num campo ativa ele
  const activate = () => {
    if (!isActive()) group.focus(input);
  };

  k.add([
    k.z(12),
    {
      draw() {
        const active = enabled && isActive();
        if (label) {
          drawText({
            text: label,
            pos: k.vec2(pos.x, pos.y - slotHeight / 2 - arrowHeight - 26),
            color: active ? YELLOW : GRAY,
          });
        }
        slots.forEach((ch, i) => {
          const selected = active && i === editor.cursor;
          drawBox(slotX(i), pos.y, slotWidth, slotHeight, {
            fill: editor.fresh && active ? C.plum : C.ink,
            border: selected ? YELLOW : C.haze,
          });
          drawText({
            text: ch || "_",
            pos: k.vec2(slotX(i), pos.y - 6),
            scale: textScale,
            color: ch ? (active ? ORANGE : C.tan) : C.plum,
          });
          if (selected && frameAt(3, 2) === 0) {
            box(snap(slotX(i) - slotWidth / 2) + 12, snap(pos.y + slotHeight / 2) - 12, slotWidth - 24, 4, YELLOW);
          }
        });
      },
    },
  ]);

  slots.forEach((_, i) => {
    const tapArea = k.add([
      k.rect(slotWidth, slotHeight),
      k.pos(slotX(i), pos.y),
      k.anchor("center"),
      k.opacity(0),
      k.area(),
      k.z(13),
    ]);
    tapArea.onClick(() => {
      if (!enabled) return;
      activate();
      editor.fresh = false;
      editor.cursor = i;
    });

    const arrow = {
      width: isMobile ? slotWidth : slotWidth - 8,
      height: arrowHeight,
      tone: "dim",
      focusable: false,
    };
    const press = (step) => () => {
      if (!enabled) return;
      activate();
      editor.cycle(step, i);
    };
    const addArrow = (icon, y, step) =>
      repeatWhileHeld(addButton(icon, k.vec2(slotX(i), y), press(step), arrow), press(step));
    addArrow(ICON.up, pos.y - arrowOffset, 1);
    addArrow(ICON.down, pos.y + arrowOffset, -1);
  });

  group.inputs.push(input);
  if (!group.active) group.focus(input);

  return {
    value,
    focus(selectAll = false) {
      group.focus(input, { selectAll });
    },
    setEnabled(v) {
      enabled = v;
    },
  };
}

// Troca as teclas de uma dica pelos botões do controle:
// "ESPAÇO: continuar · ESC: menu" vira "(A) continuar · (B) menu"
export function withPadButtons(text) {
  const { south, east } = padIcons();
  return text
    .split(" · ")
    .filter((part) => !/^(TAB|Q): /.test(part))
    .map((part) => part.replace(/^(\S+): /, (_, key) => `${key === "ESC" ? east : south} `))
    .join(" · ");
}

// Dica de atalhos, conforme o que a pessoa está usando. pad: texto próprio para o
// controle · touch: o que mostrar no celular (sem ele, nada)
export function addKeyHint(text, y, { pad = () => withPadButtons(text), touch = null, parent = k } = {}) {
  if (isMobile && !touch) return null;
  const current = () => (showPadHints() ? pad() : usingTouch() && touch ? touch : text);
  const label = addLabel(current(), k.vec2(GAME_WIDTH / 2, y), { color: GRAY, parent });
  label.onUpdate(() => (label.text = current()));
  return label;
}

// Dica das telas de digitar com o controle
export const padTypingHint = () =>
  t("{dpad} trocar letra · {south} avançar · {west} apagar · {east} voltar", padIcons());
