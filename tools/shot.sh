#!/bin/zsh
# Снимок страницы через Chrome без окна: shot.sh URL OUT.png [ширина] [высота] [ожидание мс]
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
W=${3:-1280}; H=${4:-720}; T=${5:-6000}
PROF=$(mktemp -d)
"$CH" --headless=new --disable-gpu-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars \
  --user-data-dir=$PROF --window-size=$W,$H --virtual-time-budget=$T --screenshot="$2" "$1" 2>/dev/null
rm -rf $PROF
ls -la "$2"
