package fr.xaviergougaud.theta;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Grille horaire du widget (v3.59) : une case par créneau (30 ou 60 min) entre le début et la fin de journée.
 *  Logique pure (aucune classe Android) : testable sur un ordinateur. */
public class ThetaWidgetGrille {

    /** Une ligne de la grille : créneau libre (toucher = nouvel événement à cette heure), début ou suite d'un bloc, ou ligne « Journée ». */
    public static class Case {
        public boolean libre, journee, suite, maint;
        public String h = "", texte = "", start = "", k = "", id = "";
        public int couleur;
    }

    static class Bloc {
        int s, e; String titre, k, id; int couleur;
    }

    static final int BLEU = 0xFF60A5FA, VERT = 0xFF2DD4BF, ORANGE = 0xFFF59E0B;

    public static int min(String hm, int def) {
        if (hm == null || hm.length() < 4) return def;
        try {
            int i = hm.indexOf(':');
            if (i < 1) return def;
            int h = Integer.parseInt(hm.substring(0, i).trim()), m = Integer.parseInt(hm.substring(i + 1).trim());
            if (h < 0 || h > 24 || m < 0 || m > 59) return def;
            return h * 60 + m;
        } catch (Exception e) { return def; }
    }

    public static String hm(int m) {
        m = Math.max(0, Math.min(1439, m));
        return String.format(java.util.Locale.FRANCE, "%02d:%02d", m / 60, m % 60);
    }

    /** parts : parties choisies (evts, taches, rappels) ; retires : lignes masquées (clé k|id|jour) ; maintenant : minutes depuis minuit si c'est aujourd'hui, sinon -1. */
    public static List<Case> construire(JSONObject d, String j, List<String> parts, int pas, Set<String> retires, int maintenant) {
        List<Case> out = new ArrayList<>();
        if (d == null) return out;
        JSONObject days = d.optJSONObject("days");
        JSONObject jour = days == null ? null : days.optJSONObject(j);
        if (jour == null) return out;
        pas = pas == 60 ? 60 : 30;
        JSONObject g = d.optJSONObject("grille");
        int deb = min(g == null ? null : g.optString("d"), 8 * 60), fin = min(g == null ? null : g.optString("f"), 20 * 60);
        if (fin <= deb) { deb = 8 * 60; fin = 20 * 60; }

        List<Bloc> blocs = new ArrayList<>();
        List<String> sans = new ArrayList<>();
        String[][] sources = {{"evts", "evt"}, {"taches", "tache"}, {"rappels", "rappel"}};
        int[] couleurs = {BLEU, VERT, ORANGE};
        for (int n = 0; n < sources.length; n++) {
            if (!parts.contains(sources[n][0])) continue;
            JSONArray a = jour.optJSONArray(sources[n][0]);
            if (a == null) continue;
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.optJSONObject(i);
                if (o == null) continue;
                String k = o.optString("k"), id = o.optString("id");
                if (retires != null && retires.contains(ThetaWidgetProvider.cle(k, id, j))) continue;
                String h = o.optString("h", "");
                int s = min(h, -1);
                if (s < 0) { if (n == 0) sans.add(o.optString("t", "")); continue; }
                int e = min(o.optString("fin", ""), -1);
                if (e <= s) e = s + (n == 2 ? 15 : 30);
                Bloc b = new Bloc();
                b.s = s; b.e = Math.min(1440, e); b.titre = (n == 2 ? "🔔 " : "") + o.optString("t", ""); b.k = k; b.id = id; b.couleur = couleurs[n];
                blocs.add(b);
            }
        }
        Collections.sort(blocs, new Comparator<Bloc>() {
            @Override public int compare(Bloc x, Bloc y) { return x.s != y.s ? Integer.compare(x.s, y.s) : Integer.compare(y.e, x.e); }
        });
        for (Bloc b : blocs) {
            deb = Math.min(deb, b.s / pas * pas);
            fin = Math.max(fin, (b.e + pas - 1) / pas * pas);
        }
        deb = Math.max(0, deb); fin = Math.min(1440, fin);

        if (!sans.isEmpty()) {
            Case c = new Case();
            c.journee = true; c.couleur = BLEU;
            StringBuilder sb = new StringBuilder("Journée : ");
            for (int i = 0; i < sans.size() && i < 4; i++) sb.append(i > 0 ? ", " : "").append(sans.get(i));
            if (sans.size() > 4) sb.append(" +").append(sans.size() - 4);
            c.texte = sb.toString();
            out.add(c);
        }
        for (int t = deb; t < fin; t += pas) {
            int fint = t + pas;
            List<Bloc> ici = new ArrayList<>();
            for (Bloc b : blocs) if (b.s < fint && b.e > t) ici.add(b);
            Case c = new Case();
            c.maint = maintenant >= t && maintenant < fint;
            if (pas >= 60 || t % 60 == 0) c.h = hm(t);
            if (ici.isEmpty()) {
                c.libre = true; c.start = hm(t);
            } else {
                Bloc p = ici.get(0);
                c.k = p.k; c.id = p.id; c.couleur = p.couleur;
                if (p.s >= t) {
                    c.texte = hm(p.s) + " " + p.titre + (ici.size() > 1 ? "  +" + (ici.size() - 1) : "");
                } else {
                    c.suite = true;
                    c.texte = ici.size() > 1 ? "+" + (ici.size() - 1) : "";
                }
            }
            out.add(c);
        }
        return out;
    }

    /** Index de la ligne à montrer en haut : celle de l'heure actuelle, une case plus haut ; 0 si rien. */
    public static int versMaintenant(List<Case> l) {
        for (int i = 0; i < l.size(); i++) if (l.get(i).maint) return Math.max(0, i - 1);
        return 0;
    }
}
