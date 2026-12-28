// ==================== TESTE NO ANDROID VIRTUAL ====================
// Roda no GitHub (.github/workflows/android-test.yml): instala o APK num celular ou numa TV
// virtual, joga com toque, controle remoto e controles virtuais, e guarda fotos da tela.
// O APK tem que estar marcado como antigo, para o teste ver a atualização.
//   node test.mjs phone|tv jogo.apk [partes]
// Partes, separadas por vírgula (sem nada, faz todas): atualiza, partida, controle, online,
// internet e quebrada no celular; atualiza, remoto e controle na TV.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [device, apk, parts = ""] = process.argv.slice(2);
const wants = (...names) => !parts || names.some((name) => parts.split(",").includes(name));
const isTV = device === "tv";
const APP = "app.vercel.fnaf_pizza";
const SITE = "https://fnaf-pizza.vercel.app";
const SHOTS = `fotos-${device}`;
mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const adb = (...args) => execFileSync("adb", args, { maxBuffer: 1e8 });
const sh = (command) => adb("shell", command).toString().trim();
const attempt = (fn) => { try { return fn(); } catch (err) { return `erro: ${String(err.message).split("\n")[0]}`; } };

let failed = 0;
let shots = 0;
function check(name, ok, extra = "") {
  if (!ok) failed++;
  console.log(`${ok ? "ok    " : "FALHOU"} ${name}${extra === "" ? "" : `  -> ${JSON.stringify(extra)}`}`);
}
function photo(name) {
  const file = `${SHOTS}/${String(++shots).padStart(2, "0")}-${name}.png`;
  writeFileSync(file, adb("exec-out", "screencap", "-p"));
}

// ---------- Por dentro da página (protocolo de depuração do Chrome) ----------
const errors = [];
async function connect(port, wait = 20) {
  let page;
  for (let i = 0; i < wait && !page; i++) {
    page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((all) => all.find((p) => p.type === "page")).catch(() => null);
    if (!page) await sleep(1000);
  }
  if (!page) return null;
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = no; });
  const waiting = new Map();
  let last = 0;
  socket.onmessage = ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(data);
    if (id) waiting.get(id)?.(result ?? { error });
    if (method === "Runtime.exceptionThrown") errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((ok) => { waiting.set(++last, ok); socket.send(JSON.stringify({ id: last, method, params })); });
  await send("Runtime.enable");
  const run = async (code) => (await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true, userGesture: true })).result?.value;
  return { send, run, close: () => socket.close() };
}

let game = null;
const until = async (test, seconds) => { for (let i = 0; i < seconds * 2; i++) { if (await test()) return true; await sleep(500); } return false; };
const ready = () => game?.run("Boolean(window.gameReady)");
const isOld = async () => (await game.run("document.title")).startsWith("ANTIGA");
const downloaded = () => sh("logcat -d -s GameUpdate").includes("Versão nova pronta");
// seconds: quanto esperar o jogo abrir
async function openApp(seconds = 40) {
  const category = isTV ? "LEANBACK_LAUNCHER" : "LAUNCHER";
  sh(`am start -W -a android.intent.action.MAIN -c android.intent.category.${category} -n ${APP}/.MainActivity`);
  game?.close();
  game = null;
  for (let i = 0; i < 20 && !game; i++) {
    await sleep(1000);
    const pid = attempt(() => sh(`pidof ${APP}`));
    if (!/^\d+$/.test(pid)) continue;
    adb("forward", "tcp:9444", `localabstract:webview_devtools_remote_${pid}`);
    game = await connect(9444, 3);
  }
  if (game) await until(ready, seconds);
  await sleep(1500);
}
const inFront = () => /ResumedActivity.*fnaf_pizza/.test(sh("dumpsys activity activities | grep -E 'ResumedActivity'"));

// Toque numa posição do jogo (que tem 1000x500, centralizado na tela)
let view = null;
const at = (x, y) => { const scale = Math.min(view.w / 1000, view.h / 500); return [((view.w - 1000 * scale) / 2 + x * scale) * view.dpr, ((view.h - 500 * scale) / 2 + y * scale) * view.dpr].map(Math.round); };
const tap = async (x, y, wait = 1200) => { sh(`input tap ${at(x, y).join(" ")}`); await sleep(wait); };
const key = async (name, wait = 1200) => { sh(`input keyevent ${name}`); await sleep(wait); };

// ---------- Controle virtual: para o Android, é um Xbox no USB ----------
const KEYS = { south: 304, east: 305, west: 307, north: 308, l1: 310, r1: 311, select: 314, start: 315 };
const HAT = { up: [17, -1], down: [17, 1], left: [16, -1], right: [16, 1] };
function plugPad(id) {
  const process_ = spawn("adb", ["shell", "uinput", "-"], { stdio: ["pipe", "inherit", "inherit"] });
  const say = (message) => process_.stdin.write(`${JSON.stringify({ id, ...message })}\n`);
  const axis = (code, max) => ({ code, info: { value: 0, minimum: max === 1023 ? 0 : -max, maximum: max, fuzz: 0, flat: 0, resolution: 0 } });
  say({
    command: "register", name: "Xbox Wireless Controller", vid: 0x045e, pid: 0x02ea, bus: "usb",
    configuration: [{ type: 100, data: [1, 3] }, { type: 101, data: [...Object.values(KEYS), 316, 317, 318] }, { type: 103, data: [0, 1, 2, 3, 4, 5, 16, 17] }],
    abs_info: [axis(0, 32767), axis(1, 32767), axis(2, 1023), axis(3, 32767), axis(4, 32767), axis(5, 1023), axis(16, 1), axis(17, 1)],
  });
  const event = (type, code, value) => say({ command: "inject", events: [type, code, value, 0, 0, 0] });
  return {
    async press(...names) {
      for (const name of names) {
        const [type, code, value] = HAT[name] ? [3, ...HAT[name]] : [1, KEYS[name], 1];
        event(type, code, value); await sleep(180); event(type, code, 0); await sleep(450);
      }
      await sleep(700);
    },
    async stick(x, y, ms) { event(3, 0, Math.round(x * 32767)); event(3, 1, Math.round(y * 32767)); await sleep(ms); event(3, 0, 0); event(3, 1, 0); await sleep(300); },
    unplug: () => process_.stdin.end(),
  };
}
const padCount = () => game.run(`[...navigator.getGamepads()].filter(Boolean).map((p) => p.id + " | " + p.mapping)`);
const touchShown = () => game.run(`document.getElementById("mobileControls").classList.contains("active")`);

async function start() {
  // Recém-ligado, o Android ainda está se atualizando, e os avisos dele (tela cheia, outro
  // app que travou) tapam o jogo
  sh("settings put global hide_error_dialogs 1");
  sh("settings put secure immersive_mode_confirmations confirmed");
  await sleep(isTV ? 90000 : 20000);
  adb("install", "-r", apk);
  const listed = sh(`cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.${isTV ? "LEANBACK_LAUNCHER" : "LAUNCHER"}`);
  check(isTV ? "aparece na lista de apps da TV" : "aparece na lista de apps do celular", listed.includes(APP));
  await openApp();
  photo("abriu");
  check("abre e fica aberto", inFront());
  check("dá para olhar por dentro da página", game !== null, game ? "" : attempt(() => sh("grep -a devtools /proc/net/unix")));
  if (!game) return false;
  view = await game.run(`({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio, url: location.href, cls: document.documentElement.className, touch: navigator.maxTouchPoints, webview: navigator.userAgent.match(/Chrome\\/[\\d.]+/)[0] })`);
  check("o jogo carregou", (await ready()) === true, view);
  check(isTV ? "percebe que é TV" : "percebe que é celular", view.cls.split(" ").includes(isTV ? "tv" : "mobile"), view.cls);
  check("tela deitada", view.w > view.h);

  if (wants("atualiza")) await update();
  // Com nome salvo e sem tutorial, o resto do teste vai direto ao ponto
  await game.run(`localStorage.setItem("playerName", '"APP"'); localStorage.setItem("fnaf-pizza-options", '{"tutorialDone":true}'); location.reload()`);
  await sleep(6000);
  return true;
}

async function update() {
  check("abre primeiro o jogo que veio no app", await isOld());
  await game.run(`localStorage.setItem("teste", "moedas")`);
  check("baixa a versão nova do site", await until(downloaded, 60));
  await key("KEYCODE_BACK", 2500);
  check("voltar no menu sai do jogo", !inFront());
  photo("voltar-no-menu");
  await openApp();
  check("abre já na versão nova, com o progresso", (await ready()) && !(await isOld()) && (await game.run(`localStorage.getItem("teste")`)) === "moedas", await game.run("document.title"));
}

async function phone() {
  if (wants("partida", "controle")) await match();
  if (wants("online")) { await openApp(); await game.run("location.reload()"); await sleep(6000); await online(); }
  if (wants("internet")) {
    sh("svc wifi disable; svc data disable"); sh(`am force-stop ${APP}`); await sleep(1500);
    await openApp(); check("abre sem internet", inFront() && (await game?.run(`!document.querySelector(".loading")`))); photo("sem-internet");
    sh("svc wifi enable; svc data enable"); await sleep(8000);
  }
}

async function match() {
  await tap(680, 236); photo("nome");
  await tap(615, 390); photo("niveis");
  await tap(136, 175, 3500); photo("partida");
  check("partida: joystick na tela", await touchShown());
  const size = [view.w * view.dpr, view.h * view.dpr];
  sh(`input swipe ${Math.round(size[0] * 0.1)} ${Math.round(size[1] * 0.8)} ${Math.round(size[0] * 0.2)} ${Math.round(size[1] * 0.8)} 1500`); photo("andou-no-toque");

  await key("KEYCODE_BACK"); check("voltar na partida não sai do jogo", inFront()); photo("voltar-pausou");
  await key("KEYCODE_BACK"); photo("voltar-continuou");
  if (!wants("controle")) return;

  const pad = plugPad(1); await sleep(2500);
  await pad.stick(-1, 0, 900); check("o jogo enxerga o controle", (await padCount())?.length === 1, await padCount());
  check("com o controle, o joystick some", !(await touchShown())); photo("andou-no-controle");
  await pad.press("start"); photo("start-pausou"); await pad.press("east"); photo("b-continuou"); check("o B do controle não fecha o app", inFront());
  pad.unplug(); await sleep(2500); photo("controle-desligou");
}

// O app cria a sala, e um Chrome comum entra pelo link de convite do site
async function online() {
  const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--remote-debugging-port=9333", "--user-data-dir=/tmp/site", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--window-size=1100,640", SITE], { stdio: "ignore" });
  const site = await connect(9333);
  await site.send("Page.enable"); await sleep(3000);
  await site.run(`localStorage.setItem("playerName", '"SITE"'); localStorage.setItem("fnaf-pizza-options", '{"tutorialDone":true}')`);
  await tap(572, 362); await tap(615, 390, 5000);
  await game.run(`Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: (text) => ((window.copied = text), Promise.resolve()) } }), 1`);
  await tap(500, 166); photo("sala-criada");
  const link = await game.run("window.copied"); check("cria sala, e o convite aponta para o site", String(link).startsWith(`${SITE}/?sala=`), link);
  if (link) {
    // A rede das máquinas do GitHub às vezes falha: tenta de novo, e conta quantas vezes
    let tries = 0;
    do {
      await site.send("Page.navigate", { url: "about:blank" }); await site.send("Page.navigate", { url: link }); await sleep(5000);
      for (const type of ["keyDown", "keyUp"]) { await site.send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(120); }
      await sleep(12000); photo("sala-com-o-site");
      await tap(690, 466, 5000); photo("partida-online");
    } while (++tries < 3 && !(await touchShown()));
    check("alguém do site entra, e a partida começa", await touchShown(), `${tries}ª tentativa`);
    const { data } = await site.send("Page.captureScreenshot"); writeFileSync(`${SHOTS}/${String(++shots).padStart(2, "0")}-partida-online-no-site.png`, Buffer.from(data, "base64"));
  }
  site.close(); chrome.kill();
}

// Uma versão que não abre: depois de 3 tentativas, o app volta para a que veio nele
async function brokenUpdate() {
  sh(`pm clear ${APP}`); sh("logcat -c");
  await openApp(); await until(downloaded, 60); sh(`am force-stop ${APP}`);
  adb("root"); await sleep(3000); adb("wait-for-device");
  sh(`for file in /data/data/${APP}/files/jogo/*/assets/*.js; do echo 'throw 1' > $file; done`);
  const opened = [];
  for (let i = 0; i < 4; i++) { await openApp(i < 3 ? 6 : 40); opened.push([(await isOld()) ? "antiga" : "nova", Boolean(await ready())].join(" ")); sh(`am force-stop ${APP}`); await sleep(1500); }
  check("versão que não abre é jogada fora", opened.join() === "nova false,nova false,nova false,antiga true", opened);
}

async function tv() {
  check("sem joystick na tela", !(await touchShown()));
  if (wants("remoto")) await remote();
  if (wants("controle")) await twoPads();
}

async function remote() {
  // Controle remoto: setas e OK
  await key("KEYCODE_DPAD_DOWN", 500); await key("KEYCODE_DPAD_RIGHT", 500); photo("controle-remoto-setas");
  await key("KEYCODE_DPAD_CENTER", 1800); photo("controle-remoto-ok"); await key("KEYCODE_BACK", 1800); check("voltar na tela do time não sai do jogo", inFront()); photo("voltar-ao-menu");
}

async function twoPads() {
  await game.run("location.reload()"); await sleep(6000);
  const pads = [plugPad(1), plugPad(2)]; await sleep(3000);
  await pads[0].press("down", "right", "south"); photo("mesma-tela");
  await pads[0].press("south", "start"); await pads[1].press("start", "down", "start"); photo("dois-prontos");
  check("o jogo enxerga os dois controles", (await padCount())?.length === 2, await padCount());
  await pads[0].press("south"); await sleep(3000); photo("partida-a-dois");
  await Promise.all([pads[0].stick(-1, -1, 900), pads[1].stick(1, 1, 900)]); photo("cada-um-andou");
  await key("KEYCODE_BACK"); check("voltar na partida não sai do jogo", inFront()); photo("voltar-pausou"); await key("KEYCODE_BACK"); photo("voltar-continuou");
  pads[1].unplug(); await sleep(2500); photo("controle-2-desligou"); pads[0].unplug();

  sh("input keyevent KEYCODE_HOME"); await sleep(4000); photo("inicio-da-tv");
}

try {
  if (await start()) await (isTV ? tv() : phone());
  check("sem erros na página", errors.length === 0, errors.slice(0, 5));
  if (game && !isTV && wants("quebrada")) await brokenUpdate();
} catch (err) {
  check("teste até o fim", false, String(err.stack ?? err).slice(0, 600));
  attempt(() => photo("erro"));
}
const crash = attempt(() => adb("logcat", "-b", "crash", "-d").toString()).split("\n").filter((line) => line.includes("fnaf") || line.includes("FATAL"));
check("o app não travou", crash.length === 0, crash.slice(0, 5));
writeFileSync(`${SHOTS}/log.txt`, attempt(() => adb("logcat", "-d").toString()).split("\n").filter((line) => /fnaf|Capacitor|chromium|AndroidRuntime|uinput/i.test(line)).slice(-400).join("\n"));
process.exit(failed ? 1 : 0);
