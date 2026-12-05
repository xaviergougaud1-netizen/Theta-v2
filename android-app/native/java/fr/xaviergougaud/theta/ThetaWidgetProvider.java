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
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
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
        String titre = "Aujourd'hui · " + new SimpleDateFormat("EEE d MMM", Locale.FRENCH).format(new Date());
        String pied = "";
        if (aJour) {
            String hm = d.optString("hm", "");
            String jg = d.optString("day", "");
            if (hm.length() > 0) pied = j.equals(jg) ? "Mis à jour à " + hm : "Mis à jour le " + jg.substring(Math.min(8, jg.length())) + "/" + (jg.length() >= 7 ? jg.substring(5, 7) : "") + " à " + hm;
        }
        for (int id : ids) {
            RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.theta_widget);
            rv.setTextViewText(R.id.tw_title, titre);
            rv.setTextViewText(R.id.tw_foot, pied);
            rv.setTextViewText(R.id.tw_empty, aJour ? "Rien de prévu aujourd'hui 🎉" : "Ouvre Thêta pour mettre à jour");

            Intent svc = new Intent(ctx, ThetaWidgetService.class);
            svc.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
            // l'adresse change avec le jour : Android recrée la liste au changement de date
            svc.setData(Uri.parse("theta-widget://liste/" + id + "/" + j));
            rv.setRemoteAdapter(R.id.tw_list, svc);
            rv.setEmptyView(R.id.tw_list, R.id.tw_empty);

            Intent ligne = new Intent(ctx, ThetaWidgetActivity.class);
            ligne.putExtra("go", "open");
            rv.setPendingIntentTemplate(R.id.tw_list, PendingIntent.getActivity(ctx, 1000 + id, ligne, flagsMutable()));

            Intent ouvrir = new Intent(ctx, ThetaWidgetActivity.class);
            ouvrir.putExtra("go", "open");
            PendingIntent pi = PendingIntent.getActivity(ctx, 2000 + id, ouvrir, flagsImmutable());
            rv.setOnClickPendingIntent(R.id.tw_head, pi);
            rv.setOnClickPendingIntent(R.id.tw_empty, pi);

            mgr.updateAppWidget(id, rv);
        }
        mgr.notifyAppWidgetViewDataChanged(ids, R.id.tw_list);
        alarmeMinuit(ctx);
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
