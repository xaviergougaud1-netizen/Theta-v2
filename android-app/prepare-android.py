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
print(f"Prêt : version {name} (code {code}), signature, icônes (fond #%02X%02X%02X)" % bg)
