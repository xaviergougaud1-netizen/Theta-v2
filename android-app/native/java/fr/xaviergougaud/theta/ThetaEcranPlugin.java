package fr.xaviergougaud.theta;

import android.app.Activity;
import android.content.Context;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Plugin « ThetaEcran » : masque les boutons d'Android (retour, accueil, applis récentes) dans Thêta.
    Glisser depuis le bas de l'écran les fait revenir quelques secondes. Masqués par défaut. */
@CapacitorPlugin(name = "ThetaEcran")
public class ThetaEcranPlugin extends Plugin {
    private static final String PREFS = "theta_ecran", CLE = "masquer";

    /** Aussi appelé par MainActivity à chaque retour au premier plan : Android réaffiche parfois les boutons. */
    static void appliquer(Activity a) {
        if (a == null) return;
        boolean masquer = a.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(CLE, true);
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(a.getWindow(), a.getWindow().getDecorView());
        if (masquer) {
            c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsetsCompat.Type.navigationBars());
        } else {
            c.show(WindowInsetsCompat.Type.navigationBars());
        }
    }

    @PluginMethod
    public void setBoutons(PluginCall call) {
        boolean masquer = Boolean.TRUE.equals(call.getBoolean("masquer", true));
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(CLE, masquer).apply();
        getActivity().runOnUiThread(() -> { appliquer(getActivity()); call.resolve(); });
    }
}
