#!/bin/zsh
# Картинки для «Книги питомцев» (web/book/): по листу на яйцо + Админ Пэт + список видов.
# Нужен локальный сервер: cd web && python3 -m http.server 8823 --bind 127.0.0.1
# Запускать заново, если поменялись питомцы (книга сама заметит несовпадение и нарисует такие яйца на месте).
set -e
HERE=${0:A:h:h}; cd $HERE
NODE=~/CODE/tools/node/bin/node
mkdir -p web/book
PLAN=$($NODE -e "
import('./web/js/data.js').then(D=>{
 const st=[{go:'http://127.0.0.1:8823/_poster.html'},{until:'window.__ready',max:120},{js:'adminImg()',save:'web/book/admin.webp'},{js:'bookList()',save:'web/book/list.json'}];
 D.BIOMES.forEach((B,b)=>st.push({js:'sprite('+b+')',save:'web/book/e'+b+'.webp'}));
 console.log(JSON.stringify({w:800,h:600,steps:st}));
})")
$NODE tools/cdp.mjs "$PLAN"
du -sh web/book
