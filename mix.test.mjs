// 組み合わせの決まりを、くじ引きをくり返して確かめる： node mix.test.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { ITEMS, pick, why, bad, fits, toneOf, colorRule, roll } = new Function(readFileSync('data.js', 'utf8') + readFileSync('mix.js', 'utf8') + ';return{ITEMS,pick,why,bad,fits,toneOf,colorRule,roll}')();
const by = Object.fromEntries(ITEMS.map(i => [i.sku, i])), all = Array(5).fill(true), none = new Map(), N = 1500;
const start = ['tb5249', 'tg9554', 'sp1835', 'sw2359', 'ss5018'].map(k => by[k]);
assert.equal(bad(start), 0, 'はじめの一式が決まりに合わない');
function run(random, likes, free = all, from = start) {
  let o = from; const out = [];
  for (let n = 0; n < N; n++) { const p = pick(random, o, free, likes); p.forEach((i, k) => free[k] ? random || assert.notEqual(i, o[k]) : assert.equal(i, o[k])); out.push(o = p) }
  return out;
}
const plain = run(false, none), rand = run(true, none);
assert(plain.every(o => bad(o) === 0), 'おすすめに、決まりに合わない組がある');
assert(rand.every(fits), 'ランダムが前の決まりとちがう');
assert(plain.every(o => !(o[0].form === 'fuwa' && o[1].form === 'fuwa')));
const kinds = new Set(plain.map(o => why(o).lines[0].match(/落ち着いた色どうし|柄は1つ|差し色に|そろえて|同じ系統|反対の色/)[0]));
assert.equal(kinds.size, 6, '出ない理由がある: ' + [...kinds]);
// 好み：茶のコートと茶のワンピースを入れた人には、茶と、その品が多く出る
const likes = new Map([['sm1312', 3], ['tg9554', 3], ['mk3285', 1]]), mine = run(false, likes);
const rate = (l, f) => l.filter(f).length / N, own = o => o.some(i => likes.has(i.sku)), cha = o => o.filter(i => i.tone === 'cha').length > 0;
assert(mine.every(o => bad(o) === 0)); assert(rate(mine, own) > rate(plain, own) * 1.5, '好みが効いていない');
assert(new Set(mine.map(o => o.map(i => i.sku).join())).size > N * .3, '同じ組ばかり出る');
// ラック：0から1まで戻らずに進み、最後は速さ0で止まる
const way = Array.from({ length: 201 }, (_, n) => roll(n / 200)); assert(way[0] === 0 && way[200] === 1 && roll(1.2) === 1 && way.every((y, n) => !n || y >= way[n - 1]) && way[200] - way[199] < 1e-3);
// 止めた2枚が決まりに合わないときも、止まらずに選ぶ
const fix = [by.sg8955, by.sj4598, ...start.slice(2)]; assert.equal(run(false, none, [false, false, true, true, true], fix).length, N);
console.log('OK', { 理由の種類: [...kinds], 好みの品が出る割合: [rate(plain, own), rate(mine, own)], 茶が入る割合: [rate(plain, cha), rate(mine, cha)], 組の数: new Set(plain.map(o => o.map(i => i.sku).join())).size });
plain.slice(0, 6).forEach(o => console.log(why(o).title, '｜', why(o).lines.join('。')));
