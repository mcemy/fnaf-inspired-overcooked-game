import {
  k,
  fontFor,
  WHITE,
  BLACK,
  INK,
  ORANGE,
  GREEN,
  YELLOW,
  GRAY,
  toColor,
} from "./engine.js";
import { GAME_WIDTH, GAME_HEIGHT } from "./config.js";
import { drawCheckerFloor, drawVignette } from "./draw.js";
import { isMuted, toggleMute, playSfx } from "./audio.js";
import { isMobile, setNativeKeyboardTarget } from "./device.js";

// Enquanto alguém digita um nome/código, a tecla M não pode mutar o jogo
const typing = { active: false };

export function resetTyping() {
  typing.active = false;
  setNativeKeyboardTarget(null);
}

// ==================== UI HELPERS ====================
export function addBackdrop({ dim = 0.5 } = {}) {
  return k.add([
    k.z(0),
    {
      draw() {
        drawCheckerFloor(0, 0, GAME_WIDTH, GAME_HEIGHT);
        k.drawRect({
          width: GAME_WIDTH,
          height: GAME_HEIGHT,
          color: BLACK,
          opacity: dim,
        });
        drawVignette(0, 0, GAME_WIDTH, GAME_HEIGHT, 0.6);
      },
    },
  ]);
}

// Luz piscando de vez em quando, como as lâmpadas da pizzaria
export function addLightFlicker(
  area = { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT },
) {
  let nextFlicker = k.rand(4, 9);
  let flickerTime = 0;

  return k.add([
    k.z(300),
    {
      update() {
        nextFlicker -= k.dt();
        flickerTime = Math.max(0, flickerTime - k.dt());
        if (nextFlicker <= 0) {
          flickerTime = 0.35;
          nextFlicker = k.rand(6, 14);
        }
      },
      draw() {
        if (flickerTime > 0 && Math.sin(flickerTime * 60) > 0) {
          k.drawRect({
            pos: k.vec2(area.x, area.y),
            width: area.width,
            height: area.height,
            color: BLACK,
            opacity: 0.4,
          });
        }
      },
    },
  ]);
}

export function addPanel(width, height, pos, parent = k) {
  return parent.add([
    k.rect(width, height, { radius: 16 }),
    k.pos(pos),
    k.anchor("center"),
    k.color(22, 18, 34),
    k.opacity(0.94),
    k.outline(4, ORANGE),
    k.z(10),
  ]);
}

export function addLabel(
  text,
  pos,
  { size = 20, color = WHITE, parent = k } = {},
) {
  return parent.add([
    k.text(text, { size, font: fontFor(size) }),
    k.pos(pos),
    k.anchor("center"),
    k.color(color),
    k.z(11),
  ]);
}

export function addButton(
  text,
  pos,
  onPress,
  { width = 240, height = 54, size = 24, color = GREEN, parent = k } = {},
) {
  const button = parent.add([
    k.rect(width, height, { radius: 12 }),
    k.pos(pos),
    k.anchor("center"),
    k.color(color),
    k.outline(3, INK),
    k.area(),
    k.scale(1),
    k.z(20),
  ]);

  button.label = button.add([
    k.text(text, { size, font: fontFor(size) }),
    k.anchor("center"),
  ]);

  button.onHover(() => {
    button.scale = k.vec2(1.06);
    k.setCursor("pointer");
  });
  button.onHoverEnd(() => {
    button.scale = k.vec2(1);
    k.setCursor("default");
  });
  button.onClick(() => {
    if (!button.hidden) onPress();
  });

  return button;
}

export function addSoundButton() {
  const icon = () => (isMuted() ? "🔇" : "🔊");
  const toggle = () => {
    toggleMute();
    button.label.text = icon();
  };

  const button = addButton(icon(), k.vec2(962, 22), toggle, {
    width: 40,
    height: 32,
    size: 18,
    color: k.rgb(60, 54, 80),
  });
  button.z = 150;
  k.onKeyPress("m", () => {
    if (!typing.active) toggle();
  });
  return button;
}

// color pode ser uma cor do Kaplay ou o nome dela ("RED"), que é o que vem pela rede
export function showFeedback(
  text,
  pos,
  { color = WHITE, size = 16, duration = 0.9, rise = true } = {},
) {
  const label = k.add([
    k.text(text, { size, font: fontFor(size) }),
    k.pos(pos),
    k.anchor("center"),
    k.color(toColor(color)),
    k.opacity(1),
    k.scale(0.4),
    ...(rise ? [k.move(k.UP, 30)] : []),
    k.lifespan(duration, { fade: 0.3 }),
    k.z(200),
  ]);
  k.tween(0.4, 1, 0.2, (s) => (label.scale = k.vec2(s)), k.easings.easeOutBack);
  return label;
}

export function addStars(count, y, { size = 48, spacing = 70 } = {}) {
  [-1, 0, 1].forEach((offset, i) => {
    const earned = i < count;
    const star = k.add([
      k.text("⭐", { size, font: fontFor(size) }),
      k.pos(GAME_WIDTH / 2 + offset * spacing, y),
      k.anchor("center"),
      k.opacity(earned ? 1 : 0.18),
      k.scale(earned ? 0 : 1),
      k.z(11),
    ]);

    if (earned) {
      k.wait(0.3 + i * 0.25, () => {
        playSfx("interaction");
        k.tween(
          0,
          1,
          0.3,
          (s) => (star.scale = k.vec2(s)),
          k.easings.easeOutBack,
        );
      });
    }
  });
}

// ==================== CODE INPUT (estilo fliperama) ====================
// Casinhas de letras: digita direto no teclado, ou ↑↓ troca a letra e ←→ muda de casinha.
// No toque tem ▲▼ em cada casinha e, tocando na tela, abre o teclado do celular.
//
// Vários campos na mesma tela (ID da sala + nome) formam um grupo: o teclado
// vai só para o campo ativo, TAB troca de campo, e tocar num campo ativa ele.
export function createInputGroup() {
  const group = { inputs: [], active: null };

  group.focus = (input, { selectAll = false } = {}) => {
    group.active = input;
    input.focused(selectAll);
    setNativeKeyboardTarget(input.keys);
  };

  group.next = () => {
    if (group.inputs.length < 2) return;
    const i = group.inputs.indexOf(group.active);
    group.focus(group.inputs[(i + 1) % group.inputs.length], { selectAll: true });
  };

  // Um handler por tecla para o grupo todo: se cada campo escutasse sozinho,
  // a letra que completa um campo também cairia no próximo
  const toActive = (key) => (...args) => group.active?.keys[key]?.(...args);
  k.onCharInput(toActive("onChar"));
  k.onKeyPressRepeat("backspace", toActive("onBackspace"));
  k.onKeyPressRepeat("left", toActive("onLeft"));
  k.onKeyPressRepeat("right", toActive("onRight"));
  k.onKeyPressRepeat("up", toActive("onUp"));
  k.onKeyPressRepeat("down", toActive("onDown"));
  k.onKeyPress("enter", toActive("onEnter"));
  k.onKeyPress("escape", toActive("onCancel"));
  k.onKeyPress("tab", () => group.next());

  return group;
}

export function addCodeInput({
  length,
  charset,
  initial = "",
  pos,
  label = "",
  onSubmit,
  onCancel,
  onChange,
  // Chamado quando a última casinha é preenchida digitando
  onComplete,
  group = createInputGroup(),
  slotWidth = 64,
  slotHeight = 76,
  textSize = 48,
}) {
  typing.active = true;

  const slots = Array.from({ length }, (_, i) =>
    charset.includes(initial[i]) ? initial[i] : "",
  );
  let cursor = Math.min(slots.filter(Boolean).length, length - 1);
  let enabled = true;
  // Acabou de ganhar foco com texto: a primeira tecla substitui tudo
  let fresh = false;

  const gap = slotWidth + Math.round(slotWidth * 0.22);
  const startX = pos.x - ((length - 1) * gap) / 2;
  const slotX = (i) => startX + i * gap;
  const arrowHeight = Math.round(slotHeight * 0.38);
  const arrowOffset = slotHeight / 2 + arrowHeight / 2 + 6;

  const input = {};
  const isActive = () => group.active === input;
  const value = () => slots.join("");
  const changed = () => onChange?.(value());

  function typeChar(ch) {
    if (!enabled) return;
    const c = ch.toUpperCase();
    if (c.length !== 1 || !charset.includes(c)) return;
    if (fresh) {
      slots.fill("");
      cursor = 0;
      fresh = false;
    }
    const filledLast = cursor === length - 1;
    slots[cursor] = c;
    cursor = Math.min(cursor + 1, length - 1);
    changed();
    if (filledLast) onComplete?.();
  }

  function backspace() {
    if (!enabled) return;
    if (fresh) {
      slots.fill("");
      cursor = 0;
      fresh = false;
    } else if (slots[cursor]) {
      slots[cursor] = "";
    } else if (cursor > 0) {
      cursor--;
      slots[cursor] = "";
    }
    changed();
  }

  function move(step) {
    if (!enabled) return;
    fresh = false;
    cursor = k.clamp(cursor + step, 0, length - 1);
  }

  function cycle(i, step) {
    if (!enabled) return;
    fresh = false;
    cursor = i;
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
  }

  function submit() {
    if (enabled) onSubmit?.(value());
  }

  input.keys = {
    onChar: typeChar,
    onBackspace: backspace,
    onLeft: () => move(-1),
    onRight: () => move(1),
    onUp: () => cycle(cursor, 1),
    onDown: () => cycle(cursor, -1),
    onEnter: submit,
    onCancel: () => onCancel?.(),
  };
  input.focused = (selectAll) => {
    fresh = selectAll && slots.some(Boolean);
    if (fresh) cursor = 0;
    else if (!slots[cursor]) cursor = Math.max(0, slots.indexOf(""));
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
          k.drawText({
            text: label,
            pos: k.vec2(pos.x, pos.y - slotHeight / 2 - arrowHeight - 24),
            size: 16,
            anchor: "center",
            color: active ? YELLOW : GRAY,
          });
        }
        slots.forEach((ch, i) => {
          const selected = active && i === cursor;
          k.drawRect({
            pos: k.vec2(slotX(i), pos.y),
            width: slotWidth,
            height: slotHeight,
            radius: 10,
            anchor: "center",
            color: fresh && active ? k.rgb(52, 44, 80) : k.rgb(30, 26, 46),
            outline: {
              width: selected ? 4 : 2,
              color: selected ? YELLOW : k.rgb(90, 84, 120),
            },
          });
          k.drawText({
            text: ch || "_",
            pos: k.vec2(slotX(i), pos.y + 2),
            size: textSize,
            font: "pixel",
            anchor: "center",
            color: ch ? ORANGE : GRAY,
            opacity: ch ? (active ? 1 : 0.75) : 0.4,
          });
          if (selected && Math.sin(k.time() * 8) > 0) {
            k.drawRect({
              pos: k.vec2(slotX(i), pos.y + slotHeight / 2 - 10),
              width: slotWidth - 20,
              height: 4,
              anchor: "center",
              color: YELLOW,
            });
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
      fresh = false;
      cursor = i;
    });

    const arrow = {
      width: slotWidth - 8,
      height: arrowHeight,
      size: Math.min(16, arrowHeight - 10),
      color: k.rgb(60, 54, 80),
    };
    const press = (step) => () => {
      if (!enabled) return;
      activate();
      cycle(i, step);
    };
    addButton("▲", k.vec2(slotX(i), pos.y - arrowOffset), press(1), arrow);
    addButton("▼", k.vec2(slotX(i), pos.y + arrowOffset), press(-1), arrow);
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

// Texto que só aparece no computador (atalhos de teclado)
export function addKeyHint(text, y) {
  if (isMobile) return null;
  return addLabel(text, k.vec2(GAME_WIDTH / 2, y), { size: 15, color: GRAY });
}
