import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

// ==================== ATUALIZAÇÃO DOS APPS ====================
// Escreve dist/update.json: a lista dos arquivos do jogo. Os apps comparam a lista do site
// com a deles e baixam o que mudou (apps/desktop/update.cjs e GameUpdate.java).
//
// shell sobe quando o jogo passar a precisar de algo novo do próprio app. Aí os apps
// antigos ficam com a versão que já têm, até a pessoa instalar o novo.
const SHELL = 1;
// Só o site usa
const SITE_ONLY = ["sw.js", "update.json"];

const sha256 = (data) => createHash("sha256").update(data).digest("hex");

function updateList() {
  let dist;
  return {
    name: "update-list",
    apply: "build",
    configResolved: (config) => (dist = path.resolve(config.root, config.build.outDir)),
    closeBundle() {
      const files = readdirSync(dist, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath, entry.name))
        .map((file) => ({ path: path.relative(dist, file).replaceAll("\\", "/"), sha256: sha256(readFileSync(file)) }))
        .filter((file) => !SITE_ONLY.includes(file.path))
        .sort((a, b) => (a.path < b.path ? -1 : 1));
      const id = sha256(JSON.stringify(files)).slice(0, 16);
      writeFileSync(path.join(dist, "update.json"), JSON.stringify({ shell: SHELL, id, files }, null, 2));
    },
  };
}

export default { plugins: [updateList()] };
