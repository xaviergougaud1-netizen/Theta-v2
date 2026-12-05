package fr.xaviergougaud.theta;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/** Activité invisible : un toucher sur le widget ouvre Thêta avec l'adresse
 *  fr.xaviergougaud.theta://widget/<go>?… (lue par natif.js, événement appUrlOpen).
 *  go = open (k=tache|rappel|evt, id, day), ajouter, dicter, reglages (id du widget). */
public class ThetaWidgetActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent in = getIntent();
        String go = in == null ? null : in.getStringExtra("go");
        if (!"ajouter".equals(go) && !"dicter".equals(go) && !"reglages".equals(go)) go = "open";
        Uri.Builder u = new Uri.Builder().scheme("fr.xaviergougaud.theta").authority("widget").path("/" + go);
        if (in != null) {
            for (String c : new String[]{"k", "id", "day"}) {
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
