package app.vercel.fnaf_pizza;

import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    // src/app.js: devolve true se o jogo usou o botão (pausou, voltou de tela...)
    private static final String ON_BACK = "Boolean(window.onHardwareBack && window.onHardwareBack())";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Jogando com o controle ninguém toca na tela, e ela apagaria
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    // null: o aparelho está sem o WebView do Android
                    WebView game = getBridge() == null ? null : getBridge().getWebView();
                    if (game == null) {
                        finish();
                        return;
                    }
                    game.evaluateJavascript(ON_BACK, (used) -> {
                        if (!"true".equals(used)) moveTaskToBack(true);
                    });
                }
            }
        );
    }
}
