import { isAndroidApp, isApp } from "./platform.js";
import { padJustPressed } from "./gamepad.js";
import { goBack } from "./nav.js";

// ==================== JOGO INSTALADO ====================
export function startApp() {
  if (isAndroidApp) {
    // O app chama isto no botão de voltar do aparelho (apps/android, MainActivity).
    // Devolve se alguém usou; senão, o app vai para o fundo. O Android
    // às vezes repete o B do controle como "voltar", e o B já foi atendido.
    window.onHardwareBack = () => padJustPressed() || goBack("system");
  }

  // Site instalado pela tela de início (iPhone, por exemplo): abre sem internet
  if (!isApp && import.meta.env.PROD && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
}
