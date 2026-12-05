package fr.xaviergougaud.theta;

import android.content.Context;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Plugin « ThetaWidget » : natif.js lui donne les données du widget (JSON des 7 prochains jours). */
@CapacitorPlugin(name = "ThetaWidget")
public class ThetaWidgetPlugin extends Plugin {

    @PluginMethod
    public void setData(PluginCall call) {
        String json = call.getString("json");
        if (json == null) { call.reject("json manquant"); return; }
        Context ctx = getContext();
        ctx.getSharedPreferences(ThetaWidgetProvider.PREFS, Context.MODE_PRIVATE).edit().putString("data", json).apply();
        int n = ThetaWidgetProvider.updateAll(ctx);
        JSObject r = new JSObject();
        r.put("widgets", n);
        call.resolve(r);
    }

    @PluginMethod
    public void getWidgetIds(PluginCall call) {
        JSObject r = new JSObject();
        r.put("widgets", ThetaWidgetProvider.ids(getContext()).length);
        call.resolve(r);
    }
}
