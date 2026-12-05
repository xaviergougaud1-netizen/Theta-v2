package fr.xaviergougaud.theta;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/** Activité invisible : un toucher sur le widget ouvre Thêta avec l'adresse
 *  fr.xaviergougaud.theta://widget/open?k=tache|rappel|evt&id=…&day=… (lue par natif.js, événement appUrlOpen). */
public class ThetaWidgetActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent in = getIntent();
        Uri.Builder u = new Uri.Builder().scheme("fr.xaviergougaud.theta").authority("widget").path("/open");
        if (in != null) {
            for (String c : new String[]{"k", "id", "day"}) {
                String v = in.getStringExtra(c);
                if (v != null && v.length() > 0) u.appendQueryParameter(c, v);
            }
        }
        Intent go = new Intent(this, MainActivity.class);
        go.setAction(Intent.ACTION_VIEW);
        go.setData(u.build());
        go.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(go);
        finish();
    }
}
