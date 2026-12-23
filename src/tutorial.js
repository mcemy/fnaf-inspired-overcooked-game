import { RECIPES } from "./config.js";
import { t } from "./i18n.js";

// ==================== TUTORIAL (nível 1) ====================
// Olha o que o jogador tem na mão e diz a próxima estação:
// massa → molho → recheio → forno → entrega.
const NAMES = {
  dough: "a MASSA",
  sauce: "o MOLHO",
  cheese: "o QUEIJO",
  pepperoni: "o BACON",
  mushroom: "o COGUMELO",
  corn: "o MILHO",
  pepper: "a PIMENTA",
};

// O que falta para a receita, ou null se a pizza já tem algo que não vai nela
function missingFrom(recipe, held) {
  const missing = [...recipe.ingredients];
  for (const ing of held) {
    const i = missing.indexOf(ing);
    if (i === -1) return null;
    missing.splice(i, 1);
  }
  return missing;
}

// ovens: [{ station, status }] com status empty, cooking, done ou burnt.
// Devolve { text, station } (station é o objeto da cozinha para onde apontar)
export function tutorialStep({ held, orders, stations, ovens }) {
  const find = (type) => stations.find((s) => s.stationType === type);
  const oven = (status) => ovens.find((o) => o.status === status)?.station;
  const recipes = orders.map((o) => RECIPES[o.recipeIndex]);

  if (!held) {
    if (oven("done")) return { text: t("PRONTA! Tire do forno antes que queime"), station: oven("done") };
    if (oven("cooking")) return { text: t("Assando... espere o aviso em cima do forno"), station: oven("cooking") };
    if (oven("burnt")) return { text: t("Queimou! Tire do forno"), station: oven("burnt") };
    return { text: t("Pegue {item}", { item: t(NAMES.dough) }), station: find("dough") };
  }
  if (held.burnt) return { text: t("Pizza queimada vai pro LIXO"), station: find("trash") };

  const options = recipes
    .map((recipe) => ({ recipe, missing: missingFrom(recipe, held.ingredients) }))
    .filter((o) => o.missing);

  if (held.cooked) {
    const matches = options.some((o) => o.missing.length === 0);
    return matches
      ? { text: t("Agora leve na ENTREGA!"), station: find("delivery") }
      : { text: t("Ninguém pediu essa: jogue no LIXO"), station: find("trash") };
  }
  if (options.length === 0) {
    if (recipes.length === 0) return null;
    return { text: t("Essa não bate com o pedido: jogue no LIXO"), station: find("trash") };
  }

  const { recipe, missing } = options[0];
  if (missing.length > 0) {
    const vars = { pizza: t(recipe.name), item: t(NAMES[missing[0]]) };
    return { text: t("Pedido: {pizza}. Coloque {item}", vars), station: find(missing[0]) };
  }
  const free = oven("empty");
  return free
    ? { text: t("Tudo pronto: leve pro FORNO"), station: free }
    : { text: t("Espere um forno ficar livre"), station: ovens[0]?.station };
}
