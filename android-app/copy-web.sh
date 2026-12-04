#!/bin/sh
# Copie la version web de Thêta dans android-app/www (webDir de Capacitor).
set -e
cd "$(dirname "$0")"
rm -rf www && mkdir www
cp ../index.html ../natif.js ../manifest.json ../icon-192.png ../icon-512.png ../icon-maskable-512.png ../apple-touch-icon.png www/
echo "www prêt : $(ls www | wc -l) fichiers"
