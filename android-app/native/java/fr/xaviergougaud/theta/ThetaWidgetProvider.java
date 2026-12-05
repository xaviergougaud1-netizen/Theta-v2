package fr.xaviergougaud.theta;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget « Thêta · Aujourd'hui » : titre, liste du jour (ThetaWidgetService), pied « Mis à jour à … ».
 *  Redessiné par le plugin (setData), toutes les 30 min, et juste après minuit (alarme). */
public class ThetaWidgetProvider extends AppWidgetProvider {
    static final String PREFS = "theta_widget";
    static final String MINUIT = "fr.xaviergougaud.theta.WIDGET_MINUIT";

    static String jour() { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()); }

    static int[] ids(Context ctx) {
        return AppWidgetManager.getInstance(ctx).getAppWidgetIds(new ComponentName(ctx, ThetaWidgetProvider.class));
    }

    /** Redessine tous les widgets posés ; renvoie leur nombre. */
    static int updateAll(Context ctx) {
        int[] ids = ids(ctx);
        if (ids.length > 0) dessiner(ctx, AppWidgetManager.getInstance(ctx), ids);
        return ids.length;
    }

    static JSONObject donnees(Context ctx) {
        String s = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("data", null);
        if (s == null) return null;
        try { return new JSONObject(s); } catch (Exception e) { return null; }
    }

    static int flagsMutable() {
        return PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
    }

    static int flagsImmutable() {
        return PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    }

    static void dessiner(Context ctx, AppWidgetManager mgr, int[] ids) {
        String j = jour();
        JSONObject d = donnees(ctx);
        boolean aJour = d != null && d.optJSONObject("days") != null && d.optJSONObject("days").has(j);
        String date = new SimpleDateFormat("EEE d MMM", Locale.FRENCH).format(new Date());
        String pied = "";
        if (aJour) {
            String hm = d.optString("hm", "");
            String jg = d.optString("day", "");
            if (hm.length() > 0) pied = j.equals(jg) ? "Mis à jour à " + hm : "Mis à jour le " + jg.substring(Math.min(8, jg.length())) + "/" + (jg.length() >= 7 ? jg.substring(5, 7) : "") + " à " + hm;
        }
        for (int id : ids) {
            ThetaWidgetCfg c = ThetaWidgetCfg.de(ctx, id);
            RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.theta_widget);
            rv.setInt(R.id.tw_root, "setBackgroundResource", c.fondRes());
            rv.setTextViewText(R.id.tw_title, (c.titre.length() > 0 ? c.titre : "Aujourd'hui") + " · " + date);
            rv.setTextColor(R.id.tw_title, c.texte());
            rv.setTextViewText(R.id.tw_foot, pied);
            rv.setTextColor(R.id.tw_foot, c.discret());
            rv.setTextViewText(R.id.tw_empty, aJour ? "Rien de prévu aujourd'hui 🎉" : "Ouvre Thêta pour mettre à jour");
            rv.setTextColor(R.id.tw_empty, c.discret());
            rv.setTextColor(R.id.tw_plus, c.texte());
            rv.setTextColor(R.id.tw_cfg, c.discret());
            rv.setViewVisibility(R.id.tw_plus, c.plus ? View.VISIBLE : View.GONE);
            rv.setViewVisibility(R.id.tw_mic, c.micro ? View.VISIBLE : View.GONE);

            Intent svc = new Intent(ctx, ThetaWidgetService.class);
            svc.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
            // l'adresse change avec le jour : Android recrée la liste au changement de date
            svc.setData(Uri.parse("theta-widget://liste/" + id + "/" + j));
            rv.setRemoteAdapter(R.id.tw_list, svc);
            rv.setEmptyView(R.id.tw_list, R.id.tw_empty);

            // modèle SANS extras : à la fusion, Android garde ceux du modèle et ignorerait le « go=fait » du bouton ✓
            Intent ligne = new Intent(ctx, ThetaWidgetActivity.class);
            rv.setPendingIntentTemplate(R.id.tw_list, PendingIntent.getActivity(ctx, id * 10 + 1, ligne, flagsMutable()));

            PendingIntent pi = bouton(ctx, id, 2, "open");
            rv.setOnClickPendingIntent(R.id.tw_titlebox, pi);
            rv.setOnClickPendingIntent(R.id.tw_empty, pi);
            rv.setOnClickPendingIntent(R.id.tw_plus, bouton(ctx, id, 3, "ajouter"));
            rv.setOnClickPendingIntent(R.id.tw_mic, bouton(ctx, id, 4, "dicter"));
            rv.setOnClickPendingIntent(R.id.tw_cfg, bouton(ctx, id, 5, "reglages"));

            mgr.updateAppWidget(id, rv);
        }
        mgr.notifyAppWidgetViewDataChanged(ids, R.id.tw_list);
        alarmeMinuit(ctx);
    }

    static final Object VERROU = new Object();

    /** ✓ depuis le widget : ajoute {k,id,day,at} à la file « actions » et retire la ligne des données en cache
     *  (tâche : de tous les jours ; rappel : de ce jour-là seulement), puis redessine. */
    static boolean cocher(Context ctx, String k, String id, String day) {
        synchronized (VERROU) {
            android.content.SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            try {
                JSONArray q;
                try { q = new JSONArray(sp.getString("actions", "[]")); } catch (Exception e) { q = new JSONArray(); }
                JSONObject a = new JSONObject();
                a.put("k", k); a.put("id", id); a.put("day", day == null ? "" : day); a.put("at", System.currentTimeMillis());
                q.put(a);
                android.content.SharedPreferences.Editor ed = sp.edit().putString("actions", q.toString());
                JSONObject d = donnees(ctx);
                if (d != null && retirer(d, k, id, day)) ed.putString("data", d.toString());
                ed.commit();
            } catch (Exception e) {
                return false;
            }
        }
        updateAll(ctx);
        return true;
    }

    /** Retire la ligne k/id des données : tâche → de tous les jours ; rappel → du jour « day » seulement. */
    static boolean retirer(JSONObject d, String k, String id, String day) throws org.json.JSONException {
        JSONObject days = d.optJSONObject("days");
        if (days == null) return false;
        java.util.Iterator<String> it = days.keys();
        while (it.hasNext()) {
            String j = it.next();
            if ("rappel".equals(k) && day != null && day.length() > 0 && !j.equals(day)) continue;
            JSONObject jour = days.optJSONObject(j);
            if (jour == null) continue;
            for (String p : ThetaWidgetCfg.TOUTES) {
                JSONArray arr = jour.optJSONArray(p);
                if (arr == null) continue;
                JSONArray garde = new JSONArray();
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject o = arr.optJSONObject(i);
                    if (o != null && k.equals(o.optString("k")) && id.equals(o.optString("id"))) continue;
                    garde.put(o);
                }
                jour.put(p, garde);
            }
        }
        return true;
    }

    /** La file des ✓ en attente, vidée dans la même opération. */
    static JSONArray prendre(Context ctx) {
        synchronized (VERROU) {
            android.content.SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            JSONArray q;
            try { q = new JSONArray(sp.getString("actions", "[]")); } catch (Exception e) { q = new JSONArray(); }
            sp.edit().remove("actions").commit();
            return q;
        }
    }

    /** Bouton de l'en-tête : ouvre Thêta (open, ajouter, dicter, reglages de ce widget). */
    static PendingIntent bouton(Context ctx, int id, int n, String go) {
        Intent i = new Intent(ctx, ThetaWidgetActivity.class);
        i.putExtra("go", go);
        if ("reglages".equals(go)) i.putExtra("id", String.valueOf(id));
        return PendingIntent.getActivity(ctx, id * 10 + n, i, flagsImmutable());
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
        if (MINUIT.equals(a) || Intent.ACTION_TIME_CHANGED.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a) || Intent.ACTION_DATE_CHANGED.equals(a)) {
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
