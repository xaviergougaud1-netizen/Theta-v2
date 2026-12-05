package fr.xaviergougaud.theta;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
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
        return new Lignes(getApplicationContext());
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

    /** Construit la liste du jour à partir du JSON (fonction séparée : lisible et testable). */
    static List<Ligne> construire(JSONObject d, String j) {
        List<Ligne> out = new ArrayList<>();
        if (d == null) return out;
        JSONObject days = d.optJSONObject("days");
        JSONObject jour = days == null ? null : days.optJSONObject(j);
        if (jour == null) return out;
        for (String[] p : PARTIES) {
            JSONArray a = jour.optJSONArray(p[0]);
            if (a == null || a.length() == 0) continue;
            Ligne s = new Ligne();
            s.sec = true; s.texte = p[1] + " · " + a.length();
            out.add(s);
            int c = Color.parseColor(p[2]);
            for (int i = 0; i < a.length() && i < 40; i++) {
                JSONObject o = a.optJSONObject(i);
                if (o == null) continue;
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
        List<Ligne> lignes = new ArrayList<>();

        Lignes(Context ctx) { this.ctx = ctx; }

        @Override public void onCreate() {}
        @Override public void onDestroy() { lignes.clear(); }

        @Override
        public void onDataSetChanged() {
            lignes = construire(ThetaWidgetProvider.donnees(ctx), ThetaWidgetProvider.jour());
        }

        @Override public int getCount() { return lignes.size(); }

        @Override
        public RemoteViews getViewAt(int pos) {
            if (pos < 0 || pos >= lignes.size()) return null;
            Ligne l = lignes.get(pos);
            if (l.sec) {
                RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.theta_widget_sec);
                rv.setTextViewText(R.id.tw_sec, l.texte);
                return rv;
            }
            RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.theta_widget_row);
            rv.setTextColor(R.id.tw_dot, l.couleur);
            rv.setTextViewText(R.id.tw_h, l.h);
            rv.setTextViewText(R.id.tw_t, l.texte);
            Intent fill = new Intent();
            fill.putExtra("k", l.k);
            fill.putExtra("id", l.id);
            fill.putExtra("day", l.jour);
            rv.setOnClickFillInIntent(R.id.tw_row, fill);
            return rv;
        }

        @Override public RemoteViews getLoadingView() { return null; }
        @Override public int getViewTypeCount() { return 2; }
        @Override public long getItemId(int pos) { return pos; }
        @Override public boolean hasStableIds() { return false; }
    }
}
