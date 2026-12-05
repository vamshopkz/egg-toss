// Модель игрока: бегает, бросает, покупает. Показывает, когда какая прокачка куплена.
import * as D from '../web/js/data.js';
let seed = 12345; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const st = { coins: 0, S: 0, pen: 0, tm: 0, pets: [] };
const log = []; let t = 0, best = 0;
const inc = () => st.pets.reduce((a, p) => a + D.petIncome(p), 0);
while (t < 3600 * 12 && (st.pen < D.PEN_MAX || st.tm < D.TM_MAX)) {
  // бег 18 с
  for (let k = 0; k < 18; k++) { st.S += D.tmGain(st.tm) * 0.85; st.coins += inc(); t++; }
  // бросок + вылупление 12 с
  const p = 0.6 + rnd() * 0.4, h = D.maxHeight(st.S) * p, b = D.biomeAt(h);
  const pet = { b, i: D.rollPet(rnd), r: D.rarityOf(D.rollNumber(b, rnd)) };
  if (pet.r === 4) pet.i = -1;
  for (let k = 0; k < 12; k++) { st.coins += inc(); t++; }
  if (st.pets.length < D.penCap(st.pen)) st.pets.push(pet);
  else { let w = 0; st.pets.forEach((q, j) => { if (D.petIncome(q) < D.petIncome(st.pets[w])) w = j; }); if (D.petIncome(pet) > D.petIncome(st.pets[w])) st.pets[w] = pet; }
  if (b > best) { best = b; log.push(`${(t/60).toFixed(1)} мин  яйцо ${D.BIOMES[b].name} (высота ${Math.round(h)})`); }
  for (;;) {
    const cp = st.pen < D.PEN_MAX ? D.PEN_COST[st.pen] : Infinity, ct = st.tm < D.TM_MAX ? D.TM_COST[st.tm] : Infinity;
    const c = Math.min(cp, ct); if (st.coins < c) break;
    st.coins -= c; if (c === cp) { st.pen++; log.push(`${(t/60).toFixed(1)} мин  ЗАГОН ${st.pen} (${D.fmt(cp)})  доход ${D.fmt(inc())}/с`); } else { st.tm++; log.push(`${(t/60).toFixed(1)} мин  дорожка ${st.tm} (${D.fmt(ct)})  сила ${D.fmt(st.S)}`); }
  }
}
console.log(log.join('\n'));
console.log('конец', (t/3600).toFixed(2), 'ч', 'загон', st.pen, 'дорожка', st.tm, 'сила', D.fmt(st.S), 'доход', D.fmt(inc()));
