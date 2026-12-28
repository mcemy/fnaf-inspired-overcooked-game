package app.vercel.fnaf_pizza;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.util.Log;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.json.JSONArray;
import org.json.JSONObject;

// ==================== ATUALIZAÇÃO SOZINHA ====================
// O jogo vem dentro do app, mas o site pode ter um mais novo. Com o jogo aberto, baixa os
// arquivos do site (dist/update.json, feito pelo vite.config.js) e usa na próxima vez que
// abrir. Sem internet, ou se algo der errado, continua com o que já tem.
//
// O app de PC faz igual, em apps/desktop/update.cjs.
final class GameUpdate {

    private static final String SITE = "https://fnaf-pizza.vercel.app/";
    // O que este app sabe fazer (vite.config.js)
    private static final int SHELL = 1;
    // Versão que não chega a abrir nestas tentativas é jogada fora
    private static final int MAX_TRIES = 3;

    // app: versão do app instalado · current: versão baixada em uso · works: ela já abriu bem
    // next: baixada, esperando o app abrir de novo · bad: não abriu, não baixar outra vez
    private final SharedPreferences state;
    private final Context context;
    private final File home;
    private String running = "";

    GameUpdate(Context context) {
        this.context = context.getApplicationContext();
        state = this.context.getSharedPreferences("jogo", Context.MODE_PRIVATE);
        home = new File(this.context.getFilesDir(), "jogo");
    }

    // Antes de o Capacitor abrir o jogo: diz a ele de qual pasta. Vazio é o que veio no app.
    void chooseGame() {
        String version = appVersion();
        // Instalou um app novo: o jogo que veio nele é o que vale
        if (!version.equals(state.getString("app", ""))) {
            state.edit().clear().putString("app", version).commit();
        }
        String next = state.getString("next", "");
        if (!next.isEmpty()) {
            state.edit().putString("current", next).remove("next").putBoolean("works", false).putInt("tries", 0).commit();
        }
        String current = state.getString("current", "");
        if (!current.isEmpty() && !state.getBoolean("works", false)) {
            int tries = state.getInt("tries", 0);
            if (tries >= MAX_TRIES) state.edit().putString("bad", current).remove("current").commit();
            else state.edit().putInt("tries", tries + 1).commit();
        }
        current = state.getString("current", "");

        // Sobras de versões antigas
        File[] folders = home.listFiles();
        if (folders != null) for (File folder : folders) if (!folder.getName().equals(current)) delete(folder);

        File game = new File(home, current);
        boolean updated = !current.isEmpty() && new File(game, "index.html").exists();
        running = updated ? current : bundledId();
        context
            .getSharedPreferences(com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, updated ? game.getPath() : "")
            .commit();
    }

    // O jogo abriu bem: confirma a versão em uso e procura uma mais nova
    void gameWorks() {
        if (!state.getString("current", "").isEmpty()) state.edit().putBoolean("works", true).commit();
        new Thread(() -> {
            try {
                download();
            } catch (Exception err) {
                Log.w("GameUpdate", "Sem atualização agora: " + err);
            }
        }).start();
    }

    // Tem uma versão baixada, esperando o app abrir de novo
    boolean isWaiting() {
        return !state.getString("next", "").isEmpty();
    }

    private void download() throws Exception {
        JSONObject update = new JSONObject(new String(get("update.json"), StandardCharsets.UTF_8));
        String id = update.getString("id");
        if (update.getInt("shell") != SHELL || !id.matches("[0-9a-f]{16}")) return;
        if (id.equals(running) || id.equals(state.getString("next", "")) || id.equals(state.getString("bad", ""))) return;

        // Só vira a próxima versão depois de chegar inteira
        File partial = new File(home, "baixando");
        delete(partial);
        JSONArray files = update.getJSONArray("files");
        for (int i = 0; i < files.length(); i++) {
            String name = files.getJSONObject(i).getString("path");
            File target = new File(partial, name);
            if (!target.getCanonicalPath().startsWith(partial.getCanonicalPath() + File.separator)) throw new IOException("Caminho inválido: " + name);
            byte[] data = get(name);
            if (!sha256(data).equals(files.getJSONObject(i).getString("sha256"))) throw new IOException(name + " veio diferente");
            target.getParentFile().mkdirs();
            try (OutputStream out = new FileOutputStream(target)) {
                out.write(data);
            }
        }
        File ready = new File(home, id);
        delete(ready);
        if (!partial.renameTo(ready)) throw new IOException("Não deu para guardar");
        state.edit().putString("next", id).commit();
        Log.i("GameUpdate", "Versão nova pronta: " + id);
    }

    private static byte[] get(String file) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(SITE + file).openConnection();
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(30000);
        connection.setUseCaches(false);
        try {
            if (connection.getResponseCode() != 200) throw new IOException(file + ": " + connection.getResponseCode());
            return read(connection.getInputStream());
        } finally {
            connection.disconnect();
        }
    }

    private static byte[] read(InputStream source) throws IOException {
        try (InputStream in = source; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] block = new byte[16384];
            for (int size; (size = in.read(block)) > 0; ) out.write(block, 0, size);
            return out.toByteArray();
        }
    }

    private static String sha256(byte[] data) throws Exception {
        StringBuilder hex = new StringBuilder();
        for (byte b : MessageDigest.getInstance("SHA-256").digest(data)) hex.append(String.format("%02x", b));
        return hex.toString();
    }

    private String bundledId() {
        try {
            return new JSONObject(new String(read(context.getAssets().open("public/update.json")), StandardCharsets.UTF_8)).getString("id");
        } catch (Exception err) {
            return "";
        }
    }

    private String appVersion() {
        try {
            PackageInfo app = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            return app.versionName + " " + app.lastUpdateTime;
        } catch (Exception err) {
            return "?";
        }
    }

    private static void delete(File file) {
        File[] inside = file.listFiles();
        if (inside != null) for (File child : inside) delete(child);
        file.delete();
    }
}
