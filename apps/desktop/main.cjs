// ==================== APP DE COMPUTADOR ====================
// Uma janela com o mesmo jogo do site, que já vem dentro do app (pasta dist).
const { app, BrowserWindow, Menu, ipcMain, net, protocol, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chooseGame, keepUpdated } = require("./update.cjs");

// No app pronto a pasta dist fica junto; rodando do código, é a do projeto
const BUNDLED = path.join(__dirname, app.isPackaged ? "dist" : "../../dist");
// Endereço fixo: é nele que ficam guardados o progresso e as moedas, e é ele que o
// servidor do ranking reconhece (api/_lib/server.js)
const HOME = "app://fnaf-pizza/";

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

// folder: o jogo que veio no app, ou um mais novo que ele baixou
function serveGame(folder) {
  protocol.handle("app", (request) => {
    const { host, pathname } = new URL(request.url);
    const file = path.join(folder, pathname === "/" ? "index.html" : decodeURIComponent(pathname));
    const inside = !path.relative(folder, file).startsWith("..");
    if (host !== "fnaf-pizza" || !inside || !fs.existsSync(file)) return new Response(null, { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
}

// ---------- Abre do jeito que fechou: em janela ou em tela cheia ----------
const stateFile = () => path.join(app.getPath("userData"), "janela.json");

function wasFullscreen() {
  try {
    return JSON.parse(fs.readFileSync(stateFile(), "utf8")).fullscreen === true;
  } catch {
    return false;
  }
}

function openWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 640,
    minHeight: 360,
    fullscreen: wasFullscreen(),
    backgroundColor: "#0d0b14",
    icon: path.join(__dirname, "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      // Com o controle na mão não há clique nem tecla para o som começar
      autoplayPolicy: "no-user-gesture-required",
    },
  });

  const setFullscreen = (on) => {
    win.setFullScreen(on);
    fs.writeFileSync(stateFile(), JSON.stringify({ fullscreen: on }));
  };
  ipcMain.handle("fullscreen", (event, on) => setFullscreen(on === true));
  ipcMain.on("quit", () => app.quit());

  win.webContents.on("before-input-event", (event, { type, key, alt }) => {
    if (type === "keyDown" && (key === "F11" || (key === "Enter" && alt))) {
      event.preventDefault();
      setFullscreen(!win.isFullScreen());
    }
  });

  // A janela é só do jogo: link abre no navegador
  win.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith(HOME)) event.preventDefault();
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });

  win.loadURL(HOME);
  return win;
}

// Abrir de novo só traz a janela para a frente: duas cópias brigariam pelo progresso
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let win = null;
  app.on("second-instance", () => {
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(() => {
    // Sem o menu padrão, que tem atalhos de recarregar e de zoom
    Menu.setApplicationMenu(null);
    serveGame(chooseGame(BUNDLED));
    win = openWindow();
    keepUpdated(() => win.webContents.executeJavaScript("Boolean(window.gameReady)"));
  });
}
