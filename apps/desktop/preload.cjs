const { contextBridge, ipcRenderer } = require("electron");

// O que o jogo pode pedir ao app (src/platform.js)
contextBridge.exposeInMainWorld("desktop", {
  setFullscreen: (on) => ipcRenderer.invoke("fullscreen", on),
  quit: () => ipcRenderer.send("quit"),
});
