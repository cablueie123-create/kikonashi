/* 回して決める：組み合わせの決まり。data.js の ITEMS・TONES・SEASONS だけを使い、画面には触らない。確かめ方： node mix.test.mjs */
const POOL = [['上', i => i.cat === 'coat' || i.cat === 'tops'], ['下', i => i.cat === 'bottom' || i.cat === 'dress'], ['靴', i => i.cat === 'shoes'], ['小物', i => ['bag', 'hat', 'muf'].includes(i.cat)], ['仕上げ', i => i.cat === 'skin' || i.cat === 'make']];
const PLACE = { coat: '上着', tops: 'トップス', bottom: 'ボトムス', dress: 'ワンピース', shoes: '靴', bag: 'バッグ', hat: '帽子', muf: '小物' };
const OPP = { red: 'green', green: 'red', orange: 'blue', blue: 'orange' };
const any = a => a[Math.random() * a.length | 0];
// ラックの進み方（時間0〜1 → 道のり0〜1）：すっと動きだし、あとは長くゆるめて止まる
const roll = u => { const t = 1 - (1 - Math.min(1, u)) ** 1.7; return t * t * (3 - 2 * t) };
const toneOf = i => TONES[i.tone || i.color];
const accents = o => o.slice(0, 4).filter(i => toneOf(i).fam !== 'base');

// 3つの決まり。合えば理由の言葉、合わなければ null
function colorRule(o) {
  const a = accents(o), t = a.map(toneOf), names = [...new Set(t.map(x => x.ja))], fams = [...new Set(t.map(x => x.fam))];
  if (!a.length) return '落ち着いた色どうし';
  if (fams.includes('gara')) return a.length === 1 ? '柄は1つだけ、ほかは落ち着いた色' : null;
  if (a.length === 1) return `${PLACE[a[0].cat]}の${names[0]}だけを差し色に`;
  if (fams.length === 1) return names.length === 1 ? `色を${names[0]}でそろえて` : `${names[0]}と${names[1]}は同じ系統の色`;
  return a.length === 2 && OPP[fams[0]] === fams[1] ? `${names[0]}と${names[1]}は反対の色で引き立て合う` : null;
}
function formRule([a, b]) {
  if (a.form === 'fuwa') return b.form === 'fuwa' ? null : '上はふんわり、下は細身';
  return b.form === 'fuwa' ? '上はすっきり、下はゆったり' : '上も下もすっきり';
}
function seasonRule(o) {
  const s = o.slice(0, 4).map(i => i.season).filter(Boolean);
  return new Set(s).size > 1 ? null : s.length > 2 ? `${SEASONS[s[0]]}ものどうし` : '';
}
const knitDress = o => o[0].cat === 'tops' && o[1].cat === 'dress';
function finishOk(o) { const f = toneOf(o[4]).fam, a = accents(o).map(i => toneOf(i).fam).filter(x => x !== 'gara'); return f === 'base' || f === 'gara' || !a.length || a.includes(f) }
const bad = o => [colorRule(o), formRule(o), seasonRule(o)].filter(r => r === null).length + knitDress(o) + !finishOk(o);

// ランダム：目立つ色は1色まで、ニットのときはワンピースを出さない、だけ
const calm = ['cha', 'shiro', 'kuro'];
const fits = o => new Set(o.map(i => i.color).filter(c => !calm.includes(c))).size <= 1 && !knitDress(o);

// likes：品番 → 重み（クローゼット3、見た写真1）
function pick(random, old, free, likes) {
  const pools = POOL.map(p => ITEMS.filter(p[1])), draw = () => old.map((i, n) => free[n] ? any(pools[n]) : i), fresh = o => o.every((i, n) => !free[n] || i !== old[n]);
  let o;
  if (random) { for (let t = 0; t < 400; t++) { o = draw(); if (fits(o) && fresh(o)) break } return o }
  const tone = {}, fam = {}, cat = {}, add = (m, k, w) => { m[k] = (m[k] || 0) + w };
  for (const i of ITEMS) if (likes.has(i.sku)) { add(tone, i.tone || i.color, likes.get(i.sku)); add(fam, toneOf(i).fam, likes.get(i.sku)); add(cat, i.cat, likes.get(i.sku)) }
  delete fam.base;
  const mt = Math.max(1, ...Object.values(tone)), mf = Math.max(1, ...Object.values(fam)), mc = Math.max(1, ...Object.values(cat));
  const like = i => (likes.has(i.sku) ? 1.5 : 0) + (tone[i.tone || i.color] || 0) / mt + (fam[toneOf(i).fam] || 0) / mf + (cat[i.cat] || 0) / mc;
  // 決まりに合う組を300見つけて、好みにいちばん近いものを出す。止めた写真のせいで合う組がないときは、外れがいちばん少ないもの
  let top = -Infinity;
  for (let t = 0, ok = 0; t < 6000 && ok < 300; t++) {
    const c = draw(); if (!fresh(c)) continue;
    const b = bad(c); if (!b) ok++;
    const s = c.reduce((n, i) => n + like(i), 0) - b * 100 + Math.random() * 2;
    if (s > top) { top = s; o = c }
  }
  return o || draw();
}
function why(o) {
  const [a, b] = o.map(i => toneOf(i).ja);
  return { title: a === b ? `${a}のワントーン` : `${a}×${b}`, lines: [colorRule(o), knitDress(o) ? null : formRule(o), seasonRule(o)].filter(Boolean) };
}
