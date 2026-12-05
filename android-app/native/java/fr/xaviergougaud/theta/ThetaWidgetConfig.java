package fr.xaviergougaud.theta;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/** Configuration du widget (appui long › ✏️ sur Android 12+, ou à la pose avant Android 12) :
 *  accepte tout de suite, puis ouvre Thêta sur les réglages de ce widget (widget/reglages?id=N). */
public class ThetaWidgetConfig extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent in = getIntent();
        int id = in == null ? AppWidgetManager.INVALID_APPWIDGET_ID : in.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        Intent res = new Intent();
        res.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        setResult(RESULT_OK, res);
        if (id != AppWidgetManager.INVALID_APPWIDGET_ID) {
            ThetaWidgetProvider.updateAll(this);
            Uri u = new Uri.Builder().scheme("fr.xaviergougaud.theta").authority("widget").path("/reglages")
                .appendQueryParameter("id", String.valueOf(id)).build();
            Intent go = new Intent(this, MainActivity.class);
            go.setAction(Intent.ACTION_VIEW);
            go.setData(u);
            go.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(go);
        }
        finish();
    }
}
