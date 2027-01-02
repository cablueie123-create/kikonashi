// items.json から index.html と data.js を作る： node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const items = JSON.parse(readFileSync('items.json', 'utf8'));
const CATS = [
  ['coat', 'コート・ジャケット', 'COAT'],
  ['tops', 'ニット・トップス', 'KNIT'],
  ['bottom', 'スカート・パンツ', 'SKIRT'],
  ['dress', 'ワンピース', 'DRESS'],
  ['bag', 'バッグ', 'BAG'],
  ['shoes', '靴', 'SHOES'],
  ['acc', 'アクセサリー', 'JEWELRY'],
  ['hat', '帽子', 'HAT'],
  ['muf', 'マフラー・手袋', 'SCARF'],
  ['watch', '時計', 'WATCH'],
  ['skin', 'スキンケア', 'SKINCARE'],
  ['make', 'メイク', 'MAKEUP'],
];
// 色：[記号, 日本語, 英語, 布の色, 文字の色]
const COLORS = [
  ['cha', 'ベージュ・茶', 'Beige', '#D8C3A5', '#1A1A1A'],
  ['aka', '赤・オレンジ', 'Red', '#A63A2B', '#FFF'],
  ['pink', 'ピンク', 'Pink', '#E2B4B0', '#1A1A1A'],
  ['ki', '黄色', 'Yellow', '#DDB64A', '#1A1A1A'],
  ['midori', '緑', 'Green', '#5E6351', '#FFF'],
  ['ao', '青', 'Blue', '#2F4B75', '#FFF'],
  ['shiro', '白・シルバー', 'White', '#FFFFFF', '#1A1A1A'],
  ['kuro', '黒・グレー', 'Black', '#1A1A1A', '#FFF'],
  ['gara', '柄', 'Pattern', '#B86B53', '#FFF'],
];
const SITE = 'https://cablueie123-create.github.io/kikonashi/';
// 組み合わせの決まりで使う、こまかい色：記号: [日本語, 仲間, 布の色]。仲間は base＝合わせやすい色、gara＝柄
const TONES = {
  kuro: ['黒', 'base', '#1A1A1A'], gray: ['グレー', 'base', '#8A8C8F'], silver: ['シルバー', 'base', '#CDD0D3'], shiro: ['白', 'base', '#FFFFFF'], ivory: ['アイボリー', 'base', '#F1EBDD'],
  greige: ['グレージュ', 'base', '#B9B2A0'], beige: ['ベージュ', 'base', '#D8C3A5'], camel: ['キャメル', 'base', '#B5803F'], cha: ['茶', 'base', '#7B4B35'], koge: ['こげ茶', 'base', '#3B2A25'], navy: ['紺', 'base', '#1F2B47'], denim: ['デニム', 'base', '#6F93AE'],
  aka: ['赤', 'red', '#C8202B'], renga: ['れんが色', 'red', '#8A3F33'], wine: ['ワインレッド', 'red', '#6B1F33'], pink: ['ピンク', 'red', '#E9A9AE'], rose: ['くすみピンク', 'red', '#B98A80'],
  orange: ['オレンジ', 'orange', '#F0642A'], ki: ['黄', 'yellow', '#DDB64A'], mustard: ['マスタード', 'yellow', '#C7AE2E'],
  midori: ['緑', 'green', '#1F7A45'], mint: ['ミント', 'green', '#BFDCCB'], khaki: ['カーキ', 'base', '#4A4F35'],
  ao: ['青', 'blue', '#3A4F96'], mizu: ['水色', 'blue', '#A9C6E6'], gara: ['柄', 'gara', 'repeating-linear-gradient(45deg,#B86B53 0 4px,#F5F2EB 4px 7px,#5E6351 7px 11px)'],
};
const SEASONS = { haru: '春', natsu: '夏', aki: '秋', fuyu: '冬' };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// 楽天の決まり：公式の「商品リンク」のHTMLを、1文字も変えずに載せる。別のものが混ざったら止める。
assert(items.length, 'items.json が空です');
for (const { sku, cat, color, brand, name, img, txt, tone, form, season } of items) {
  assert(CATS.some(c => c[0] === cat), `種類がちがう: ${sku}`);
  assert(COLORS.some(c => c[0] === color), `色がちがう: ${sku}`);
  assert(brand && name, `店名か商品名がない: ${sku}`);
  assert(TONES[tone || color], `こまかい色がちがう: ${sku}`);
  assert(tone || ['skin', 'make', 'acc', 'watch'].includes(cat), `こまかい色（tone）がない: ${sku}`);
  assert(['coat', 'tops', 'bottom', 'dress'].includes(cat) ? ['fuwa', 'hoso'].includes(form) : !form, `形（form）がちがう: ${sku}`);
  assert(!season || SEASONS[season], `季節がちがう: ${sku}`);
  for (const h of [img[240], img[300], img[400], txt]) {
    assert(/^<a href="https:\/\/hb\.afl\.rakuten\.co\.jp\/[^"]+"[^>]*>/.test(h), `公式リンクでない: ${sku}`);
    assert(!/<script|\son\w+=/i.test(h) && h.match(/<a\s/g).length === 1 && h.endsWith('</a>'), `余計なものがある: ${sku}`);
  }
  for (const s of [240, 300, 400]) assert(/<img src="https:\/\/hbb\.afl\.rakuten\.co\.jp\//.test(img[s]) && img[s].includes(`s=${s}x${s}`), `写真の大きさがちがう: ${sku}`);
}
assert.equal(new Set(items.map(i => i.sku)).size, items.length, '同じ品が2つある');

// 種類がかたよらないように、全部の種類を順番に1点ずつ並べる
const byCat = CATS.map(c => items.filter(i => i.cat === c[0]));
const mixed = Array.from({ length: Math.max(...byCat.map(l => l.length)) }, (_, n) => byCat.map(l => l[n]).filter(Boolean)).flat();
assert.equal(mixed.length, items.length);

const data = `const ITEMS=${JSON.stringify(mixed.map(({ sku, cat, color, tone, form, season, brand, name, img, txt }) => ({ sku, cat, color, tone, form, season, brand, name, img, txt })))};\nconst COLORS=${JSON.stringify(COLORS)};\nconst TONES=${JSON.stringify(Object.fromEntries(Object.entries(TONES).map(([k, [ja, fam, bg]]) => [k, { ja, fam, bg }])))};\nconst SEASONS=${JSON.stringify(SEASONS)};\n`.replace(/<\/script/gi, '<\\/script');
writeFileSync('data.js', data);
const v = f => createHash('sha256').update(f === 'data.js' ? data : readFileSync(f)).digest('hex').slice(0, 8);

const HANGER = '<path d="M50 20c0-5 7-5.500 7-10.500C57 5 53.600 2 50 2s-7 3-7 7M50 20v5L6 47.500c-4 2-2.700 6.500 1.500 6.500h85c4.200 0 5.500-4.500 1.500-6.500L50 25" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>';
const hanger = (c = '') => `<svg class="hg ${c}" viewBox="0 0 100 58" aria-hidden="true">${HANGER}</svg>`;
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500S3.500 15.500 3.500 9.300C3.500 6.500 5.600 4.500 8 4.500c1.800 0 3.200 1 4 2.500.8-1.500 2.200-2.500 4-2.500 2.400 0 4.500 2 4.500 4.800 0 6.200-8.500 11.200-8.500 11.200Z"/></svg>';
const letters = s => [...s].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
const count = id => items.filter(i => i.cat === id).length;

// 写真は app.js が近づいたときに入れる。文字のリンクは最初から入れておく。
const card = i => `<li class="card" data-sku="${i.sku}" data-cat="${i.cat}">
<div class="hung">${hanger()}<div class="ph" role="group" aria-label="${esc(i.name)}の写真"></div></div>
<div class="cap"><p><b>${esc(i.brand)}</b>${i.txt}</p><button class="like" type="button" aria-pressed="false" aria-label="${esc(i.name)}をクローゼットに入れる">${HEART}</button></div>
</li>`;

const head = (id, en, ja, note, more = '') => `<div class="head"><h2 id="h-${id}" class="split"><span class="en" aria-hidden="true">${letters(en)}</span><span class="ja">${ja}</span></h2><div class="side"><p>${note}</p>${more}</div></div>`;
const words = CATS.map(c => c[2]);
const belt = `<span>${words.map(w => `<i>${w}</i>`).join(hanger())}${hanger()}</span>`;

writeFileSync('index.html', `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>KIKONASHI 着こなし｜大人のための着こなしメディア</title>
<meta name="description" content="レディースの服・バッグ・靴・アクセサリー・帽子・時計と、スキンケア・メイクの品を、写真からえらぶサイト。">
<meta name="theme-color" content="#1A1A1A">
<link rel="canonical" href="${SITE}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="KIKONASHI 着こなし">
<meta property="og:title" content="KIKONASHI 着こなし｜大人のための着こなしメディア">
<meta property="og:description" content="レディースの服と小物、化粧品を、写真からえらぶサイトです。">
<meta property="og:url" content="${SITE}">
<meta property="og:image" content="${SITE}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="ja_JP">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Damion&family=Jost:wght@400;500&family=Playfair:ital,opsz,wght@0,5..1200,400;1,5..1200,400&family=Shippori+Mincho+B1:wght@400;500&family=Zen+Kaku+Gothic+New:wght@400;500&display=swap">
<link rel="stylesheet" href="style.css?${v('style.css')}">
<script>document.documentElement.classList.add('js');try{if(sessionStorage.seen||matchMedia('(prefers-reduced-motion:reduce)').matches)document.documentElement.classList.add('open')}catch{}</script>
</head>
<body>
<div class="curtain" aria-hidden="true"><i></i><i></i><p>${hanger()}<span>${letters('KIKONASHI')}</span></p></div>
<p class="pr"><b>PR</b>楽天アフィリエイト広告を利用しています。</p>
<header>
<a class="mark" href="#top">[ KIKONASHI ]</a>
<nav aria-label="メニュー"><a href="#style">STYLE</a><a href="#trend">TREND</a><a href="#beauty">BEAUTY</a><a href="#item">ITEM</a><a href="#snap">SNAP</a></nav>
<button class="closet-btn" type="button" aria-haspopup="dialog">${hanger()}<span>クローゼット</span><b>0</b></button>
<div class="zip" aria-hidden="true"><i></i><b></b></div>
</header>
<main id="top">
<div class="hero">
<div class="thread" aria-hidden="true">${hanger()}</div>
<h1 aria-label="KIKONASHI 着こなし">${letters('KIKONASHI')}</h1>
<div class="hello">
<p class="tag"><span lang="en">FASHION &amp; STYLE ARCHIVE</span>大人のための着こなしメディア</p>
<p class="lead">レディースの服と小物、化粧品を、写真からえらぶサイトです。</p>
</div>
<div class="deck" role="group" aria-label="着こなしの写真"></div>
<div class="next"><button type="button">次の写真をめくる</button></div>
<div class="word">
<p class="script wipe" lang="en">Wear your confidence.</p>
<p class="poem">季節をまとう、<br>私らしい着こなし。</p>
</div>
</div>
<div class="belt" aria-hidden="true"><div>${belt}${belt}</div><div>${belt}${belt}</div></div>

<section id="style" aria-labelledby="h-style">
${head('style', 'STYLE', '回して決める、<wbr>きょうの一式。', '「おすすめ」は、クローゼットに入れた品と、押して見た写真の色や種類から選びます。「ランダム」は、ぐうぜんの出会い。気に入った写真は「止める」で残せます。', '<div class="acts"><button class="spin" type="button">おすすめ</button><button class="spin ran" type="button">ランダム</button><button class="keep" type="button">この一式をクローゼットへ</button></div>')}
<div class="why"><div class="fuda"><p class="sw" aria-hidden="true"></p><div aria-live="polite"><p class="pair"></p><p class="rule"></p></div><p class="from"></p></div></div>
<div class="slots"></div>
</section>

<section id="trend" aria-labelledby="h-trend">
<div class="flood" aria-hidden="true"></div>
${head('trend', 'TREND', '色から、<wbr>えらぶ。', '布をひとつ押すと、その色の品だけが並びます。')}
<div class="cloths" role="group" aria-label="色">${COLORS.map(([id, ja, en, bg]) => `<button type="button" data-c="${id}" aria-pressed="false"><i style="--c:${bg}"></i>${ja}</button>`).join('')}</div>
<p class="cname" aria-hidden="true"></p>
<ul class="fan row" aria-label="えらんだ色の品"></ul>
</section>

<section id="beauty" aria-labelledby="h-beauty">
${head('beauty', 'BEAUTY', '仕上げは、<wbr>鏡の前で。', '引き出しを押すと、スキンケアとメイクの品が出てきます。')}
<svg class="lip" aria-hidden="true"><path class="s"/><path class="s"/><path class="s"/><g><path d="M0 0C-3-15 3-29 12-37L25-28C24-15 14-4 0 0Z" fill="var(--terra)"/><path d="M9-40 29-26 41-43 21-57Z" fill="var(--sand)"/><path d="M16-60 45-40 78-87 49-107Z" fill="var(--ink)"/></g></svg>
<div class="chest">${['skin', 'make'].map(id => { const c = CATS.find(c => c[0] === id); return `<div class="drawer" data-cat="${id}"><button class="front" type="button" aria-expanded="false" aria-controls="d-${id}"><span lang="en">${c[2]}</span><span>${c[1]} ${count(id)}点</span><i></i></button><div class="tray" id="d-${id}"><div><ul class="row" aria-label="${c[1]}の品"></ul></div></div></div>` }).join('')}</div>
</section>

<div class="tape" aria-hidden="true"><i>${Array.from({ length: 45 }, (_, n) => `<s>${n * 5 || ""}</s>`).join("")}</i></div>

<section id="item" aria-labelledby="h-item">
${head('item', 'ITEM', 'ぜんぶ見る。', `${items.length}点。写真を押すと、楽天市場の商品ページが開きます。`)}
<div class="tabs" role="group" aria-label="種類"><button type="button" data-cat="" aria-pressed="true">すべて<sup>${items.length}</sup></button>${CATS.map(c => `<button type="button" data-cat="${c[0]}" aria-pressed="false">${c[1]}<sup>${count(c[0])}</sup></button>`).join('')}</div>
<ul class="grid">
${mixed.map(card).join('\n')}
</ul>
<div class="acts"><button class="more" type="button">もっと見る</button></div>
</section>

<section id="snap" aria-labelledby="h-snap">
${head('snap', 'SNAP', 'ラックから、<wbr>えらぶ。', '横に動かすと、掛かった写真がゆれます。')}
<div class="rack"><div class="pole" aria-hidden="true"></div><ul class="row"></ul></div>
</section>
</main>
<footer>
<p class="script wipe" lang="en">Kikonashi</p>
<p class="end">季節をまとう、私らしい着こなし。</p>
<p>値段・色・サイズ・在庫は、楽天市場の商品ページで確かめてください。</p>
<p>リンク先で買い物をされると、このサイトに紹介料が入ることがあります。写真は楽天アフィリエイトの商品リンクを通して、各ショップのものを表示しています。</p>
<p class="big" aria-hidden="true">${letters('KIKONASHI')}</p>
</footer>
<dialog class="closet" aria-labelledby="h-closet">
<div class="ctop"><h2 id="h-closet">わたしのクローゼット</h2><button class="close" type="button" aria-label="閉じる">×</button></div>
<div class="pole" aria-hidden="true"></div>
<ul></ul>
<p class="empty">まだ何も入っていません。気になる品のハートを押してください。</p>
<p class="memo">ここに入れた品と、押して見た写真の記録は、この端末の中にだけ残ります。</p>
</dialog>
<template id="hg">${hanger()}</template>
<template id="heart">${HEART}</template>
<div class="cur" aria-hidden="true">VIEW</div>
<script src="data.js?${v('data.js')}"></script>
<script src="mix.js?${v('mix.js')}"></script>
<script src="app.js?${v('app.js')}"></script>
</body>
</html>
`);
writeFileSync('icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#F5F2EB"/><g transform="translate(13 12) scale(.74)" color="#1A1A1A" stroke-width="4">${HANGER}</g><path d="M34 44h17v3.500h-5V64l17-16.500h-5V44h15v3.500h-4L55.500 61 72 84.500h5V88H59v-3.500h4L50.500 66 46 70.300v14.200h5V88H34v-3.500h5v-37h-5z" fill="#1A1A1A"/></svg>`);
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${SITE}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>
</urlset>
`);
console.log(`index.html: ${items.length}点`);
