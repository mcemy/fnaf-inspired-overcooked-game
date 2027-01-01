import { k, BLACK, GRAY, YELLOW, WHITE, drawText, drawSpriteAt, textHeight } from "../engine.js";
import { t } from "../i18n.js";
import { playSfx, playMusic, setMusicPitch, setMusicSpeed } from "../audio.js";
import { onBack, takeOverPads } from "../nav.js";
import { CUTSCENES, markSeen } from "../story.js";
import { bindSession, enterScene, startLevelForAll } from "./common.js";

// ==================== CUTSCENE ====================
// Toca as cenas da lista, uma depois da outra, e segue para next ({ scene, data }).
// Qualquer botão pula a cena atual: teclado, clique, toque, controle e controle remoto.
//
// Online, todo mundo vê junto. Quem manda é o host: ele decide quando cada cena acaba
// e avisa a sala com { t: "scene", index }. Pular é por voto: quem não é host manda
// { t: "skip", index }, o host conta e mostra { t: "skips", index, votes }. A cena
// acaba quando mais da metade votar (com 2 pessoas, as duas). Quem sai da sala não conta.
const SETTLE = 0.4;

// Tempo para ler uma fala: um instante para ver o desenho, mais o texto sem pressa
const LOOK_TIME = 2;
const LETTERS_PER_SECOND = 12;
const readingTime = ({ text, small }) =>
  text || small ? LOOK_TIME + (t(text ?? "").length + t(small ?? "").length) / LETTERS_PER_SECOND : 0;

// O time de cada quadro é o mínimo: se não dá para ler a fala, ela fica mais. Quadros
// seguidos com a mesma fala contam juntos, e quem espera é o último.
function paced(frames) {
  const list = frames.map((f) => ({ ...f }));
  let shown = 0;
  list.forEach((f, i) => {
    shown += f.time;
    const next = list[i + 1];
    if (next && next.text === f.text && next.small === f.small) return;
    f.time += Math.max(0, readingTime(f) - shown);
    shown = 0;
  });
  return list;
}

export function registerCutsceneScene() {
  k.scene("cutscene", ({ ids = [], next = { scene: "menu" }, session = null } = {}) => {
    enterScene({ inGame: false });
    playMusic(null);

    const role = session ? session.role : "solo";
    const list = ids.filter((id) => CUTSCENES[id]);
    // Com mais gente, algumas cenas mostram um funcionário para cada pessoa
    const roster = session ? session.players : next.data?.roster;
    const crew = roster?.length > 1 ? roster.map((p) => [p.skin ?? "classic", Math.max(0, p.color ?? 0)]) : null;
    let index = -1;
    let clock = 0;
    let frame = -1;
    let all = [];
    let sprites = [];
    let voted = false;
    let votes = 0;
    let done = false;
    // Host: quem já votou para pular a cena atual
    const voters = new Set();

    const frames = () => all;
    const length = () => all.reduce((sum, f) => sum + f.time, 0);

    function finish() {
      if (done) return;
      done = true;
      if (role === "client") return; // o host leva a sala junto
      if (role === "host") {
        if (next.scene === "game") startLevelForAll(session, next.data);
        else {
          session.broadcast({ t: "go", scene: next.scene, data: next.data });
          k.go(next.scene, { ...next.data, session });
        }
        return;
      }
      k.go(next.scene, next.data);
    }

    function show(at) {
      if (at <= index) return;
      index = at;
      clock = 0;
      frame = -1;
      voted = false;
      votes = 0;
      voters.clear();
      if (index >= list.length) {
        finish();
        return;
      }
      markSeen(list[index]);
      const def = CUTSCENES[list[index]];
      all = paced(typeof def.frames === "function" ? def.frames({ crew }) : def.frames);
      // Os desenhos ficam prontos de uma vez, para a cena não engasgar no meio
      sprites = all.map((f) => f.art?.() ?? null);
      if (role === "host") session.broadcast({ t: "scene", index });
    }

    // ---------- Pular ----------
    const players = () => session?.players.length ?? 1;
    const needed = () => Math.floor(players() / 2) + 1;

    function count() {
      const here = new Set(session.players.map((p) => p.id));
      [...voters].forEach((id) => here.has(id) || voters.delete(id));
      votes = voters.size;
      session.broadcast({ t: "skips", index, votes });
      if (votes >= needed()) show(index + 1);
    }

    // Uma tecla pode chegar por dois caminhos (ESC também é "voltar"): vale uma vez só
    let pressedAt = -1;
    function skip() {
      if (done || k.time() - startedAt < SETTLE || k.time() - pressedAt < 0.3) return;
      pressedAt = k.time();
      if (!session) {
        playSfx("blip");
        show(index + 1);
        return;
      }
      if (voted) return;
      voted = true;
      playSfx("blip");
      if (role === "host") {
        voters.add(session.selfId);
        count();
      } else {
        session.send({ t: "skip", index });
      }
    }

    bindSession(session, {
      message(msg, from) {
        if (role === "host" && msg.t === "skip" && msg.index === index) {
          voters.add(from);
          count();
        } else if (role === "client" && msg.t === "scene") {
          show(msg.index);
        } else if (role === "client" && msg.t === "skips" && msg.index === index) {
          votes = msg.votes;
        }
      },
      players() {
        if (role === "host" && index < list.length) count();
      },
    });

    const startedAt = k.time();
    k.onKeyPress(skip);
    k.onMousePress(skip);
    k.onTouchStart(skip);
    takeOverPads((pad) => pad.pressed.size && skip());
    onBack(skip);

    k.onUpdate(() => {
      if (done || index >= list.length) return;
      clock += k.dt();
      // Quadro de agora
      let at = 0;
      let i = 0;
      while (i < all.length - 1 && clock >= at + all[i].time) at += all[i++].time;
      if (i !== frame) {
        // A música que estava desafinando para de vez
        if (all[frame]?.windDown) playMusic(null);
        frame = i;
        if ("music" in all[i]) playMusic(all[i].music);
        if (all[i].sfx) playSfx(all[i].sfx);
      }
      // windDown: a música desafina e desacelera até o fim do quadro
      if (all[i].windDown) {
        const done = Math.min(1, (clock - at) / all[i].time);
        setMusicPitch(1 - 0.45 * done);
        setMusicSpeed(1 - 0.6 * done);
      }
      // Acabou sozinha. Online, quem não é host fica no último quadro até o host avisar.
      if (clock >= length() && role !== "client") show(index + 1);
    });

    k.add([
      k.z(50),
      {
        draw() {
          k.drawRect({ pos: k.vec2(0, 0), width: 1000, height: 500, color: BLACK });
          const now = frames()[frame];
          if (!now) return;
          if (sprites[frame]) drawSpriteAt(sprites[frame], 0, 0);
          // Tarjas de cinema, com a fala embaixo (full: o desenho ocupa a tela toda)
          if (!now.full) {
            k.drawRect({ pos: k.vec2(0, 0), width: 1000, height: 20, color: BLACK });
            k.drawRect({ pos: k.vec2(0, 424), width: 1000, height: 76, color: BLACK });
          }
          // A fala fica no meio da tarja; com o texto menor, ela sobe para caber os dois
          const said = { text: t(now.text ?? ""), width: 800, align: "center", color: WHITE };
          const height = now.text ? textHeight(said) : 0;
          if (now.text) drawText({ ...said, pos: k.vec2(500, now.small ? 474 - height / 2 : 462) });
          if (now.small) drawText({ text: t(now.small), pos: k.vec2(500, now.text ? 486 : 462), color: GRAY });
          const label = session
            ? t("PULAR {n}/{max} »", { n: votes, max: players() })
            : t("PULAR »");
          drawText({ text: label, pos: k.vec2(986, 484), anchor: "right", color: voted ? YELLOW : GRAY });
        },
      },
    ]);

    show(0);
  });
}
