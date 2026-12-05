package fr.xaviergougaud.theta;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;

/** Activité invisible : un toucher sur le widget ouvre Thêta avec l'adresse
 *  fr.xaviergougaud.theta://widget/<go>?… (lue par natif.js, événement appUrlOpen).
 *  go = open (k=tache|rappel|evt, id, day), ajouter, dicter, reglages (id du widget) ;
 *  go = fait : n'ouvre pas Thêta, ajoute l'action à la file (ThetaWidgetProvider.cocher). */
public class ThetaWidgetActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent in = getIntent();
        String go = in == null ? null : in.getStringExtra("go");
        if ("fait".equals(go)) {
            // ✓ depuis le widget : noté dans la file, ligne retirée du widget ; Thêta l'enregistre à sa prochaine ouverture
            String k = in.getStringExtra("k"), id = in.getStringExtra("id"), day = in.getStringExtra("day");
            if (k != null && id != null && ThetaWidgetProvider.cocher(this, k, id, day)) Toast.makeText(getApplicationContext(), "✓ Fait", Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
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
