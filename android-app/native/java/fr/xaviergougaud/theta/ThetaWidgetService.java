package fr.xaviergougaud.theta;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Lignes du widget pour aujourd'hui : En retard, Rappels, Événements, Tâches (titres de partie + lignes). */
public class ThetaWidgetService extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) {
        return new Lignes(getApplicationContext(), intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0));
    }

    static class Ligne {
        boolean sec; String texte, h, k, id, jour; int couleur;
    }

    static final String[][] PARTIES = {
        {"retard", "En retard", "#EF4444"},
        {"rappels", "Rappels", "#F59E0B"},
        {"evts", "Événements", "#60A5FA"},
        {"taches", "Tâches", "#2DD4BF"},
    };

    static String[] partie(String k) {
        for (String[] p : PARTIES) if (p[0].equals(k)) return p;
        return null;
    }

    /** Construit la liste du jour à partir du JSON : parties choisies, dans l'ordre choisi ;
     *  un intertitre par partie seulement s'il y en a plusieurs (fonction séparée : testable). */
    static List<Ligne> construire(JSONObject d, String j, List<String> parts, java.util.Set<String> retires) {
        List<Ligne> out = new ArrayList<>();
        if (d == null) return out;
        JSONObject days = d.optJSONObject("days");
        JSONObject jour = days == null ? null : days.optJSONObject(j);
        if (jour == null) return out;
        for (String k : parts) {
            String[] p = partie(k);
            if (p == null) continue;
            JSONArray a = jour.optJSONArray(p[0]);
            if (a == null || a.length() == 0) continue;
            // lignes cochées / masquées : retirées avant de compter (« En retard · 2 » reste juste)
            List<JSONObject> gardees = new ArrayList<>();
            for (int i = 0; i < a.length() && gardees.size() < 40; i++) {
                JSONObject o = a.optJSONObject(i);
                if (o == null) continue;
                if (retires != null && retires.contains(ThetaWidgetProvider.cle(o.optString("k"), o.optString("id"), j))) continue;
                gardees.add(o);
            }
            if (gardees.isEmpty()) continue;
            if (parts.size() > 1) {
                Ligne s = new Ligne();
                s.sec = true; s.texte = p[1] + " · " + gardees.size();
                out.add(s);
            }
            int c = Color.parseColor(p[2]);
            for (JSONObject o : gardees) {
                Ligne l = new Ligne();
                l.texte = o.optString("t", "");
                l.h = o.optString("h", "");
                if (l.h.length() == 0 && "evt".equals(o.optString("k"))) l.h = "Journée";
                l.k = o.optString("k", "");
                l.id = o.optString("id", "");
                l.jour = j;
                l.couleur = c;
                out.add(l);
            }
        }
        return out;
    }

    static class Lignes implements RemoteViewsFactory {
        final Context ctx;
        final int wid;
        ThetaWidgetCfg cfg = new ThetaWidgetCfg();
        List<Ligne> lignes = new ArrayList<>();
        String jourW = ThetaWidgetProvider.jour();

        Lignes(Context ctx, int wid) { this.ctx = ctx; this.wid = wid; }

        @Override public void onCreate() {}
        @Override public void onDestroy() { lignes.clear(); }

        @Override
        public void onDataSetChanged() {
            cfg = ThetaWidgetCfg.de(ctx, wid);
            jourW = ThetaWidgetProvider.jourAffiche(ctx, wid);
            lignes = construire(ThetaWidgetProvider.donnees(ctx), jourW, cfg.parts, ThetaWidgetProvider.retires(ctx));
        }

        @Override public int getCount() { return lignes.size(); }

        @Override
        public RemoteViews getViewAt(int pos) {
            if (pos < 0 || pos >= lignes.size()) return null;
            Ligne l = lignes.get(pos);
            if (l.sec) {
                RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.theta_widget_sec);
                rv.setTextViewText(R.id.tw_sec, l.texte);
                rv.setTextColor(R.id.tw_sec, cfg.discret());
                return rv;
            }
            RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.theta_widget_row);
            rv.setTextColor(R.id.tw_dot, l.couleur);
            rv.setTextViewText(R.id.tw_h, l.h);
            rv.setTextViewText(R.id.tw_t, l.texte);
            rv.setTextColor(R.id.tw_h, cfg.discret());
            rv.setTextColor(R.id.tw_t, cfg.texte());
            Intent fill = new Intent();
            fill.putExtra("go", "open");
            fill.putExtra("k", l.k);
            fill.putExtra("id", l.id);
            fill.putExtra("day", l.jour);
            rv.setOnClickFillInIntent(R.id.tw_row, fill);
            // ✓ (tâche, rappel) ou ✕ (événement : masqué dans le widget) : 1er toucher « Sûr ? », 2e toucher fait
            if (cfg.chk) {
                boolean evt = "evt".equals(l.k);
                boolean arme = ThetaWidgetProvider.armee(ctx, ThetaWidgetProvider.cle(l.k, l.id, l.jour));
                Intent fait = new Intent();
                fait.putExtra("go", evt ? "masquer" : "fait");
                fait.putExtra("k", l.k);
                fait.putExtra("id", l.id);
                fait.putExtra("day", l.jour);
                fait.putExtra("t", l.texte.length() > 50 ? l.texte.substring(0, 50) + "…" : l.texte);
                rv.setViewVisibility(R.id.tw_chk, View.VISIBLE);
                rv.setTextViewText(R.id.tw_chk, arme ? "Sûr ?" : (evt ? "✕" : "✓"));
                rv.setTextViewTextSize(R.id.tw_chk, android.util.TypedValue.COMPLEX_UNIT_SP, arme ? 11 : 17);
                rv.setTextColor(R.id.tw_chk, arme ? 0xFF1A1200 : (evt ? cfg.discret() : 0xFF2DD4BF));
                rv.setInt(R.id.tw_chk, "setBackgroundResource", arme ? R.drawable.theta_widget_arme : 0);
                rv.setOnClickFillInIntent(R.id.tw_chk, fait);
            } else {
                rv.setViewVisibility(R.id.tw_chk, View.GONE);
            }
            return rv;
        }

        @Override public RemoteViews getLoadingView() { return null; }
        @Override public int getViewTypeCount() { return 2; }
        @Override public long getItemId(int pos) { return pos; }
        @Override public boolean hasStableIds() { return false; }
    }
}
