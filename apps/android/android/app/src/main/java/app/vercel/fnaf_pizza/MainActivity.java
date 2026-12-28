package app.vercel.fnaf_pizza;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    // src/app.js: devolve true se o jogo usou o botão (pausou, voltou de tela...)
    private static final String ON_BACK = "Boolean(window.onHardwareBack && window.onHardwareBack())";
    // src/scenes/common.js: o jogo abriu e está rodando
    private static final String IS_READY = "Boolean(window.gameReady)";

    private final Handler clock = new Handler(Looper.getMainLooper());
    private GameUpdate update;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        update = new GameUpdate(this);
        update.chooseGame();
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Jogando com o controle ninguém toca na tela, e ela apagaria
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    WebView game = game();
                    if (game == null) {
                        finish();
                        return;
                    }
                    game.evaluateJavascript(ON_BACK, (used) -> {
                        if ("true".equals(used)) return;
                        // Com uma versão nova esperando, fecha de vez: assim ela entra ao abrir de novo
                        if (update.isWaiting()) finish();
                        else moveTaskToBack(true);
                    });
                }
            }
        );
        if (game() != null) waitForGame();
    }

    @Override
    public void onDestroy() {
        clock.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    // null: o aparelho está sem o WebView do Android
    private WebView game() {
        return getBridge() == null ? null : getBridge().getWebView();
    }

    private void waitForGame() {
        clock.postDelayed(
            () -> game().evaluateJavascript(IS_READY, (ready) -> {
                if ("true".equals(ready)) update.gameWorks();
                else waitForGame();
            }),
            2000
        );
    }
}
