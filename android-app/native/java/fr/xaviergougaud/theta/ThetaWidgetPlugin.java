package fr.xaviergougaud.theta;

import android.content.Context;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Plugin « ThetaWidget » : natif.js lui donne les données (7 jours) et les réglages des widgets. */
@CapacitorPlugin(name = "ThetaWidget")
public class ThetaWidgetPlugin extends Plugin {

    private void ecrire(PluginCall call, String cle) {
        String json = call.getString("json");
        if (json == null) { call.reject("json manquant"); return; }
        Context ctx = getContext();
        ctx.getSharedPreferences(ThetaWidgetProvider.PREFS, Context.MODE_PRIVATE).edit().putString(cle, json).apply();
        int n = ThetaWidgetProvider.updateAll(ctx);
        JSObject r = new JSObject();
        r.put("widgets", n);
        call.resolve(r);
    }

    @PluginMethod
    public void setData(PluginCall call) { ecrire(call, "data"); }

    @PluginMethod
    public void setConfigs(PluginCall call) { ecrire(call, "configs"); }

    /** Les ✓ faits dans le widget depuis la dernière fois (la file est vidée). */
    @PluginMethod
    public void takeActions(PluginCall call) {
        JSObject r = new JSObject();
        r.put("actions", ThetaWidgetProvider.prendre(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void getWidgetIds(PluginCall call) {
        int[] ids = ThetaWidgetProvider.ids(getContext());
        JSArray a = new JSArray();
        for (int id : ids) a.put(id);
        JSObject r = new JSObject();
        r.put("widgets", ids.length);
        r.put("ids", a);
        call.resolve(r);
    }
}
