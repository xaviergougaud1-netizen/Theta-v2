package fr.xaviergougaud.theta;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget « Thêta · Aujourd'hui » : titre + flèches de jour, liste du jour affiché (ThetaWidgetService),
 *  barre « Annuler », pied « Mis à jour à … ».
 *  Redessiné par le plugin (setData), toutes les 30 min, après minuit (alarme), et à chaque toucher.
 *  Cocher ✓ / masquer ✕ : deux touchers (le premier « arme » la ligne 4 s), puis « Annuler » pendant 6 s. */
public class ThetaWidgetProvider extends AppWidgetProvider {
    static final String PREFS = "theta_widget";
    static final String MINUIT = "fr.xaviergougaud.theta.WIDGET_MINUIT";
    static final String NAV = "fr.xaviergougaud.theta.WIDGET_NAV";
    static final String RAFRAICHIR = "fr.xaviergougaud.theta.WIDGET_RAFRAICHIR";
    static final long ARMEE_MS = 4000, ANNULER_MS = 6000;
    static final Object VERROU = new Object();

    static String fmt(Calendar c) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(c.getTime()); }
    static String jour() { return fmt(Calendar.getInstance()); }
    static Calendar plus(int n) { Calendar c = Calendar.getInstance(); c.add(Calendar.DAY_OF_YEAR, n); return c; }

    static int[] ids(Context ctx) {
        return AppWidgetManager.getInstance(ctx).getAppWidgetIds(new ComponentName(ctx, ThetaWidgetProvider.class));
    }

    static SharedPreferences prefs(Context ctx) { return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** Redessine tous les widgets posés ; renvoie leur nombre. */
    static int updateAll(Context ctx) {
        int[] ids = ids(ctx);
        if (ids.length > 0) dessiner(ctx, AppWidgetManager.getInstance(ctx), ids);
        return ids.length;
    }

    static JSONObject donnees(Context ctx) {
        String s = prefs(ctx).getString("data", null);
        if (s == null) return null;
        try { return new JSONObject(s); } catch (Exception e) { return null; }
    }

    static int flagsMutable() {
        return PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
    }

    static int flagsImmutable() {
        return PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    }

    /* ---------- Jour affiché (flèches ◀ ▶), propre à chaque widget ; revient à aujourd'hui le lendemain ---------- */

    static int decalage(Context ctx, int id) {
        SharedPreferences sp = prefs(ctx);
        if (!jour().equals(sp.getString("offj_" + id, ""))) return 0;
        return Math.max(0, Math.min(6, sp.getInt("off_" + id, 0)));
    }

    static String jourAffiche(Context ctx, int id) { return fmt(plus(decalage(ctx, id))); }

    static boolean aLeJour(JSONObject d, String j) {
        return d != null && d.optJSONObject("days") != null && d.optJSONObject("days").has(j);
    }

    static void naviguer(Context ctx, int id, int delta) {
        int off = decalage(ctx, id) + delta;
        JSONObject d = donnees(ctx);
        if (off < 0 || (delta > 0 && !aLeJour(d, fmt(plus(off))))) return;
        prefs(ctx).edit().putInt("off_" + id, off).putString("offj_" + id, jour()).commit();
        updateAll(ctx);
    }

    /* ---------- Cocher ✓ / masquer ✕ : deux touchers, puis « Annuler » ---------- */

    /** Clé d'une ligne : tâche → partout ; rappel et événement → ce jour-là seulement. */
    static String cle(String k, String id, String day) {
        return k + "|" + id + "|" + ("tache".equals(k) ? "" : (day == null ? "" : day));
    }

    static JSONArray liste(SharedPreferences sp, String nom) {
        try { return new JSONArray(sp.getString(nom, "[]")); } catch (Exception e) { return new JSONArray(); }
    }

    /** Lignes retirées de l'affichage : tâches et rappels cochés (en attente de Thêta), événements masqués. */
    static java.util.Set<String> retires(Context ctx) {
        java.util.Set<String> s = new java.util.HashSet<>();
        JSONArray a = liste(prefs(ctx), "retires");
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null) s.add(cle(o.optString("k"), o.optString("id"), o.optString("day")));
        }
        return s;
    }

    static boolean armee(Context ctx, String cle) {
        String[] p = prefs(ctx).getString("arm", "").split("\t");
        if (p.length != 2) return false;
        try { return p[0].equals(cle) && System.currentTimeMillis() < Long.parseLong(p[1]); } catch (Exception e) { return false; }
    }

    /** Premier toucher : arme la ligne 4 s (elle affiche « Sûr ? »). */
    static void armer(Context ctx, String k, String id, String day) {
        prefs(ctx).edit().putString("arm", cle(k, id, day) + "\t" + (System.currentTimeMillis() + ARMEE_MS)).commit();
        updateAll(ctx);
        rafraichirPlusTard(ctx, ARMEE_MS + 300);
    }

    /** Second toucher : la ligne disparaît ; tâche/rappel entrent dans la file de Thêta ; « Annuler » 6 s. */
    static boolean confirmer(Context ctx, String k, String id, String day, String titre) {
        synchronized (VERROU) {
            SharedPreferences sp = prefs(ctx);
            try {
                long at = System.currentTimeMillis();
                String j = day == null ? "" : day;
                JSONArray r = liste(sp, "retires");
                JSONObject o = new JSONObject();
                o.put("k", k); o.put("id", id); o.put("day", j); o.put("at", at);
                r.put(o);
                SharedPreferences.Editor ed = sp.edit().putString("retires", purger(r).toString()).remove("arm");
                if (!"evt".equals(k)) {
                    JSONArray q = liste(sp, "actions");
                    JSONObject a = new JSONObject();
                    a.put("k", k); a.put("id", id); a.put("day", j); a.put("at", at);
                    q.put(a);
                    ed.putString("actions", q.toString());
                }
                JSONObject dern = new JSONObject();
                dern.put("k", k); dern.put("id", id); dern.put("day", j); dern.put("at", at);
                dern.put("t", titre == null ? "" : titre); dern.put("fin", at + ANNULER_MS);
                ed.putString("dernier", dern.toString());
                ed.commit();
            } catch (Exception e) {
                return false;
            }
        }
        updateAll(ctx);
        rafraichirPlusTard(ctx, ANNULER_MS + 300);
        return true;
    }

    /** « Annuler » : la ligne revient (et sort de la file de Thêta si elle n'y a pas encore été prise). */
    static void annuler(Context ctx) {
        synchronized (VERROU) {
            SharedPreferences sp = prefs(ctx);
            try {
                JSONObject dern = new JSONObject(sp.getString("dernier", "{}"));
                long at = dern.optLong("at", 0);
                SharedPreferences.Editor ed = sp.edit().remove("dernier");
                if (at > 0 && System.currentTimeMillis() < dern.optLong("fin", 0)) {
                    ed.putString("retires", sans(liste(sp, "retires"), at).toString());
                    ed.putString("actions", sans(liste(sp, "actions"), at).toString());
                }
                ed.commit();
            } catch (Exception e) { sp.edit().remove("dernier").commit(); }
        }
        updateAll(ctx);
    }

    static JSONArray sans(JSONArray a, long at) {
        JSONArray out = new JSONArray();
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null && o.optLong("at", -1) == at) continue;
            out.put(o);
        }
        return out;
    }

    /** Oublie les masquages devenus inutiles : événements/rappels d'un jour passé, tâches de plus de 10 jours. */
    static JSONArray purger(JSONArray a) {
        String t = jour(); long lim = System.currentTimeMillis() - 10L * 86400000L;
        JSONArray out = new JSONArray();
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o == null) continue;
            if ("tache".equals(o.optString("k"))) { if (o.optLong("at", 0) < lim) continue; }
            else if (o.optString("day", "").compareTo(t) < 0) continue;
            out.put(o);
        }
        return out;
    }

    /** La file des ✓ en attente, vidée dans la même opération (les lignes cochées n'ont plus à être cachées : Thêta les a prises). */
    static JSONArray prendre(Context ctx) {
        synchronized (VERROU) {
            SharedPreferences sp = prefs(ctx);
            JSONArray q = liste(sp, "actions");
            JSONArray garde = new JSONArray(), r = liste(sp, "retires");
            for (int i = 0; i < r.length(); i++) {
                JSONObject o = r.optJSONObject(i);
                if (o != null && "evt".equals(o.optString("k"))) garde.put(o);
            }
            SharedPreferences.Editor ed = sp.edit().remove("actions").putString("retires", purger(garde).toString());
            try { if (!"evt".equals(new JSONObject(sp.getString("dernier", "{}")).optString("k"))) ed.remove("dernier"); } catch (Exception e) { ed.remove("dernier"); }
            ed.commit();
            return q;
        }
    }

    /** Redessine un peu plus tard (fin du délai « Sûr ? » ou « Annuler ») : minuteur du processus + alarme de secours. */
    static void rafraichirPlusTard(final Context ctx, long ms) {
        final Context app = ctx.getApplicationContext();
        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() { public void run() { updateAll(app); } }, ms);
        AlarmManager am = (AlarmManager) app.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(app, ThetaWidgetProvider.class);
        i.setAction(RAFRAICHIR);
        try { am.set(AlarmManager.RTC, System.currentTimeMillis() + ms + 400, PendingIntent.getBroadcast(app, 1, i, flagsImmutable())); } catch (Exception e) { /* tant pis */ }
    }

    static String titreJour(ThetaWidgetCfg c, int off) {
        String date = new SimpleDateFormat("EEE d MMM", Locale.FRENCH).format(plus(off).getTime());
        String base = c.titre.length() > 0 ? c.titre : (off == 0 ? "Aujourd'hui" : off == 1 ? "Demain" : "");
        return base.length() > 0 ? base + " · " + date : date;
    }

    static void dessiner(Context ctx, AppWidgetManager mgr, int[] ids) {
        String aujourdhui = jour();
        JSONObject d = donnees(ctx);
        String pied = "";
        if (aLeJour(d, aujourdhui)) {
            String hm = d.optString("hm", "");
            String jg = d.optString("day", "");
            if (hm.length() > 0) pied = aujourdhui.equals(jg) ? "Mis à jour à " + hm : "Mis à jour le " + jg.substring(Math.min(8, jg.length())) + "/" + (jg.length() >= 7 ? jg.substring(5, 7) : "") + " à " + hm;
        }
        JSONObject dern = null;
        try { dern = new JSONObject(prefs(ctx).getString("dernier", "{}")); } catch (Exception e) { dern = new JSONObject(); }
        boolean annulable = dern.optLong("fin", 0) > System.currentTimeMillis();
        String txtAnnuler = "↩ Annuler : " + dern.optString("t", "");
        for (int id : ids) {
            ThetaWidgetCfg c = ThetaWidgetCfg.de(ctx, id);
            int off = decalage(ctx, id);
            String j = fmt(plus(off));
            boolean aJour = aLeJour(d, j);
            RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.theta_widget);
            rv.setInt(R.id.tw_root, "setBackgroundResource", c.fondRes());
            rv.setTextViewText(R.id.tw_title, titreJour(c, off));
            rv.setTextColor(R.id.tw_title, c.texte());
            rv.setTextViewText(R.id.tw_foot, pied);
            rv.setTextColor(R.id.tw_foot, c.discret());
            rv.setTextViewText(R.id.tw_empty, !aJour ? "Ouvre Thêta pour mettre à jour" : off == 0 ? "Rien de prévu aujourd'hui 🎉" : "Rien de prévu ce jour-là");
            rv.setTextColor(R.id.tw_empty, c.discret());
            rv.setTextColor(R.id.tw_plus, c.texte());
            rv.setTextColor(R.id.tw_cfg, c.discret());
            rv.setViewVisibility(R.id.tw_plus, c.plus ? View.VISIBLE : View.GONE);
            rv.setViewVisibility(R.id.tw_mic, c.micro ? View.VISIBLE : View.GONE);
            rv.setViewVisibility(R.id.tw_evt, c.evt ? View.VISIBLE : View.GONE);
            // flèches : ◀ seulement après aujourd'hui, ▶ tant que Thêta a envoyé le jour suivant
            rv.setTextColor(R.id.tw_prev, c.texte());
            rv.setTextColor(R.id.tw_next, c.texte());
            rv.setViewVisibility(R.id.tw_prev, off > 0 ? View.VISIBLE : View.INVISIBLE);
            rv.setViewVisibility(R.id.tw_next, aLeJour(d, fmt(plus(off + 1))) && off < 6 ? View.VISIBLE : View.INVISIBLE);
            rv.setOnClickPendingIntent(R.id.tw_prev, navigation(ctx, id, -1, 6));
            rv.setOnClickPendingIntent(R.id.tw_next, navigation(ctx, id, 1, 7));
            // barre « Annuler »
            rv.setViewVisibility(R.id.tw_undo, annulable ? View.VISIBLE : View.GONE);
            rv.setTextViewText(R.id.tw_undo, txtAnnuler);
            rv.setOnClickPendingIntent(R.id.tw_undo, bouton(ctx, id, 8, "annuler", null));

            Intent svc = new Intent(ctx, ThetaWidgetService.class);
            svc.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
            // l'adresse change avec le jour : Android recrée la liste au changement de date
            svc.setData(Uri.parse("theta-widget://liste/" + id + "/" + j));
            rv.setRemoteAdapter(R.id.tw_list, svc);
            rv.setEmptyView(R.id.tw_list, R.id.tw_empty);
            if (c.grille) { // grille : on montre d'abord l'heure actuelle (aujourd'hui seulement)
                java.util.Calendar n = java.util.Calendar.getInstance();
                int maint = j.equals(jour()) ? n.get(java.util.Calendar.HOUR_OF_DAY) * 60 + n.get(java.util.Calendar.MINUTE) : -1;
                if (maint >= 0) rv.setScrollPosition(R.id.tw_list, ThetaWidgetGrille.versMaintenant(ThetaWidgetGrille.construire(donnees(ctx), j, c.parts, c.pas, retires(ctx), maint)));
            }

            // modèle SANS extras : à la fusion, Android garde ceux du modèle et ignorerait le « go » de la ligne touchée
            Intent ligne = new Intent(ctx, ThetaWidgetActivity.class);
            rv.setPendingIntentTemplate(R.id.tw_list, PendingIntent.getActivity(ctx, id * 10 + 1, ligne, flagsMutable()));

            PendingIntent pi = bouton(ctx, id, 2, "open", j);
            rv.setOnClickPendingIntent(R.id.tw_titlebox, pi);
            rv.setOnClickPendingIntent(R.id.tw_empty, pi);
            rv.setOnClickPendingIntent(R.id.tw_plus, bouton(ctx, id, 3, "ajouter", null));
            rv.setOnClickPendingIntent(R.id.tw_mic, bouton(ctx, id, 4, "dicter", null));
            rv.setOnClickPendingIntent(R.id.tw_evt, bouton(ctx, id, 9, "evenement", null));
            rv.setOnClickPendingIntent(R.id.tw_cfg, bouton(ctx, id, 5, "reglages", null));

            mgr.updateAppWidget(id, rv);
        }
        mgr.notifyAppWidgetViewDataChanged(ids, R.id.tw_list);
        alarmeMinuit(ctx);
    }

    /** Bouton de l'en-tête : ouvre Thêta (open sur le jour affiché, ajouter, dicter, reglages de ce widget) ou annule. */
    static PendingIntent bouton(Context ctx, int id, int n, String go, String day) {
        Intent i = new Intent(ctx, ThetaWidgetActivity.class);
        i.putExtra("go", go);
        if ("reglages".equals(go)) i.putExtra("id", String.valueOf(id));
        if (day != null) i.putExtra("day", day);
        return PendingIntent.getActivity(ctx, id * 10 + n, i, flagsImmutable());
    }

    static PendingIntent navigation(Context ctx, int id, int delta, int n) {
        Intent i = new Intent(ctx, ThetaWidgetProvider.class);
        i.setAction(NAV);
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        i.putExtra("delta", delta);
        return PendingIntent.getBroadcast(ctx, id * 10 + n, i, flagsImmutable());
    }

    /** Une alarme juste après minuit (1 min) pour passer au nouveau jour sans ouvrir Thêta. */
    static void alarmeMinuit(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_YEAR, 1);
        c.set(Calendar.HOUR_OF_DAY, 0);
        c.set(Calendar.MINUTE, 1);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        Intent i = new Intent(ctx, ThetaWidgetProvider.class);
        i.setAction(MINUIT);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 0, i, flagsImmutable());
        try { am.setAndAllowWhileIdle(AlarmManager.RTC, c.getTimeInMillis(), pi); }
        catch (Exception e) { am.set(AlarmManager.RTC, c.getTimeInMillis(), pi); }
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        dessiner(ctx, mgr, ids);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        String a = intent == null ? null : intent.getAction();
        if (NAV.equals(a)) {
            naviguer(ctx, intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0), intent.getIntExtra("delta", 0));
        } else if (RAFRAICHIR.equals(a) || MINUIT.equals(a) || Intent.ACTION_TIME_CHANGED.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a) || Intent.ACTION_DATE_CHANGED.equals(a)) {
            updateAll(ctx);
        }
    }

    @Override
    public void onDisabled(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(ctx, ThetaWidgetProvider.class);
        i.setAction(MINUIT);
        am.cancel(PendingIntent.getBroadcast(ctx, 0, i, flagsImmutable()));
    }
}
