const { version } = require("../../package.json");

// Os nomes dos arquivos não levam a versão: assim o link "latest" do readme nunca muda
module.exports = {
  appId: "app.vercel.fnaf_pizza",
  extraMetadata: { version },
  files: ["main.cjs", "preload.cjs", "update.cjs", "icon.png", { from: "../../dist", to: "dist" }],
  directories: { output: "release" },
  // O jogo já traz os textos dele: tira as traduções do navegador que não usa
  electronLanguages: ["pt-BR", "en-US"],
  icon: "icon.png",
  win: { target: "nsis", artifactName: "FNAF-Pizza-Kitchen-Windows.${ext}" },
  linux: { target: "AppImage", category: "Game", artifactName: "FNAF-Pizza-Kitchen-Linux.${ext}" },
};
