"""Prépare le projet Android généré par `npx cap add android` :
 - version (versionName = VERSION de index.html, versionCode = X*10000+Y*100+Z) ;
 - signature de la version release (clé donnée par des variables d'environnement) ;
 - icônes de l'appli (tirées de icon-512.png et icon-maskable-512.png).
Usage : python3 prepare-android.py   (depuis android-app/, après `cap add android`)"""
import os, re, sys
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
html = open(os.path.join(root, 'index.html'), encoding='utf-8').read()
m = re.search(r"const VERSION='(\d+)\.(\d+)\.(\d+)'", html)
if not m:
    sys.exit("VERSION introuvable dans index.html")
X, Y, Z = map(int, m.groups())
name, code = f"{X}.{Y}.{Z}", X * 10000 + Y * 100 + Z

gradle = os.path.join(here, 'android', 'app', 'build.gradle')
g = open(gradle, encoding='utf-8').read()
g, n1 = re.subn(r'versionCode\s+\d+', f'versionCode {code}', g, count=1)
g, n2 = re.subn(r'versionName\s+"[^"]*"', f'versionName "{name}"', g, count=1)
signing = '''    signingConfigs {
        release {
            storeFile file(System.getenv("KEYSTORE_FILE") ?: "release.keystore")
            storePassword System.getenv("KEYSTORE_PASS")
            keyAlias System.getenv("KEY_ALIAS")
            keyPassword System.getenv("KEY_PASS")
        }
    }
'''
if 'signingConfigs' not in g:
    g, n3 = re.subn(r'(\n    buildTypes \{)', '\n' + signing + r'\1', g, count=1)
else:
    n3 = 1
g, n4 = re.subn(r'(buildTypes \{\s*release \{)', r'\1\n            signingConfig signingConfigs.release', g, count=1)
if not (n1 and n2 and n3 and n4):
    sys.exit(f"build.gradle inattendu (versionCode {n1}, versionName {n2}, signing {n3}, release {n4})")
open(gradle, 'w', encoding='utf-8').write(g)

# Icônes
res = os.path.join(here, 'android', 'app', 'src', 'main', 'res')
std = Image.open(os.path.join(root, 'icon-512.png')).convert('RGBA')
mask = Image.open(os.path.join(root, 'icon-maskable-512.png')).convert('RGBA')
bg = mask.getpixel((4, 4))[:3]
for d, s, fg in [('mdpi', 48, 108), ('hdpi', 72, 162), ('xhdpi', 96, 216), ('xxhdpi', 144, 324), ('xxxhdpi', 192, 432)]:
    folder = os.path.join(res, f'mipmap-{d}')
    os.makedirs(folder, exist_ok=True)
    std.resize((s, s), Image.LANCZOS).save(os.path.join(folder, 'ic_launcher.png'))
    std.resize((s, s), Image.LANCZOS).save(os.path.join(folder, 'ic_launcher_round.png'))
    layer = Image.new('RGBA', (fg, fg), bg + (255,))
    inner = int(fg * 0.72)
    layer.paste(mask.resize((inner, inner), Image.LANCZOS), ((fg - inner) // 2,) * 2)
    layer.save(os.path.join(folder, 'ic_launcher_foreground.png'))
vals = os.path.join(res, 'values')
os.makedirs(vals, exist_ok=True)
open(os.path.join(vals, 'ic_launcher_background.xml'), 'w').write(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#%02X%02X%02X</color>\n</resources>\n' % bg)

# Permissions : sonneries à l'heure exacte (USE_EXACT_ALARM, accordée d'office dès Android 13 ;
# SCHEDULE_EXACT_ALARM pour Android 12)
mani = os.path.join(here, 'android', 'app', 'src', 'main', 'AndroidManifest.xml')
mx = open(mani, encoding='utf-8').read()
if 'USE_EXACT_ALARM' not in mx:
    perms = ('    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />\n'
             '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" android:maxSdkVersion="32" />\n')
    if '</manifest>' not in mx:
        sys.exit("AndroidManifest.xml inattendu")
    mx = mx.replace('</manifest>', perms + '</manifest>', 1)
# Le plugin de connexion embarque le SDK Facebook : on coupe son démarrage automatique et ses statistiques,
# et on retire l'identifiant publicitaire qu'il ajoute.
if 'com.facebook.sdk.AutoInitEnabled' not in mx:
    if 'xmlns:tools=' not in mx:
        mx = mx.replace('<manifest xmlns:android="http://schemas.android.com/apk/res/android"',
                        '<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools"', 1)
    fb = ('        <meta-data android:name="com.facebook.sdk.AutoInitEnabled" android:value="false" />\n'
          '        <meta-data android:name="com.facebook.sdk.AutoLogAppEventsEnabled" android:value="false" />\n'
          '        <meta-data android:name="com.facebook.sdk.AdvertiserIDCollectionEnabled" android:value="false" />\n')
    if '</application>' not in mx or 'xmlns:tools=' not in mx:
        sys.exit("AndroidManifest.xml inattendu (Facebook)")
    mx = mx.replace('</application>', fb + '    </application>', 1)
    mx = mx.replace('</manifest>', '    <uses-permission android:name="com.google.android.gms.permission.AD_ID" tools:node="remove" />\n</manifest>', 1)
open(mani, 'w', encoding='utf-8').write(mx)


# « Partager vers Thêta » : Android propose Thêta pour les textes, liens et images
mx = open(mani, encoding='utf-8').read()
if 'android.intent.action.SEND' not in mx:
    filt = ''.join('            <intent-filter>\n'
                   f'                <action android:name="android.intent.action.{a}" />\n'
                   '                <category android:name="android.intent.category.DEFAULT" />\n'
                   f'                <data android:mimeType="{m}" />\n'
                   '            </intent-filter>\n' for a, m in [('SEND', 'text/*'), ('SEND', 'image/*'), ('SEND_MULTIPLE', 'image/*')])
    if mx.count('</activity>') < 1:
        sys.exit("AndroidManifest.xml inattendu (partage)")
    mx = mx.replace('</activity>', filt + '        </activity>', 1)
    open(mani, 'w', encoding='utf-8').write(mx)
# Le plugin de partage prévient Thêta avant qu'elle soit prête quand elle est lancée par un partage :
# on lui demande de garder le partage jusqu'à ce que Thêta l'écoute.
stj = os.path.join(here, 'node_modules', '@capgo', 'capacitor-share-target', 'android', 'src', 'main', 'java', 'app', 'capgo', 'sharetarget', 'CapacitorShareTargetPlugin.java')
sj = open(stj, encoding='utf-8').read()
if 'notifyListeners("shareReceived", shareData, true)' not in sj:
    if sj.count('notifyListeners("shareReceived", shareData)') != 1:
        sys.exit("CapacitorShareTargetPlugin.java inattendu")
    open(stj, 'w', encoding='utf-8').write(sj.replace('notifyListeners("shareReceived", shareData)', 'notifyListeners("shareReceived", shareData, true)'))

# Petite icône de notification : un Θ blanc sur fond transparent
from PIL import ImageDraw
for d, s in [('mdpi', 24), ('hdpi', 36), ('xhdpi', 48), ('xxhdpi', 72), ('xxxhdpi', 96)]:
    k = 8
    im = Image.new('RGBA', (s * k, s * k), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    w = int(s * k * 0.11)
    dr.ellipse([s * k * 0.08, s * k * 0.08, s * k * 0.92, s * k * 0.92], outline=(255, 255, 255, 255), width=w)
    dr.rectangle([s * k * 0.28, s * k * 0.5 - w / 2, s * k * 0.72, s * k * 0.5 + w / 2], fill=(255, 255, 255, 255))
    folder = os.path.join(res, f'drawable-{d}')
    os.makedirs(folder, exist_ok=True)
    im.resize((s, s), Image.LANCZOS).save(os.path.join(folder, 'ic_stat_theta.png'))


# Connexion Google native (plugin SocialLogin) : MainActivity doit transmettre la réponse de Google au plugin
ma = os.path.join(here, 'android', 'app', 'src', 'main', 'java', 'fr', 'xaviergougaud', 'theta', 'MainActivity.java')
if not os.path.exists(ma):
    sys.exit("MainActivity.java introuvable")
open(ma, 'w', encoding='utf-8').write("""package fr.xaviergougaud.theta;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginHandle;
import ee.forgr.capacitor.social.login.GoogleProvider;
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin;
import ee.forgr.capacitor.social.login.SocialLoginPlugin;

public class MainActivity extends BridgeActivity implements ModifiedMainActivityForSocialLoginPlugin {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ThetaWidgetPlugin.class);
        registerPlugin(ThetaEcranPlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) ThetaEcranPlugin.appliquer(this);
    }

    @Override
    public void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode >= GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MIN && requestCode < GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MAX) {
            PluginHandle h = getBridge().getPlugin("SocialLogin");
            if (h == null) return;
            Plugin p = h.getInstance();
            if (p instanceof SocialLoginPlugin) ((SocialLoginPlugin) p).handleGoogleLoginIntent(requestCode, data);
        }
    }

    @Override
    public void IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() {}
}
""")


# Icônes des raccourcis (appui long sur l'icône) : pastille verte, pictogramme blanc
K = 4; Z = 192 * K
def pastille(nom, dessin):
    im = Image.new('RGBA', (Z, Z), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    dr.ellipse([0, 0, Z - 1, Z - 1], fill=(15, 118, 110, 255)); dessin(dr)
    folder = os.path.join(res, 'drawable-nodpi'); os.makedirs(folder, exist_ok=True)
    im.resize((192, 192), Image.LANCZOS).save(os.path.join(folder, nom + '.png'))
B = (255, 255, 255, 255); w = 14 * K
def micro(dr):
    dr.rounded_rectangle([76 * K, 40 * K, 116 * K, 112 * K], radius=20 * K, fill=B)
    dr.arc([58 * K, 70 * K, 134 * K, 136 * K], 0, 180, fill=B, width=w)
    dr.rectangle([89 * K, 134 * K, 103 * K, 156 * K], fill=B)
def coche(dr):
    dr.line([(54 * K, 98 * K), (84 * K, 128 * K), (140 * K, 66 * K)], fill=B, width=18 * K, joint='curve')
def plus(dr):
    dr.rectangle([86 * K, 50 * K, 106 * K, 142 * K], fill=B); dr.rectangle([50 * K, 86 * K, 142 * K, 106 * K], fill=B)
pastille('ic_sc_dicter', micro); pastille('ic_sc_tache', coche); pastille('ic_sc_ajouter', plus)

# Widget « Thêta · Aujourd'hui » (v3.50) : code et ressources dans native/, déclarations dans le manifeste
import shutil
nat = os.path.join(here, 'native')
main = os.path.join(here, 'android', 'app', 'src', 'main')
for sous in ('java', 'res'):
    src = os.path.join(nat, sous)
    if not os.path.isdir(src):
        sys.exit(f"native/{sous} introuvable")
    shutil.copytree(src, os.path.join(main, sous), dirs_exist_ok=True)
mx = open(mani, encoding='utf-8').read()
if 'ThetaWidgetProvider' not in mx:
    decl = ('        <receiver android:name=".ThetaWidgetProvider" android:exported="true" android:label="@string/theta_widget_label">\n'
            '            <intent-filter>\n'
            '                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />\n'
            '                <action android:name="android.intent.action.TIME_SET" />\n'
            '                <action android:name="android.intent.action.TIMEZONE_CHANGED" />\n'
            '            </intent-filter>\n'
            '            <meta-data android:name="android.appwidget.provider" android:resource="@xml/theta_widget_info" />\n'
            '        </receiver>\n'
            '        <service android:name=".ThetaWidgetService" android:permission="android.permission.BIND_REMOTEVIEWS" android:exported="false" />\n'
            '        <activity android:name=".ThetaWidgetActivity" android:theme="@android:style/Theme.NoDisplay" android:exported="false"\n'
            '            android:excludeFromRecents="true" android:noHistory="true" android:taskAffinity="" />\n'
            '        <activity android:name=".ThetaWidgetConfig" android:theme="@android:style/Theme.NoDisplay" android:exported="true"\n'
            '            android:excludeFromRecents="true" android:noHistory="true" android:taskAffinity="">\n'
            '            <intent-filter>\n'
            '                <action android:name="android.appwidget.action.APPWIDGET_CONFIGURE" />\n'
            '            </intent-filter>\n'
            '        </activity>\n')
    if mx.count('</application>') != 1:
        sys.exit("AndroidManifest.xml inattendu (widget)")
    mx = mx.replace('</application>', decl + '    </application>', 1)
    open(mani, 'w', encoding='utf-8').write(mx)

print(f"Prêt : version {name} (code {code}), signature, widget, icônes (fond #%02X%02X%02X)" % bg)
