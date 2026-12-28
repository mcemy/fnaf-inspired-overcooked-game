// ==================== JOGAR SEM INTERNET ====================
// Guarda o jogo no aparelho, para abrir sem internet (no iPhone, pela tela de início).
// Com internet, a página vem sempre do site: uma versão nova aparece na hora.
const CACHE = "fnaf-pizza";
const EXTRAS = ["/audio/freddy-nose.mp3", "/manifest.webmanifest", "/icons/apple-touch-icon.png"];

// O servidor diz que a resposta depende de quem pede (Vary), mas estes arquivos são sempre iguais
const saved = (request) => caches.match(request, { cacheName: CACHE, ignoreVary: true });

// Os arquivos em /assets/ mudam de nome a cada versão: pega da página quais são os de agora
async function save(page) {
  const cache = await caches.open(CACHE);
  const html = await page.clone().text();
  const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
  const missing = [];
  for (const file of [...files, ...EXTRAS]) if (!(await saved(file))) missing.push(file);
  // Primeiro os arquivos: se a internet cair no meio, a página antiga continua inteira
  await cache.addAll(missing);
  await cache.put("/", page);
  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/assets/") && !files.includes(pathname)) await cache.delete(request, { ignoreVary: true });
  }
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(fetch("/", { cache: "no-cache" }).then(save));
});

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Ranking e salas online falam direto com a internet
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((page) => {
          if (page.ok && url.pathname === "/") event.waitUntil(save(page.clone()).catch(() => {}));
          return page;
        })
        .catch(() => saved("/")),
    );
    return;
  }
  event.respondWith(saved(request).then((file) => file ?? fetch(request)));
});
