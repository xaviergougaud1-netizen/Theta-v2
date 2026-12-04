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
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginHandle;
import ee.forgr.capacitor.social.login.GoogleProvider;
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin;
import ee.forgr.capacitor.social.login.SocialLoginPlugin;

public class MainActivity extends BridgeActivity implements ModifiedMainActivityForSocialLoginPlugin {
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

print(f"Prêt : version {name} (code {code}), signature, icônes (fond #%02X%02X%02X)" % bg)
