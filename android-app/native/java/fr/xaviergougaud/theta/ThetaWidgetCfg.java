package fr.xaviergougaud.theta;

import android.content.Context;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Réglages d'un widget (écrits par natif.js via ThetaWidget.setConfigs) : parties et ordre, titre, fond, boutons.
 *  Un widget sans réglage prend « defaut » ; sans rien du tout : les 4 parties, fond sombre, ＋ et 🎙️. */
public class ThetaWidgetCfg {
    static final List<String> TOUTES = Arrays.asList("retard", "rappels", "evts", "taches");

    List<String> parts = new ArrayList<>(TOUTES);
    String titre = "";
    String fond = "sombre";
    boolean plus = true, micro = true, chk = true, evt = true;
    boolean grille = false;
    int pas = 30;

    static ThetaWidgetCfg depuis(JSONObject o) {
        ThetaWidgetCfg c = new ThetaWidgetCfg();
        if (o == null) return c;
        JSONArray ordre = o.optJSONArray("ordre"), choix = o.optJSONArray("parts");
        List<String> ord = new ArrayList<>(), ch = new ArrayList<>();
        if (ordre != null) for (int i = 0; i < ordre.length(); i++) { String k = ordre.optString(i); if (TOUTES.contains(k) && !ord.contains(k)) ord.add(k); }
        for (String k : TOUTES) if (!ord.contains(k)) ord.add(k);
        if (choix != null) for (int i = 0; i < choix.length(); i++) ch.add(choix.optString(i));
        List<String> res = new ArrayList<>();
        for (String k : ord) if (choix == null || ch.contains(k)) res.add(k);
        if (!res.isEmpty()) c.parts = res;
        c.titre = o.optString("titre", "").trim();
        String f = o.optString("fond", "sombre");
        c.fond = "clair".equals(f) || "transparent".equals(f) ? f : "sombre";
        c.plus = o.optBoolean("plus", true);
        c.micro = o.optBoolean("micro", true);
        c.evt = o.optBoolean("evt", true);
        c.grille = "grille".equals(o.optString("vue", "liste"));
        c.pas = o.optInt("pas", 30) == 60 ? 60 : 30;
        c.chk = o.optBoolean("chk", true);
        return c;
    }

    /** Réglages du widget « id », lus dans les préférences. */
    static ThetaWidgetCfg de(Context ctx, int id) {
        String s = ctx.getSharedPreferences(ThetaWidgetProvider.PREFS, Context.MODE_PRIVATE).getString("configs", null);
        JSONObject all = null;
        try { if (s != null) all = new JSONObject(s); } catch (Exception e) { all = null; }
        return depuis(choisir(all, id));
    }

    static JSONObject choisir(JSONObject all, int id) {
        if (all == null) return null;
        JSONObject o = all.optJSONObject(String.valueOf(id));
        return o != null ? o : all.optJSONObject("defaut");
    }

    boolean clair() { return "clair".equals(fond); }
    int texte() { return clair() ? 0xFF141821 : 0xFFEEF1F7; }
    int discret() { return clair() ? 0xFF5D6577 : ("transparent".equals(fond) ? 0xFFDDE3EE : 0xFF959DB0); }
    int fondRes() { return clair() ? R.drawable.theta_widget_bg_clair : ("transparent".equals(fond) ? R.drawable.theta_widget_bg_transp : R.drawable.theta_widget_bg); }
}
