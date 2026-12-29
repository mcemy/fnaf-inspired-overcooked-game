import { k, C, WHITE, ORANGE, GREEN, YELLOW, GRAY, playerColor, drawText, frameAt } from "../engine.js";
import { ICON } from "../icons.js";
import { t } from "../i18n.js";
import { GAME_WIDTH, MAX_LOCAL, NAME_CHARS, NAME_LENGTH } from "../config.js";
import { isMobile, isTV } from "../device.js";
import { onPadLost, padIcons, pads } from "../gamepad.js";
import { onBack, takeOverPads } from "../nav.js";
import { playSfx, playMusic } from "../audio.js";
import { box, drawBox, drawFreddy } from "../draw.js";
import {
  addBackdrop,
  addButton,
  addLabel,
  addLightFlicker,
  createSlots,
  setTypingActive,
  showFeedback,
} from "../ui.js";
import { getPlayerName, newRunId } from "../ranking.js";
import { ALL_POWERUPS, currentSkin, isActive } from "../shop.js";
import { storyLevel } from "../story.js";
import { enterScene, makeGoOnce, playLevel } from "./common.js";

// ==================== PARTIDA LOCAL (várias pessoas na mesma tela) ====================
// Cada um entra apertando A no próprio controle; o teclado (ou o toque) vale como um
// dos jogadores. Os lugares ficam guardados enquanto o jogo está aberto, para o time
// voltar igual depois de uma partida ou da loja.
//
// Lugar: { input, editor, ready }. input é o que a src/gamepad.js entende.
const seats = Array(MAX_LOCAL).fill(null);
// História ou Normal (src/scenes/mode.js). Também fica guardado: a loja volta sem dizer
let story = false;
const NAMES_KEY = "localNames";

const CX = GAME_WIDTH / 2;
const CARD = { width: 214, height: 246, y: 236 };
const cardX = (i) => CX + (i - (MAX_LOCAL - 1) / 2) * 228;

const savedNames = () => k.getData(NAMES_KEY, null) ?? [getPlayerName()];
const taken = () => seats.filter(Boolean);
const seatOf = (input) => seats.find((seat) => seat?.input === input);

function join(input) {
  const free = seats.indexOf(null);
  if (free === -1) {
    playSfx("error");
    return;
  }
  const initial = savedNames()[free] ?? "";
  const editor = createSlots({ length: NAME_LENGTH, charset: NAME_CHARS, initial });
  // Com nome salvo, é só confirmar ou digitar por cima
  editor.fresh = initial !== "";
  if (editor.fresh) editor.cursor = 0;
  seats[free] = { input, editor, ready: false };
  playSfx("interaction");
}

function leave(seat) {
  seats[seats.indexOf(seat)] = null;
  playSfx("trash");
}

export function registerLocalScene() {
  k.scene("local", (args = {}) => {
    if ("story" in args) story = args.story;
    enterScene({ inGame: false });
    playMusic("menu");
    addBackdrop();
    addLightFlicker();
    // As letras do teclado são do nome: M não muta
    setTypingActive(true);

    // Quem desligou o controle perde o lugar; os outros confirmam de novo
    seats.forEach((seat, i) => {
      if (!seat) return;
      if (typeof seat.input === "number" && !pads.has(seat.input)) seats[i] = null;
      else seat.ready = false;
    });

    const goTo = makeGoOnce();
    const toMenu = () => goTo("menu");
    const toShop = () => goTo("shop", { tab: "powerups", back: "local" });
    const warn = (text) => {
      playSfx("error");
      showFeedback(t(text), k.vec2(CX, 396), { color: ORANGE, duration: 1.6, rise: false });
    };

    const setReady = (seat) => {
      if (!seat.editor.value()) {
        warn("Escolhe pelo menos 1 letra");
        return;
      }
      seat.ready = true;
      seat.editor.fresh = false;
      playSfx("ding");
    };

    const start = () => {
      if (taken().length < 2) {
        warn("Chama pelo menos mais 1 pessoa! {players}");
        return;
      }
      if (taken().some((seat) => !seat.ready)) {
        warn("Falta gente confirmar o nome!");
        return;
      }
      const names = savedNames();
      const roster = [];
      seats.forEach((seat, i) => {
        if (!seat) return;
        names[i] = seat.editor.value();
        roster.push({ id: `p${i + 1}`, name: names[i], color: i, skin: currentSkin(), input: seat.input });
      });
      k.setData(NAMES_KEY, Array.from(names, (name) => name ?? ""));
      playSfx("start");
      // No Normal, escolhe o nível entre os que já abriu jogando sozinho
      if (!story) {
        goTo("levels", { roster });
        return;
      }
      playLevel({ level: storyLevel("crew"), totalScore: 0, stars: [], runId: newRunId(), local: true, roster, story }, null, goTo);
    };

    // ---------- O que cada um aperta ----------
    // Vale igual para controle e teclado. confirm: Start ou ENTER, que não passam de
    // letra em letra.
    function press(input, action) {
      const seat = seatOf(input);
      if (!seat) {
        if (action === "advance" || action === "confirm") join(input);
        else if (action === "back") toMenu();
        return;
      }
      if (seat.ready) {
        if (action === "advance" || action === "confirm") start();
        else if (action === "back") seat.ready = false;
        return;
      }
      const { editor } = seat;
      if (action === "up") editor.cycle(1);
      else if (action === "down") editor.cycle(-1);
      else if (action === "left") editor.move(-1);
      else if (action === "right") editor.move(1);
      else if (action === "erase") editor.backspace();
      else if (action === "back") leave(seat);
      else if (action === "confirm" || editor.advance()) setReady(seat);
    }

    const PAD_ACTIONS = { south: "advance", start: "confirm", west: "erase", east: "back" };
    takeOverPads((pad) => {
      if (pad.pressed.has("north")) {
        toShop();
        return;
      }
      if (pad.step) press(pad.index, pad.step);
      Object.entries(PAD_ACTIONS).forEach(([button, action]) => {
        if (pad.pressed.has(button)) press(pad.index, action);
      });
    });
    onPadLost((index) => {
      const seat = seatOf(index);
      if (seat) leave(seat);
    });

    const typing = () => {
      const seat = seatOf("device");
      return seat && !seat.ready ? seat : null;
    };
    k.onCharInput((ch) => typing()?.editor.type(ch));
    ["up", "down", "left", "right"].forEach((key) =>
      k.onKeyPressRepeat(key, () => typing() && press("device", key)),
    );
    k.onKeyPressRepeat("backspace", () => typing() && press("device", "erase"));
    k.onKeyPress("space", () => press("device", "advance"));
    k.onKeyPress("enter", () => press("device", "confirm"));
    onBack((source) => (source === "keyboard" ? press("device", "back") : toMenu()));

    // ---------- Tela ----------
    addLabel(t("NA MESMA TELA"), k.vec2(CX, 40), { scale: 2, color: ORANGE, outline: true });
    addLabel(
      t(
        isMobile
          ? "De 2 a 4 pessoas, cada uma com um controle. O toque vale como um deles."
          : "De 2 a 4 pessoas, cada uma com um controle. O teclado vale como um deles.",
      ),
      k.vec2(CX, 76),
      { color: GRAY, outline: true },
    );

    seats.forEach((_, i) => addSeat(i));

    k.add([
      k.z(11),
      {
        draw() {
          const ready = taken().length > 1 && taken().every((seat) => seat.ready);
          const active = ALL_POWERUPS.filter(({ id }) => isActive(id)).map(({ icon }) => icon);
          // Na TV, sem nenhum controle: quase sempre foi pareado com o videogame, e não com a TV
          if (isTV && pads.size === 0) {
            drawText({
              text: t("Sem controle? Pareie ele com a TV pelo Bluetooth, e não com o videogame."),
              pos: k.vec2(CX, 422),
              color: YELLOW,
              outline: true,
            });
            return;
          }
          drawText({
            text: ready
              ? t("Tudo pronto! {south} ou ENTER para começar", padIcons())
              : active.length
                ? t("Power-ups para o time todo: {icons}", { icons: active.join(" ") })
                : t("Os power-ups da sua loja valem para o time todo. Gastam uma vez só."),
            pos: k.vec2(CX, 422),
            color: ready && frameAt(3, 2) ? YELLOW : ready ? WHITE : GRAY,
            outline: true,
          });
        },
      },
    ]);

    const button = { width: 200, height: 44, focusable: false };
    addButton(t("VOLTAR"), k.vec2(CX - 220, 466), toMenu, { ...button, tone: "dim" });
    const shop = addButton("", k.vec2(CX, 466), toShop, { ...button, tone: "blue" });
    shop.onUpdate(() => (shop.label.text = pads.size ? `${t("{cart} LOJA")} ${padIcons().north}` : t("{cart} LOJA")));
    const startButton = addButton(t("INICIAR"), k.vec2(CX + 220, 466), start, button);
    startButton.onUpdate(() => {
      startButton.tone = taken().length > 1 && taken().every((seat) => seat.ready) ? "green" : "dim";
    });

    // Um lugar: vazio convida a entrar; ocupado mostra o Freddy e o nome
    function addSeat(i) {
      const x = cardX(i);
      const left = x - CARD.width / 2;
      const click = () => {
        const seat = seats[i];
        if (!seat) {
          if (!seatOf("device")) join("device");
        } else if (seat.input === "device") {
          if (seat.ready) seat.ready = false;
          else setReady(seat);
        }
      };
      // Um lugar vazio só se clica se o teclado ainda não entrou; o ocupado, só pelo dono
      const confirm = addButton("", k.vec2(x, CARD.y + 94), click, { width: 170, height: 36, focusable: false });
      confirm.onUpdate(() => {
        const seat = seats[i];
        const mine = seat?.input === "device";
        const inviting = !seat && !seatOf("device") && seats.indexOf(null) === i;
        confirm.hidden = !mine && !inviting;
        confirm.tone = mine && seat.ready ? "dim" : "green";
        confirm.label.text = t(inviting ? "ENTRAR" : seat?.ready ? "MUDAR" : "PRONTO");
      });

      k.add([
        k.z(11),
        {
          draw() {
            const seat = seats[i];
            const accent = playerColor(i);
            drawBox(x, CARD.y, CARD.width, CARD.height, {
              fill: seat ? C.dusk : C.night,
              border: seat ? accent : C.haze,
              shadow: 6,
            });
            if (!seat) drawInvite(x, i);
            else drawSeat(seat, x, left, i);
          },
        },
      ]);
    }
  });
}

function drawInvite(x, i) {
  drawText({ text: `P${i + 1}`, pos: k.vec2(x, CARD.y - 86), scale: 3, color: C.plum });
  if (frameAt(2, 4) === 0) return;
  const next = seats.indexOf(null) === i;
  const lines = [t("Aperte {south}", padIcons())];
  if (!seatOf("device") && !isMobile) lines.push(t("ou ESPAÇO"));
  lines.push(t("para entrar"));
  drawText({
    text: lines.join("\n"),
    pos: k.vec2(x, CARD.y + 4),
    align: "center",
    color: next ? YELLOW : C.haze,
  });
}

function drawSeat({ input, editor, ready }, x, left, i) {
  const device = input === "device";
  drawText({ text: `P${i + 1}`, pos: k.vec2(left + 14, CARD.y - 104), anchor: "left", color: playerColor(i) });
  drawText({
    text: device ? t(isMobile ? "TOQUE" : "TECLADO") : `${ICON.joystick} ${input + 1}`,
    pos: k.vec2(left + CARD.width - 14, CARD.y - 104),
    anchor: "right",
    color: GRAY,
  });
  drawFreddy({ skin: currentSkin(), hat: i, moving: ready, x, y: CARD.y - 44, offset: i });

  // O nome, uma casinha por letra
  editor.slots.forEach((ch, slot) => {
    const slotX = x + (slot - (NAME_LENGTH - 1) / 2) * 46;
    const y = CARD.y + 32;
    const selected = !ready && slot === editor.cursor;
    drawBox(slotX, y, 40, 46, {
      fill: editor.fresh && !ready ? C.plum : C.ink,
      border: selected ? YELLOW : ready ? C.dusk : C.haze,
    });
    drawText({ text: ch || (ready ? "" : "_"), pos: k.vec2(slotX, y - 2), scale: 2, color: ch ? ORANGE : C.plum });
    if (selected && frameAt(3, 2)) box(slotX - 12, y + 14, 24, 4, YELLOW);
  });

  if (device) return;
  const { dpad, south } = padIcons(input);
  drawText({
    text: ready ? t("{check} PRONTO!") : `${dpad} ${t("letra")}   ${south} ${t("avançar")}`,
    pos: k.vec2(x, CARD.y + 94),
    color: ready ? GREEN : GRAY,
  });
}
