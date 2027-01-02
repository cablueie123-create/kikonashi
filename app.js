const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, W = innerWidth, root = document.documentElement;
const GRID = W >= 900 ? 300 : 240, SLOT = W >= 1860 ? 400 : W >= 1360 ? 300 : 240, RACK = W >= 900 ? 400 : 300;
const by = Object.fromEntries(ITEMS.map(i => [i.sku, i]));
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
const HG = $('#hg').innerHTML, HEART = $('#heart').innerHTML;

try { sessionStorage.seen = 1 } catch {}
$('.curtain').onclick = () => root.classList.add('open');

// 見えたときに動きだすもの
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target) } }), { rootMargin: '0px 0px -12% 0px' });
$$('h2.split,.wipe').forEach(e => seen.observe(e));
// 写真は近づいたときに、公式のHTMLのまま入れる
const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const li = e.target; $('.ph', li).innerHTML = by[li.dataset.sku].img[li.dataset.size || GRID]; near.unobserve(li) } }), { rootMargin: '700px 700px' });
const piece = (i, size) => { const li = document.createElement('li'); li.className = 'card'; li.dataset.sku = i.sku; li.dataset.size = size;
  li.innerHTML = `<div class="hung">${HG}<div class="ph" role="group" aria-label="${esc(i.name)}の写真"></div></div><div class="cap"><p><b>${esc(i.brand)}</b>${i.txt}</p><button class="like" type="button" aria-pressed="${closet.has(i.sku)}" aria-label="${esc(i.name)}をクローゼットに入れる">${HEART}</button></div>`;
  near.observe(li); return li };

/* クローゼット（この端末の中だけ） */
const closet = new Set();
try { JSON.parse(localStorage.kikonashi || '[]').forEach(k => by[k] && closet.add(k)) } catch {}
const box = $('dialog.closet'), cbtn = $('.closet-btn');
function sync() {
  $('b', cbtn).textContent = closet.size;
  cbtn.setAttribute('aria-label', `クローゼットを開く（${closet.size}点）`);
  $$('.like').forEach(b => b.setAttribute('aria-pressed', closet.has(b.closest('[data-sku]').dataset.sku)));
  $('.empty').hidden = closet.size > 0;
  try { localStorage.kikonashi = JSON.stringify([...closet]) } catch {}
}
function fly(from) { // ハンガーが飛んで、クローゼットに掛かる
  if (still) return;
  const a = from.getBoundingClientRect(), b = $('.hg', cbtn).getBoundingClientRect(), f = document.createElement('div');
  f.className = 'fly'; f.innerHTML = HG; document.body.append(f);
  const x = a.left + a.width / 2 - 22, y = a.top, mx = (x + b.left) / 2 + 60, my = Math.min(y, b.top) - 40;
  f.animate([{ translate: `${x}px ${y}px`, rotate: '0deg' }, { translate: `${mx}px ${my + 60}px`, rotate: '-200deg', offset: .55 }, { translate: `${b.left - 6}px ${b.top}px`, rotate: '-360deg', scale: .75 }], { duration: 800, easing: 'cubic-bezier(.4,0,.3,1)' })
    .onfinish = () => { f.remove(); $('.hg', cbtn).animate([{ rotate: '0deg' }, { rotate: '16deg' }, { rotate: '-11deg' }, { rotate: '5deg' }, { rotate: '0deg' }], 700) };
}
document.addEventListener('click', e => {
  const b = e.target.closest('.like'); if (!b) return;
  const li = b.closest('[data-sku]'), k = li.dataset.sku;
  if (closet.delete(k)) { if (box.contains(li)) { const next = li.nextElementSibling || li.previousElementSibling; li.remove(); ($('.like', next || li) || $('.close')).focus(); if (!next) $('.close').focus() } }
  else { closet.add(k); fly(b) }
  sync();
});
// 押して見た写真（この端末の中だけ。新しい30点まで）
let viewed = [];
try { viewed = JSON.parse(localStorage.kikonashiSeen || '[]').filter(k => by[k]) } catch {}
document.addEventListener('click', e => {
  const li = e.target.closest('a')?.closest('[data-sku]'); if (!li) return;
  viewed = [li.dataset.sku, ...viewed.filter(k => k !== li.dataset.sku)].slice(0, 30);
  try { localStorage.kikonashiSeen = JSON.stringify(viewed) } catch {}
});
cbtn.onclick = () => { $('ul', box).replaceChildren(...[...closet].reverse().map(k => piece(by[k], 240))); sync(); box.showModal(); if (!still) $$('.hung', box).forEach((h, n) => h.animate([{ rotate: '18deg' }, { rotate: '-9deg' }, { rotate: '5deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 1300, delay: n * 60, easing: 'ease-out' })) };
$('.close').onclick = () => box.close();
box.onclick = e => { if (e.target === box && e.clientX < box.getBoundingClientRect().left) box.close() };

// 横に動かしただけのときは、リンクを開かない
function noSlip(el) { let x = 0;
  el.addEventListener('pointerdown', e => { x = e.clientX }, true);
  el.addEventListener('click', e => { if (e.detail && Math.abs(e.clientX - x) > 6) { e.preventDefault(); e.stopPropagation() } }, true);
}

/* 最初の画面：写真の束 */
const deck = $('.deck');
let order = ['tg9548', 'sp0161', 'tg1414', 'sg8955', 'su6395', 'qa5607', 'sj4598'].map(k => {
  const c = document.createElement('article'), i = by[k]; c.className = 'print'; c.dataset.sku = k;
  c.innerHTML = `<div class="ph" role="group" aria-label="${esc(i.name)}の写真">${i.img[W >= 372 ? 400 : 300]}</div><p><b>${esc(i.brand)}</b>${i.txt}</p>`;
  deck.append(c); return c });
let flying = false, held = 0;
const lay = () => order.forEach((c, n) => { c.style.setProperty('--n', n); c.style.zIndex = 20 - n; c.inert = n > 0; c.style.visibility = n > 4 ? 'hidden' : '' });
lay();
function send(x = 0, dir = 1) {
  if (flying) return; flying = true;
  const c = order.shift(), end = () => { order.push(c); c.classList.remove('drag'); c.style.translate = c.style.rotate = ''; lay(); flying = false };
  order.forEach((o, n) => { o.style.setProperty('--n', n); o.style.visibility = n > 4 ? 'hidden' : '' }); order[0].inert = false;
  if (still) return end();
  c.animate([{ translate: x + 'px 0', rotate: x / 22 + 'deg' }, { translate: dir * 520 + 'px -40px', rotate: dir * 26 + 'deg', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.5,0,.9,.6)' }).onfinish = end;
}
{ let x0 = null, dx = 0, moved = false;
  deck.addEventListener('pointerdown', e => { if (flying || !order[0].contains(e.target)) return; x0 = e.clientX; dx = 0; moved = false; held = Date.now() });
  addEventListener('pointermove', e => { if (x0 === null) return; dx = e.clientX - x0; if (Math.abs(dx) > 6) moved = true; if (moved) { order[0].classList.add('drag'); order[0].style.translate = dx + 'px 0'; order[0].style.rotate = dx / 22 + 'deg' } });
  const up = () => { if (x0 === null) return; x0 = null; if (Math.abs(dx) > 70) send(dx, Math.sign(dx)); else { order[0].classList.remove('drag'); order[0].style.translate = order[0].style.rotate = '' } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  deck.addEventListener('dragstart', e => e.preventDefault());
  noSlip(deck);
}
$('.next button').onclick = () => { held = Date.now(); send() };
if (!still) setInterval(() => { if (!document.hidden && Date.now() - held > 6000 && scrollY < 600 && !deck.matches(':hover,:focus-within')) send() }, 3800);

/* STYLE：回して決める（選び方の決まりは mix.js） */
let now = ['tb5249', 'tg9554', 'sp1835', 'sw2359', 'ss5018'].map(k => by[k]);
// PCでは5枚が1列に入る大きさまで写真を小さくする（幅 = 高さ×0.86、すき間10px×4、左右10px×2）
const SH = W >= 900 ? Math.min(SLOT, Math.floor(($('.slots').clientWidth - 60) / 5 / .86)) : SLOT;
const slots = POOL.map(([name], n) => { const d = document.createElement('div'); d.className = 'slot'; d.style.setProperty('--h', SH);
  d.innerHTML = `<div class="ph" role="group"><div class="win"><div class="reel"></div></div></div><div class="bar"><span>${name}</span><button class="lock" type="button" aria-pressed="false" aria-label="${name}を止める">止める</button></div><p></p>`;
  $('.lock', d).onclick = e => { const on = d.classList.toggle('fix'); e.target.setAttribute('aria-pressed', on); e.target.textContent = on ? '止めた' : '止める' };
  $('.slots').append(d); return d });
const cell = i => `<div class="cell">${i.img[SLOT]}</div>`;
function show(n) { const i = now[n], d = slots[n]; d.dataset.sku = i.sku; $('.ph', d).setAttribute('aria-label', i.name + 'の写真'); $('p', d).innerHTML = `<b>${esc(i.brand)}</b>${i.txt}` }
const fuda = $('.fuda');
function tell(random) { // 下げ札に、この組み合わせの理由を書く
  const w = why(now), n = closet.size, m = viewed.filter(k => !closet.has(k)).length;
  $('.sw', fuda).innerHTML = now.slice(0, 4).map(i => `<i style="background:${toneOf(i).bg}"></i>`).join('');
  $('.pair', fuda).textContent = w.title; $('.rule', fuda).innerHTML = (random ? ['ぐうぜんの出会い'] : w.lines).map(l => `<span>${l}。</span>`).join('');
  $('.from', fuda).textContent = random ? 'ランダム' : n + m ? 'おすすめ：' + [n && `クローゼットの${n}点`, m && `見た写真${m}点`].filter(Boolean).join('と') + 'から' : 'おすすめ：写真やハートを押すと、好みをおぼえます';
}
// 回るクローゼット：closet.webp は Blender で書き出した服の絵（1段に1着、左から右へ11の向き）。棒にならべて流すだけ。動きを減らす設定の人には出さない
const closetRail = !still && (() => {
  const P = 140, V = 11, HOOK = 19, ROWS = [[0, 240, 421], [421, 244, 312], [733, 182, 420], [1153, 146, 428], [1581, 244, 306], [1887, 214, 364]]; // 服の間、向きの数、棒の高さ、各段の[上, 幅, 高さ]（絵のpx）
  const c = document.createElement('canvas'), g = c.getContext('2d'), img = new Image(), box = $('.why'), lean = ROWS.map(() => 0), push = ROWS.map(() => 0), Y = 9;
  let pos = 0, goal = 0, raf, w, h, gap, half, dpr;
  c.className = 'rail'; c.setAttribute('aria-hidden', 'true'); box.prepend(c); box.classList.add('hung');
  img.onload = size; img.onerror = () => { c.remove(); box.classList.remove('hung') };
  function size() { // 枠と枠の間を割り切る間かくで服をかけ、枠の真ん中に必ず1着くるようにする
    const s = slots[1].offsetLeft - slots[0].offsetLeft, n = Math.max(3, Math.round(s / 90)); dpr = Math.min(2, devicePixelRatio);
    w = box.clientWidth; gap = s / n; half = W < 900 && n % 2 ? .5 : 0; h = Math.ceil(Y + gap * 3);
    c.style.height = h + 'px'; c.width = w * dpr; c.height = h * dpr; draw();
  }
  function bar(y, r) { const f = g.createLinearGradient(0, y - r, 0, y + r); [[0, '#8d7558'], [.3, '#f0e2cb'], [.55, '#b99c78'], [1, '#5d4a38']].forEach(a => f.addColorStop(...a)); g.fillStyle = f; g.fillRect(0, y - r, w, r * 2) }
  function run(k, y, p, flip) {
    const d = gap * k, s = d / P, m = Math.ceil(w / 2 / d) + 1, o = p - Math.floor(p), t0 = -Math.floor(p) + 600;
    for (let i = -m - 1; i <= m; i++) { const x = (i + o) * d, t = (i + t0) % 6, [sy, sw, sh] = ROWS[t], v = Math.max(0, Math.min(V - 1, Math.round((x / w * (flip ? -1 : 1) + .5) * (V - 1))));
      g.setTransform(s * dpr * (flip ? -1 : 1), 0, Math.tan(lean[t]) * s * dpr * (flip ? -1 : 1), s * dpr, (w / 2 + x) * dpr, y * dpr); g.drawImage(img, v * sw, sy, sw, sh, -sw / 2, -HOOK, sw, sh) }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function draw() {
    if (!w || !img.naturalWidth) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const y = Y + gap * .32; bar(y, gap * .024); run(.66, y, 3.5 - pos, true); // 奥の列は小さく、反対へ流れる
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#5E6351a8'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    bar(Y, gap * .036); run(1, Y, pos + half, false);
  }
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); img.src = 'closet.webp' } }, { rootMargin: '600px' }).observe(box);
  addEventListener('resize', () => img.naturalWidth && size());
  return T => { // T ミリ秒で止まる。服は走りだしで遅れ、止まると前へゆれる
    cancelAnimationFrame(raf); const from = goal % 6, D = Math.round(T / (W < 900 ? 210 : 130)), t0 = performance.now(); let last = t0, v0 = 0; goal = from + D;
    (function step() { const t = performance.now(), dt = Math.min(.034, (t - last) / 1000 || .001), u = (t - t0) / T, at = from + D * roll(u), v = u < 1 ? (at - (pos = u ? pos : from)) / dt : 0, a = (v - v0) / dt;
      pos = at; v0 = v; last = t;
      lean.forEach((_, k) => { const f = 7.4 + k * .35; push[k] += (-f * f * lean[k] - f * .42 * push[k] - Math.max(-60, Math.min(60, a)) * .42) * dt; lean[k] += push[k] * dt });
      if (u > 1 && t - t0 > T + 2600) { lean.fill(0); push.fill(0) } else raf = requestAnimationFrame(step);
      draw() })();
  };
})();
function spin(random) {
  const free = slots.map(d => !d.classList.contains('fix')); if (!free.includes(true)) return;
  const pools = POOL.map(p => ITEMS.filter(p[1])), old = now, likes = new Map(viewed.map(k => [k, 1])); closet.forEach(k => likes.set(k, 3));
  now = pick(random, old, free, likes);
  const bs = $$('.spin'), b = bs[+random]; bs.forEach(x => { x.disabled = true }); fuda.classList.add('turn');
  if (!still) fuda.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(1440deg)' }], { duration: 1100 + free.lastIndexOf(true) * 380, easing: 'cubic-bezier(.3,.1,.3,1)' });
  if (closetRail) closetRail(1100 + free.lastIndexOf(true) * 380);
  b.style.setProperty('--turn', (b.turn = (b.turn || 0) + 540));
  Promise.all(slots.map((d, n) => { if (!free[n]) return; const reel = $('.reel', d);
    if (still) { reel.innerHTML = cell(now[n]); return show(n) }
    reel.innerHTML = [old[n], any(pools[n]), any(pools[n]), any(pools[n]), now[n]].map(cell).join(''); reel.inert = true;
    const h = (SH + 4) * 4;
    return reel.animate([{ translate: '0 0' }, { translate: `0 ${-h - 26}px`, offset: .86, easing: 'ease-in-out' }, { translate: `0 ${-h}px` }], { duration: 1100 + n * 380, easing: 'cubic-bezier(.3,.1,.2,1)' }).finished.then(() => { reel.innerHTML = ''; reel.innerHTML = cell(now[n]); reel.inert = false; show(n) });
  })).finally(() => { bs.forEach(x => { x.disabled = false }); tell(random); fuda.classList.remove('turn');
    if (!still) fuda.animate([{ rotate: '0deg' }, { rotate: '6deg' }, { rotate: '-4deg' }, { rotate: '2deg' }, { rotate: '0deg' }], { duration: 1500, easing: 'ease-in-out' }) });
}
tell(false);
$$('.spin').forEach((b, n) => { b.onclick = () => spin(!!n) });
$('.keep').onclick = () => { slots.forEach((d, n) => { if (!closet.has(now[n].sku)) { closet.add(now[n].sku); setTimeout(fly, n * 120, $('.win', d)) } }); sync() };
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); slots.forEach((d, n) => { $('.reel', d).innerHTML = cell(now[n]); show(n) }) } }, { rootMargin: '600px' }).observe($('.slots'));
if (!still) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); setTimeout(spin, 500, false) } }, { threshold: .5 }).observe($('.slots'));

/* TREND：布を押すと、その色が広がる */
const trend = $('#trend'), fan = $('.fan'), flood = $('.flood');
function dye(id, from) {
  const [, , en, bg, fg] = COLORS.find(c => c[0] === id), r = trend.getBoundingClientRect(), s = from.getBoundingClientRect();
  $$('.cloths button').forEach(b => b.setAttribute('aria-pressed', b === from));
  trend.style.setProperty('--fg', fg); $('.cname').textContent = en;
  const x = s.left + s.width / 2 - r.left, y = s.top + 60 - r.top;
  flood.className = 'flood weave'; flood.style.setProperty('--bg', bg);
  fan.replaceChildren(...ITEMS.filter(i => i.color === id).map(i => { const li = piece(i, GRID); li.classList.add('in'); return li })); fan.scrollLeft = 0;
  if (still) return;
  trend.style.background = trend.last || ''; trend.last = bg;
  flood.animate([{ clipPath: `circle(0 at ${x}px ${y}px)` }, { clipPath: `circle(${Math.hypot(r.width, r.height)}px at ${x}px ${y}px)` }], { duration: 1000, easing: 'cubic-bezier(.5,0,.2,1)' });
  $('.cname').animate([{ translate: '-12% 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' });
  const fr = fan.getBoundingClientRect();
  [...fan.children].slice(0, 8).forEach((li, n) => { const l = li.getBoundingClientRect(); li.animate([{ translate: `${s.left - l.left}px ${s.top - fr.top}px`, rotate: (n % 2 ? 40 : -40) + 'deg', scale: .2, opacity: 0 }, { translate: '0 0', rotate: '0deg', scale: 1, opacity: 1 }], { duration: 800, delay: 120 + n * 70, easing: 'cubic-bezier(.2,1.2,.3,1)', fill: 'backwards' }) });
}
$('.cloths').onclick = e => { const b = e.target.closest('button'); if (!b) return; dye(b.dataset.c, b); if (fan.getBoundingClientRect().bottom > innerHeight) $('.cloths').scrollIntoView() };
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); if (!trend.last) dye('aka', $('.cloths [data-c=aka]')) } }, { threshold: .6 }).observe($('.cloths'));

/* BEAUTY：引き出しと、口紅の線 */
const drawers = $$('.drawer'), lip = $('.lip'), line = $('.s', lip), stick = $('g', lip);
let touched = false;
function pull(d, on) {
  d.classList.toggle('open', on); $('.front', d).setAttribute('aria-expanded', on);
  if (on && !still) [...$('.row', d).children].slice(0, 9).forEach((li, n) => li.animate([{ translate: '0 -90px', rotate: (n % 2 ? 5 : -5) + 'deg' }, { translate: '0 14px', rotate: (n % 2 ? -2 : 2) + 'deg', offset: .6 }, { translate: '0 0', rotate: '0deg' }], { duration: 820, delay: n * 45, easing: 'ease-out', fill: 'backwards' }));
}
drawers.forEach(d => { $('.row', d).append(...ITEMS.filter(i => i.cat === d.dataset.cat).map(i => { const li = piece(i, GRID); li.classList.add('in'); return li })); $('.front', d).onclick = () => { touched = true; pull(d, !d.classList.contains('open')) } });
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); setTimeout(() => touched || pull(drawers[0], true), 350) } }, { threshold: .5 }).observe($('.chest'));
function ink() { const w = lip.clientWidth, at = (x, y) => `${(w * x).toFixed(1)} ${y}`; $$('.s', lip).forEach(p => p.setAttribute('d', `M${at(.05, 120)}C${at(.16, 70)} ${at(.2, 168)} ${at(.34, 128)}S${at(.5, 76)} ${at(.6, 124)}S${at(.74, 150)} ${at(.84, 116)}`)); lip.style.setProperty('--len', line.getTotalLength()) }

/* ITEM：絞りこみと、もっと見る */
const cards = $$('.grid .card'), STEP = 20; let cat = '', upto = STEP;
function filter(first = 0) {
  let n = 0; cards.forEach(c => { const hit = !cat || c.dataset.cat === cat; c.hidden = !hit || n >= upto; if (hit) n++ });
  $('.more').hidden = n <= upto; $('.more').textContent = `もっと見る（のこり${Math.max(0, n - upto)}点）`;
  cards.filter(c => !c.hidden).slice(first).forEach((c, k) => { c.classList.remove('in'); $('.hung', c).style.transitionDelay = Math.min(k, 9) * 45 + 'ms'; near.observe(c); seen.observe(c) });
}
$('.tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.cat; upto = STEP; $$('.tabs button').forEach(t => t.setAttribute('aria-pressed', t === b)); filter() };
$('.more').onclick = () => { const f = upto; upto += STEP; filter(f); $('.cap a', cards.filter(c => !c.hidden)[f]).focus({ preventScroll: true }) };
filter();

/* SNAP：ラック */
const rack = $('.rack .row'); rack.parentElement.style.setProperty('--h', RACK);
rack.append(...['sz2967', 'sp0161', 'sm1312', 'su6395', 'tg9554', 'ta8750', 'rp9043', 'tf2232', 'qv4381', 'sp7002', 'qa5607', 'tb5249', 'sx9440', 'sw0242', 'sn8621', 'qr5189'].map(k => { const li = piece(by[k], RACK); li.classList.add('in'); return li }));

/* 横に動く列：マウスでもつかんで動かせる */
for (const el of [rack, fan, ...$$('.drawer .row')]) { let x0 = null, s0, moved;
  el.classList.add('grab');
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; x0 = e.clientX; s0 = el.scrollLeft; moved = false });
  addEventListener('pointermove', e => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) > 5) { moved = true; el.classList.add('grabbing') } if (moved) el.scrollLeft = s0 - d });
  addEventListener('pointerup', () => { x0 = null; el.classList.remove('grabbing') });
  el.addEventListener('dragstart', e => e.preventDefault());
  noSlip(el);
}

/* ゆれ・帯・ファスナー・巻き尺は、1つのくり返しでまとめて動かす。止まったら休む。 */
const thread = $('.thread'), zip = $('.zip'), tape = $('.tape'), belts = $$('.belt>div').map(d => d.getAnimations()[0]);
const sway = [thread, ...$$('.hung', rack)].map((el, n) => ({ el, a: 0, v: 0, k: .016 + (n * 7 % 5) * .0022 }));
let ly = scrollY, lx = 0, vy = 0, on = false;
function place() { const max = root.scrollHeight - innerHeight; zip.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max) : 0); const t = tape.getBoundingClientRect(); tape.style.setProperty('--t', Math.max(0, Math.min(1, (innerHeight - t.top) / (innerHeight * .75))));
  const s = still ? 1 : Math.max(0, Math.min(1, (innerHeight * .95 - lip.getBoundingClientRect().bottom) / (innerHeight * .5))), p = line.getPointAtLength(line.getTotalLength() * s); lip.style.setProperty('--s', s); stick.setAttribute('transform', `translate(${p.x} ${p.y})`) }
function tick() {
  const y = scrollY, x = rack.scrollLeft, dy = y - ly, dx = x - lx; ly = y; lx = x; vy += (dy - vy) * .2;
  if (dy) place();
  zip.style.setProperty('--pull', Math.max(-60, Math.min(60, vy * 1.6)) + 'deg');
  belts.forEach(b => { if (b) b.playbackRate = (vy < -.5 ? -1 : 1) * (1 + Math.min(7, Math.abs(vy) / 5)) });
  let busy = Math.abs(vy) > .05;
  sway.forEach((s, n) => { s.v += (n ? dx * .055 : dy * .012) - s.k * s.a - .035 * s.v; s.a = Math.max(-22, Math.min(22, s.a + s.v)); if (Math.abs(s.a) + Math.abs(s.v) > .02) { busy = true; s.el.style.rotate = s.a.toFixed(2) + 'deg' } });
  on = busy; if (on) requestAnimationFrame(tick);
}
const wake = () => { if (!on && !still) { on = true; requestAnimationFrame(tick) } };
ink(); place(); addEventListener('scroll', still ? place : wake, { passive: true }); rack.addEventListener('scroll', wake, { passive: true }); addEventListener('resize', () => { ink(); place() });
if (!still) { const push = (s, v) => { s.v += v; wake() };
  setTimeout(push, 1500, sway[0], 1.1);
  $('.hero').addEventListener('pointermove', e => { if (Math.abs(sway[0].v) < .3) push(sway[0], Math.max(-.25, Math.min(.25, e.movementX * .02))) });
  sway.slice(1).forEach(s => s.el.addEventListener('pointerenter', e => push(s, e.movementX < 0 ? -.7 : .7)));
  new IntersectionObserver(es => { if (es[0].isIntersecting) sway.slice(1).forEach((s, n) => setTimeout(push, n * 70, s, 1.3)) }, { threshold: .4 }).observe(rack);
}

/* いま見ている所のメニューに、縫い目を付ける */
const spy = new IntersectionObserver(es => es.forEach(e => $(`nav a[href="#${e.target.id}"]`).classList.toggle('on', e.isIntersecting)), { rootMargin: '-50% 0px -50% 0px' });
$$('section').forEach(s => spy.observe(s));

/* 終わりの文字が、順番にはねる */
new IntersectionObserver(es => { if (es[0].isIntersecting && !still) $$('.big span').forEach((s, n) => setTimeout(() => { s.classList.add('hop'); s.onanimationend = () => s.classList.remove('hop') }, 250 + n * 90)) }, { threshold: .6 }).observe($('.big'));

/* PC：写真の上で、丸がついてくる */
const cur = $('.cur');
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; cur.style.translate = `${e.clientX + 14}px ${e.clientY + 14}px`; cur.classList.toggle('on', !!e.target.closest?.('.ph a')) }, { passive: true });
sync();
