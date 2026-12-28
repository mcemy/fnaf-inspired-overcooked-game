// ==================== ONDE O JOGO ESTÁ RODANDO ====================
// O mesmo código roda no site, no app de PC (apps/desktop) e no app Android (apps/android).
export const SITE = "https://fnaf-pizza.vercel.app";

// apps/desktop/preload.cjs deixa isto pronto antes da página
export const desktop = window.desktop ?? null;
export const isAndroidApp = window.Capacitor?.isNativePlatform?.() === true;
export const isApp = desktop !== null || isAndroidApp;

// No site os caminhos continuam relativos; nos apps apontam para o site
export const siteUrl = (path) => (isApp ? SITE : window.location.origin) + path;
