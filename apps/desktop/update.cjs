// ==================== ATUALIZAÇÃO SOZINHA ====================
// O jogo vem dentro do app, mas o site pode ter um mais novo. Com o jogo aberto, baixa os
// arquivos do site (dist/update.json, feito pelo vite.config.js) e usa na próxima vez que
// abrir. Sem internet, ou se algo der errado, continua com o que já tem.
//
// O app Android faz igual, em GameUpdate.java.
const { app, net } = require("electron");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const SITE = "https://fnaf-pizza.vercel.app/";
// O que este app sabe fazer (vite.config.js)
const SHELL = 1;
// Versão que não chega a abrir nestas tentativas é jogada fora
const MAX_TRIES = 3;

const home = () => path.join(app.getPath("userData"), "jogo");
const stateFile = () => path.join(home(), "estado.json");
const folder = (id) => path.join(home(), id);
const isId = (id) => /^[0-9a-f]{16}$/.test(id);

// app: versão do app instalado · current: versão baixada em uso · works: ela já abriu bem
// next: baixada, esperando o app abrir de novo · bad: não abriu, não baixar outra vez
let state = {};
let running = null;

const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return {};
  }
};
function save(changes) {
  state = { ...state, ...changes };
  fs.mkdirSync(home(), { recursive: true });
  fs.writeFileSync(stateFile(), JSON.stringify(state));
}

// Devolve a pasta do jogo a abrir. bundled: a que veio dentro do app.
function chooseGame(bundled) {
  try {
    state = readJson(stateFile());
    // Instalou um app novo: o jogo que veio nele é o que vale
    if (state.app !== app.getVersion()) {
      fs.rmSync(home(), { recursive: true, force: true });
      state = {};
      save({ app: app.getVersion() });
    }
    if (state.next) save({ current: state.next, next: null, works: false, tries: 0 });
    if (state.current && !state.works) {
      if (state.tries >= MAX_TRIES) save({ bad: state.current, current: null });
      else save({ tries: state.tries + 1 });
    }
    // Sobras de versões antigas
    for (const name of fs.readdirSync(home())) {
      if (name !== "estado.json" && name !== state.current) fs.rmSync(path.join(home(), name), { recursive: true, force: true });
    }
  } catch (err) {
    console.error("[update]", err);
    state = {};
  }
  const updated = state.current && fs.existsSync(path.join(folder(state.current), "index.html"));
  running = updated ? state.current : readJson(path.join(bundled, "update.json")).id;
  return updated ? folder(state.current) : bundled;
}

async function get(file) {
  const res = await net.fetch(SITE + file, { cache: "no-store", signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function download() {
  const { shell, id, files } = JSON.parse(await get("update.json"));
  if (shell !== SHELL || !isId(id) || [running, state.next, state.bad].includes(id)) return;

  // Só vira a próxima versão depois de chegar inteira
  const partial = path.join(home(), "baixando");
  fs.rmSync(partial, { recursive: true, force: true });
  for (const { path: name, sha256 } of files) {
    const target = path.join(partial, name);
    if (path.relative(partial, target).startsWith("..")) throw new Error(`Caminho inválido: ${name}`);
    const data = await get(name);
    if (createHash("sha256").update(data).digest("hex") !== sha256) throw new Error(`${name} veio diferente`);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, data);
  }
  fs.rmSync(folder(id), { recursive: true, force: true });
  fs.renameSync(partial, folder(id));
  save({ next: id });
}

// isReady: pergunta para a página se o jogo abriu bem (src/scenes/common.js)
function keepUpdated(isReady) {
  const timer = setInterval(async () => {
    if (!(await isReady().catch(() => false))) return;
    clearInterval(timer);
    if (state.current) save({ works: true });
    download().catch((err) => console.error("[update]", err.message));
  }, 2000);
}

module.exports = { chooseGame, keepUpdated };
