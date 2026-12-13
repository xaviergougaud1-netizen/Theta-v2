package fr.xaviergougaud.theta;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/** Activité invisible : un toucher sur le widget ouvre Thêta avec l'adresse
 *  fr.xaviergougaud.theta://widget/<go>?… (lue par natif.js, événement appUrlOpen).
 *  go = open (k=tache|rappel|evt, id, day), ajouter, dicter, reglages (id du widget) ;
 *  go = fait / masquer / annuler : n'ouvrent pas Thêta (deux touchers, puis « Annuler » : voir ThetaWidgetProvider). */
public class ThetaWidgetActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent in = getIntent();
        String go = in == null ? null : in.getStringExtra("go");
        if ("fait".equals(go) || "masquer".equals(go)) {
            // ✓ / ✕ : 1er toucher « Sûr ? » (4 s), 2e toucher : la ligne disparaît, « Annuler » 6 s ;
            // les ✓ sont enregistrés par Thêta à sa prochaine ouverture
            String k = in.getStringExtra("k"), id = in.getStringExtra("id"), day = in.getStringExtra("day"), t = in.getStringExtra("t");
            if (k != null && id != null) {
                if (ThetaWidgetProvider.armee(this, ThetaWidgetProvider.cle(k, id, day))) ThetaWidgetProvider.confirmer(this, k, id, day, t);
                else ThetaWidgetProvider.armer(this, k, id, day);
            }
            finish();
            return;
        }
        if ("annuler".equals(go)) {
            ThetaWidgetProvider.annuler(this);
            finish();
            return;
        }
        if (!"ajouter".equals(go) && !"dicter".equals(go) && !"evenement".equals(go) && !"reglages".equals(go)) go = "open";
        Uri.Builder u = new Uri.Builder().scheme("fr.xaviergougaud.theta").authority("widget").path("/" + go);
        if (in != null) {
            for (String c : new String[]{"k", "id", "day", "start"}) {
                String v = in.getStringExtra(c);
                if (v != null && v.length() > 0) u.appendQueryParameter(c, v);
            }
        }
        Intent i = new Intent(this, MainActivity.class);
        i.setAction(Intent.ACTION_VIEW);
        i.setData(u.build());
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(i);
        finish();
    }
}
