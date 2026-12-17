'use strict';
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- constants ---------- */
const CATS = [
  ['food', 'Еда', '#e2772c', 'кафе, рестораны, вода, фрукты, кокосы, продукты', /еда|обед|ужин|завтрак|кафе|ресторан|вода|фрукт|кокос|кофе|пиво|роти|котту|карри|продукт|магазин/],
  ['transport', 'Транспорт', '#2f86c4', 'тук-тук, такси, PickMe, Uber, поезд, автобус, аренда байка, бензин', /тук|такси|поезд|автобус|байк|скутер|бензин|трансфер|pickme|uber|водител/],
  ['stay', 'Жильё', '#b8476c', 'отели, гестхаусы, виллы, Airbnb', /отел|гестх|вилл|жиль|ноч|airbnb|booking/],
  ['tours', 'Экскурсии и входы', '#0f8f80', 'экскурсии, входные билеты, сафари, сёрф, дайвинг, массаж, аюрведа', /экскурс|вход|сафари|сёрф|серф|дайв|снорк|массаж|аюрвед|храм|форт|сигири/],
  ['shop', 'Покупки', '#c79a00', 'сувениры, одежда, чай на подарок, аптека, косметика', /сувенир|одежд|подар|аптек|крем|шорт|футбол|сарон/],
  ['other', 'Связь и прочее', '#7e6cb3', 'сим-карта, интернет, чаевые, стирка, прочее', /сим|интернет|связь|чаев|стирк/],
  ['fees', 'Комиссии и обмен', '#9a6b4f', 'комиссия банкомата, обменника или банка за конвертацию', /комисс/],
  ['flight', 'Перелёт и визы', '#6f8091', 'авиабилеты, виза ETA, страховка — разовые траты', /перел|авиа|самол|виза|eta|страхов/]
];
const CAT = Object.fromEntries(CATS.map(c => [c[0], c]));
const ONE = new Set(['flight']);
const CURS = ['LKR', 'RUB', 'USD', 'AED', 'EUR'];
const SYM = {RUB: '₽', USD: '$', EUR: '€', LKR: 'Rs', AED: 'AED'};
const VIEW = ['RUB', 'LKR', 'USD', 'AED'];
const SRC = {voice: 'голосом', photo: 'по фото', text: 'текстом', hand: ''};

/* ---------- dates & numbers ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const ymd = s => { const p = String(s).split('-').map(Number); return [p[0], p[1] - 1, p[2]]; };
const today = () => iso(new Date());
const addDays = (s, n) => { const [y, m, d] = ymd(s); return iso(new Date(y, m, d + n)); };
const diff = (a, b) => Math.round((Date.UTC(...ymd(b)) - Date.UTC(...ymd(a))) / 864e5);
const okDate = s => /^\d{4}-\d\d-\d\d$/.test(String(s));
const dOf = s => { const [y, m, d] = ymd(s); return new Date(y, m, d); };
const nf = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 0});
const nf2 = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2});
const dayF = new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'long', weekday: 'short'});
const shortF = new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'short'});
const timeF = new Intl.DateTimeFormat('ru-RU', {hour: '2-digit', minute: '2-digit'});
const num = v => Number(String(v ?? '').replace(/\s/g, '').replace(',', '.'));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- state ---------- */
const DEF = () => { const t = today(); return {start: t, end: addDays(t, 13), budget: 250000, base: 'RUB', people: 2, usdLKR: 300, usdRUB: 80, usdAED: 3.6725, eurUSD: 1.16, view: 'RUB', plans: '', apiKey: '', model: 'gpt-5-mini', stt: 'gpt-4o-mini-transcribe', saved: false}; };
let S = DEF(), E = [], X = [], D = [], Q = [], ST = null, askDel = null, lastDel = null;

/* LKR rate: weighted average of the user's own exchanges when there are any, else the settings rate */
const R = {lkr: 0, got: 0, gave: 0};
const nonLkrUSD = (a, c) => c === 'USD' ? a : c === 'RUB' ? a / S.usdRUB : c === 'AED' ? a / S.usdAED : c === 'EUR' ? a * S.eurUSD : 0;
function recalcRate() {
  let l = 0, u = 0, got = 0, gave = 0;
  for (const x of X) {
    if (x.toCur === 'LKR' && x.fromCur !== 'LKR') { l += x.to; u += nonLkrUSD(x.from, x.fromCur); got += x.to; }
    else if (x.fromCur === 'LKR' && x.toCur !== 'LKR') { l += x.from; u += nonLkrUSD(x.to, x.toCur); gave += x.from; }
  }
  R.lkr = u > 0 ? l / u : 0; R.got = got; R.gave = gave;
}
const lkr = () => R.lkr || S.usdLKR;
const toUSD = (a, c) => c === 'USD' ? a : c === 'LKR' ? a / lkr() : c === 'RUB' ? a / S.usdRUB : c === 'AED' ? a / S.usdAED : a * S.eurUSD;
const fromUSD = (u, c) => c === 'USD' ? u : c === 'LKR' ? u * lkr() : c === 'RUB' ? u * S.usdRUB : c === 'AED' ? u * S.usdAED : u / S.eurUSD;
const conv = (a, c) => fromUSD(toUSD(+a || 0, c), S.base);
/* sums are kept in the budget currency; money() shows them in the currency picked in the header */
const view = () => CURS.includes(S.view) ? S.view : S.base;
const money = n => { const v = view(), x = v === S.base ? n : fromUSD(toUSD(n, S.base), v); return nf.format(Math.round(x)) + ' ' + SYM[v]; };
const moneyOrig = (n, c) => ((c === 'USD' || c === 'EUR' || c === 'AED') ? nf2.format(n) : nf.format(n)) + ' ' + SYM[c];

/* ---------- IndexedDB ---------- */
let dbp = null;
function idb() {
  return dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('lanka-budget', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('queue', {keyPath: 'id'}); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
}
async function tx(store, mode, fn) {
  const d = await idb();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode), rq = fn(t.objectStore(store));
    t.oncomplete = () => res(rq ? rq.result : undefined);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}
const kvGet = k => tx('kv', 'readonly', s => s.get(k));
const kvSet = (k, v) => tx('kv', 'readwrite', s => s.put(v, k));
const qAll = () => tx('queue', 'readonly', s => s.getAll());
const qPut = it => tx('queue', 'readwrite', s => s.put(it));
const qDel = id => tx('queue', 'readwrite', s => s.delete(id));

let saveP = Promise.resolve();
function persist() {
  const snap = JSON.parse(JSON.stringify({S, E, X, D}));
  saveP = saveP.then(() => kvSet('state', snap)).catch(() => toast('Не удалось сохранить в память телефона'));
  return saveP;
}

/* ---------- stats ---------- */
function stats() {
  const t = today(), total = Math.max(1, diff(S.start, S.end) + 1);
  const el = Math.max(0, Math.min(total, diff(S.start, t) + 1));
  let spent = 0, varIn = 0, todaySp = 0, pre = 0;
  const byCat = {}, byDay = new Array(total).fill(0);
  for (const e of E) {
    const v = conv(e.amount, e.cur);
    spent += v; byCat[e.cat] = (byCat[e.cat] || 0) + v;
    const k = okDate(e.date) ? diff(S.start, e.date) : 0;
    if (k < 0) pre += v; else byDay[Math.min(k, total - 1)] += v;
    if (!ONE.has(e.cat) && k >= 0 && k < el) varIn += v;
    if (e.date === t) todaySp += v;
  }
  for (const x of X) {
    if (!(x.fee > 0)) continue;
    const v = conv(x.fee, x.feeCur);
    spent += v; byCat.fees = (byCat.fees || 0) + v;
    const k = okDate(x.date) ? diff(S.start, x.date) : 0;
    if (k < 0) pre += v; else byDay[Math.min(k, total - 1)] += v;
    if (k >= 0 && k < el) varIn += v;
    if (x.date === t) todaySp += v;
  }
  const cum = [pre];
  for (let k = 0; k < total; k++) cum.push(cum[k] + byDay[k]);
  const avg = el > 0 ? varIn / el : 0;
  const proj = el > 0 ? spent + avg * (total - el) : null;
  const inTrip = el > 0 && diff(t, S.end) >= 0;
  let perDay = null, left = null;
  if (el === 0) perDay = (S.budget - spent) / total;
  else if (inTrip) { const rem = total - el + 1; perDay = (S.budget - (spent - todaySp)) / rem; left = perDay - todaySp; }
  return {t, total, el, spent, avg, proj, inTrip, perDay, left, todaySp, byCat, byDay, cum, pre, before: el === 0, after: el > 0 && !inTrip};
}

/* ---------- hero + chart ---------- */
function meter(id, frac, label, over) {
  const m = $(id);
  m.classList.toggle('over', !!over);
  m.querySelector('b').style.width = Math.max(0, Math.min(100, frac * 100)) + '%';
  m.lastElementChild.textContent = label;
}
function renderHero() {
  const st = ST = stats();
  $('dates').textContent = shortF.format(dOf(S.start)) + ' — ' + shortF.format(dOf(S.end));
  for (const b of document.querySelectorAll('#curSw button')) b.setAttribute('aria-pressed', b.dataset.v === view());
  const rest = S.budget - st.spent;
  if (st.before) {
    $('big').textContent = money(rest);
    $('lead').innerHTML = 'осталось из ' + esc(money(S.budget)) + '. До вылета ' + diff(st.t, S.start) + ' дн., в поездке можно тратить <b>' + esc(money(st.perDay)) + '</b> в день';
  } else if (st.inTrip) {
    $('big').textContent = money(rest);
    $('lead').innerHTML = (st.left >= 0 ? 'сегодня можно ещё <b>' + esc(money(st.left)) + '</b>' : 'сегодня перебор на <b>' + esc(money(-st.left)) + '</b>') + ' · до конца по ' + esc(money(Math.max(0, st.perDay))) + ' в день';
  } else {
    $('big').textContent = money(st.spent);
    $('lead').innerHTML = 'потрачено за поездку · ' + (rest >= 0 ? 'сэкономили <b>' + esc(money(rest)) + '</b>' : 'сверх бюджета <b>' + esc(money(-rest)) + '</b>');
  }
  meter('mMoney', st.spent / S.budget, Math.round(st.spent / S.budget * 100) + '%', st.spent > S.budget);
  meter('mDays', st.el / st.total, st.el + ' из ' + st.total);
  let v = '';
  if (st.proj != null && !st.after) {
    const d = S.budget - st.proj;
    v = '<span>Прогноз к ' + esc(shortF.format(dOf(S.end))) + ': <b class="num">' + esc(money(st.proj)) + '</b></span><span class="pill ' + (d >= 0 ? 'ok' : 'bad') + '">' + (d >= 0 ? 'в бюджете, запас ' + esc(money(d)) : 'выше бюджета на ' + esc(money(-d))) + '</span>';
  } else if (st.before) v = '<span>Прогноз появится с первого дня поездки. Пунктир — ровный расход до бюджета.</span>';
  $('verdict').innerHTML = v;
  drawChart();
}
const svg = $('chart');
function drawChart() {
  const st = ST; if (!st) return;
  const W = Math.max(260, svg.clientWidth || 320), H = 200, pl = 4, pr = 4, pt = 18, pb = 22, tot = st.total, cum = st.cum, n = st.el;
  const ymax = Math.max(S.budget, st.proj || 0, cum[tot] || 0, 1) * 1.08;
  const x = k => pl + (W - pl - pr) * k / tot, y = v => pt + (H - pt - pb) * (1 - v / ymax);
  const yb = y(S.budget);
  let s = '<line class="bud" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yb + '" y2="' + yb + '"/>' +
    '<text class="lab" x="' + pl + '" y="' + (yb - 6) + '">бюджет ' + esc(money(S.budget)) + '</text>';
  if (n > 0) {
    let p = '';
    for (let k = 0; k <= n; k++) p += (k ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(cum[k]).toFixed(1);
    s += '<path class="area" d="' + p + 'L' + x(n).toFixed(1) + ' ' + y(0) + 'L' + x(0) + ' ' + y(0) + 'Z"/><path class="act" d="' + p + '"/>';
    if (n < tot && st.proj != null) {
      s += '<line class="tod" x1="' + x(n) + '" x2="' + x(n) + '" y1="' + pt + '" y2="' + y(0) + '"/>' +
        '<line class="proj" x1="' + x(n) + '" y1="' + y(cum[n]) + '" x2="' + x(tot) + '" y2="' + y(st.proj) + '"/>' +
        '<circle class="pdot" cx="' + (x(tot) - 4) + '" cy="' + y(st.proj) + '" r="4"/>';
    }
    s += '<circle class="dot" cx="' + x(n) + '" cy="' + y(cum[n]) + '" r="4.5"/>';
  } else {
    s += '<line class="plan" x1="' + x(0) + '" y1="' + y(cum[0]) + '" x2="' + x(tot) + '" y2="' + yb + '"/>';
  }
  s += '<text class="lab" x="' + pl + '" y="' + (H - 4) + '">' + esc(shortF.format(dOf(S.start))) + '</text>' +
    '<text class="lab" x="' + (W - pr) + '" y="' + (H - 4) + '" text-anchor="end">' + esc(shortF.format(dOf(S.end))) + '</text>';
  if (n > 0 && n < tot && x(n) > 70 && x(n) < W - 70) s += '<text class="lab" x="' + x(n) + '" y="' + (H - 4) + '" text-anchor="middle">сегодня</text>';
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.innerHTML = s;
}
if (window.ResizeObserver) { const ro = new ResizeObserver(drawChart); ro.observe(svg); }

/* ---------- categories + list ---------- */
function renderCats() {
  const st = ST, rows = CATS.map(c => [c, st.byCat[c[0]] || 0]).filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]);
  if (!rows.length) { $('cats').innerHTML = '<p class="empty">Появится после первых трат.</p>'; return; }
  const max = rows[0][1];
  $('cats').innerHTML = rows.map(([c, v]) => '<div class="cat"><span>' + esc(c[1]) + '</span><i><b style="width:' + (v / max * 100) + '%;background:' + c[2] + '"></b></i><span class="num">' + esc(money(v)) + ' <small>' + Math.round(v / st.spent * 100) + '%</small></span></div>').join('');
}
const sorted = () => [...E].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.at || 0) - (a.at || 0));
function renderList() {
  const all = sorted();
  if (!all.length) { $('list').innerHTML = '<p class="empty">Пока ни одной траты. Нажмите «Голос» и скажите, на что потратили, или сфотографируйте чек.</p>'; return; }
  const groups = new Map();
  for (const e of all) { const k = e.date || ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
  let h = '';
  for (const [d, items] of groups) {
    const sum = items.reduce((a, e) => a + conv(e.amount, e.cur), 0);
    h += '<div class="day"><div class="dayh"><span>' + esc(okDate(d) ? dayF.format(dOf(d)) : 'без даты') + '</span><span class="num">' + esc(money(sum)) + '</span></div>';
    for (const e of items) {
      const c = CAT[e.cat] || CAT.other, meta = [c[1], SRC[e.src]].filter(Boolean).join(' · ');
      h += '<div class="it"><span class="dot" style="background:' + c[2] + '"></span><button class="what" data-edit="' + esc(e.id) + '"><b>' + esc(e.note || c[1]) + '</b><small>' + esc(meta) + '</small></button><span class="amt num">' + esc(moneyOrig(e.amount, e.cur)) + (e.cur !== view() ? '<small>≈ ' + esc(money(conv(e.amount, e.cur))) + '</small>' : '') + '</span><button class="x" data-del="' + esc(e.id) + '" aria-label="Удалить">×</button>';
      if (askDel === e.id) h += '<div class="confirm"><span>Удалить эту трату?</span><button class="btn" data-yes="' + esc(e.id) + '">Удалить</button><button class="btn" data-no="1">Нет</button></div>';
      h += '</div>';
    }
    h += '</div>';
  }
  $('list').innerHTML = h;
}
function renderX() {
  const box = $('xList');
  const lkrSpent = E.filter(e => e.cur === 'LKR').reduce((a, e) => a + e.amount, 0) + X.filter(x => x.fee > 0 && x.feeCur === 'LKR').reduce((a, x) => a + x.fee, 0);
  $('rateHint').textContent = R.lkr ? 'Рупии считаю по вашим обменам: 1 USD ≈ ' + nf.format(R.lkr) + ' LKR. Курс из настроек используется, пока обменов нет.' : 'Как только добавите обмен, рупии будут пересчитываться по вашему реальному курсу.';
  if (!X.length) { $('xSum').textContent = 'Обменов пока нет. Записывайте каждый обмен и снятие в банкомате: так курс и остаток наличных будут точными.'; box.innerHTML = ''; return; }
  const cash = R.got - R.gave - lkrSpent;
  $('xSum').innerHTML = 'Наменяли <b class="num">' + esc(moneyOrig(R.got, 'LKR')) + '</b> по курсу 1 USD ≈ ' + esc(nf.format(R.lkr || S.usdLKR)) + ' Rs. ' +
    'Потрачено в рупиях ' + esc(moneyOrig(lkrSpent, 'LKR')) + ', значит наличными на руках около <b class="num">' + esc(moneyOrig(Math.max(0, cash), 'LKR')) + '</b>' + (cash < 0 ? ' (часть рупий, видимо, платили картой)' : '') + '.';
  box.innerHTML = [...X].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.at || 0) - (a.at || 0)).map(x =>
    '<div class="it"><span class="dot" style="background:' + CAT.fees[2] + '"></span><button class="what" data-xedit="' + esc(x.id) + '"><b>' + esc(moneyOrig(x.from, x.fromCur)) + ' → ' + esc(moneyOrig(x.to, x.toCur)) + '</b><small>' +
    esc([okDate(x.date) ? shortF.format(dOf(x.date)) : '', x.note, x.fee > 0 ? 'комиссия ' + moneyOrig(x.fee, x.feeCur) : ''].filter(Boolean).join(' · ')) + '</small></button><span class="amt num">' +
    (x.toCur === 'LKR' && nonLkrUSD(x.from, x.fromCur) ? esc(nf.format(x.to / nonLkrUSD(x.from, x.fromCur))) + '<small>Rs за $</small>' : '') + '</span><button class="x" data-xdel="' + esc(x.id) + '" aria-label="Удалить обмен">×</button>' +
    (askDel === 'x:' + x.id ? '<div class="confirm"><span>Удалить этот обмен?</span><button class="btn" data-xyes="' + esc(x.id) + '">Удалить</button><button class="btn" data-xno="1">Нет</button></div>' : '') + '</div>').join('');
}
$('xList').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.xdel) { askDel = 'x:' + b.dataset.xdel; renderX(); return; }
  if (b.dataset.xno) { askDel = null; renderX(); return; }
  if (b.dataset.xyes) { X = X.filter(x => x.id !== b.dataset.xyes); askDel = null; persist(); render(); toast('Обмен удалён'); return; }
  if (b.dataset.xedit) {
    const x = X.find(y => y.id === b.dataset.xedit); if (!x) return;
    D = D.filter(d => !d.id).concat([{...x, type: 'x'}]); persist(); renderDrafts();
    $('addH').scrollIntoView({behavior: 'smooth'});
  }
});
function render() { recalcRate(); renderHero(); renderCats(); renderList(); renderX(); }

$('list').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.del) { askDel = b.dataset.del; renderList(); return; }
  if (b.dataset.no) { askDel = null; renderList(); return; }
  if (b.dataset.yes) {
    const i = E.findIndex(e => e.id === b.dataset.yes);
    askDel = null;
    if (i >= 0) { const gone = E[i]; E.splice(i, 1); persist(); render(); toast('Трата удалена', () => { E.push(gone); }); }
    return;
  }
  if (b.dataset.edit) {
    const e = E.find(x => x.id === b.dataset.edit); if (!e) return;
    D = D.filter(d => !d.id).concat([{...e}]);
    persist(); renderDrafts();
    $('addH').scrollIntoView({behavior: 'smooth'});
  }
});

/* ---------- toast ---------- */
let tt, undoFn = null;
function toast(t, undo) {
  $('toastT').textContent = t; $('toastB').hidden = !undo; $('toast').hidden = false; undoFn = undo || null;
  clearTimeout(tt); tt = setTimeout(() => { $('toast').hidden = true; undoFn = null; }, undo ? 10000 : 2600);
}
$('toastB').onclick = async () => { const f = undoFn; undoFn = null; $('toast').hidden = true; if (!f) return; await f(); persist(); render(); renderQueue(); };

/* ---------- display currency ---------- */
$('curSw').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b || b.dataset.v === view()) return;
  S.view = b.dataset.v; persist(); render();
});

/* ---------- reset ---------- */
const resetAsk = o => { $('resetAsk').hidden = !o; $('resetBtn').hidden = o; };
$('resetBtn').onclick = () => {
  $('resetQ').textContent = 'Удалить все траты (' + E.length + '), обмены (' + X.length + ')' + (Q.length ? ' и записи в очереди (' + Q.length + ')' : '') + '? Даты, бюджет, курсы и ключ останутся.';
  resetAsk(true);
};
$('resetNo').onclick = () => resetAsk(false);
$('resetBackup').onclick = () => $('backup').click();
$('resetYes').onclick = async () => {
  const keep = {E, X, D, Q};
  E = []; X = []; D = []; Q = [];
  try { await tx('queue', 'readwrite', s => s.clear()); } catch (e) {}
  persist(); render(); renderDrafts(); renderQueue(); resetAsk(false); openSet(false); $('ai').textContent = '';
  toast('Траты обнулены', async () => {
    E = keep.E.concat(E); X = keep.X.concat(X); D = keep.D.concat(D);
    for (const it of keep.Q) { try { await qPut(it); Q.push(it); } catch (e) {} }
    renderDrafts();
  });
};

/* ---------- settings ---------- */
function fillSettings() {
  $('sStart').value = S.start; $('sEnd').value = S.end; $('sBudget').value = S.budget; $('sBase').value = S.base; $('sPeople').value = S.people;
  $('sLKR').value = S.usdLKR; $('sRUB').value = S.usdRUB; $('sAED').value = S.usdAED; $('sEUR').value = S.eurUSD;
  $('sKey').value = S.apiKey; $('sModel').value = S.model; $('sStt').value = S.stt;
}
function openSet(o) {
  $('setCard').hidden = !o; $('openSet').setAttribute('aria-expanded', o);
  if (o) { fillSettings(); $('setMsg').textContent = ''; $('setCard').scrollIntoView({behavior: 'smooth'}); }
}
$('openSet').onclick = () => openSet($('setCard').hidden);
$('closeSet').onclick = () => openSet(false);
function readSettings() {
  return {start: $('sStart').value, end: $('sEnd').value, budget: num($('sBudget').value), base: $('sBase').value,
    people: Math.max(1, Math.round(num($('sPeople').value)) || 1), usdLKR: num($('sLKR').value), usdRUB: num($('sRUB').value), usdAED: num($('sAED').value), eurUSD: num($('sEUR').value),
    apiKey: $('sKey').value.trim(), model: $('sModel').value.trim() || 'gpt-5-mini', stt: $('sStt').value.trim() || 'gpt-4o-mini-transcribe'};
}
function setMsg(t, err) { $('setMsg').textContent = t; $('setMsg').className = 'msg' + (err ? ' err' : ''); }
$('saveSet').onclick = () => {
  const n = readSettings();
  const bad = !okDate(n.start) || !okDate(n.end) ? 'Укажите обе даты.' : diff(n.start, n.end) < 0 ? 'Конец поездки раньше начала.' : !(n.budget > 0) ? 'Бюджет должен быть больше нуля.' : !(n.usdLKR > 0 && n.usdRUB > 0 && n.usdAED > 0 && n.eurUSD > 0) ? 'Курсы должны быть больше нуля.' : '';
  if (bad) { setMsg(bad, true); return; }
  Object.assign(S, n, {saved: true});
  persist(); render(); openSet(false); $('welcome').hidden = true; toast('Настройки сохранены');
  processQueue();
};
$('testKey').onclick = async () => {
  const key = $('sKey').value.trim();
  if (!key) { setMsg('Вставьте ключ, он начинается с sk-.', true); return; }
  setMsg('Проверяю…');
  try {
    const r = await fetch('https://api.openai.com/v1/models', {headers: {Authorization: 'Bearer ' + key}});
    if (r.ok) setMsg('Ключ работает. Не забудьте нажать «Сохранить».');
    else setMsg(r.status === 401 ? 'Ключ не подходит. Скопируйте его заново на platform.openai.com.' : 'OpenAI ответил ошибкой ' + r.status + '.', true);
  } catch (e) { setMsg('Нет связи с OpenAI. Проверьте интернет.', true); }
};

/* ---------- drafts ---------- */
const opts = (list, sel) => list.map(([v, l]) => '<option value="' + esc(v) + '"' + (v === sel ? ' selected' : '') + '>' + esc(l) + '</option>').join('');
const curSel = (id, v, label) => '<select id="' + id + '" aria-label="' + label + '">' + opts(CURS.map(c => [c, c]), v) + '</select>';
const xDraft = (d, i) => '<div class="draft xd"><span class="dhead">' + (d.id ? 'Изменить обмен' : 'Обмен валюты') + '</span>' +
  '<div class="r1"><label class="fl">Отдал<input id="d' + i + '-from" inputmode="decimal" placeholder="200" value="' + esc(d.from) + '"></label>' + curSel('d' + i + '-fromCur', d.fromCur, 'Валюта, которую отдали') + '<button class="x" data-rm="' + i + '" aria-label="Убрать строку">×</button></div>' +
  '<div class="r1"><label class="fl">Получил<input id="d' + i + '-to" inputmode="decimal" placeholder="59000" value="' + esc(d.to) + '"></label>' + curSel('d' + i + '-toCur', d.toCur, 'Валюта, которую получили') + '<span></span></div>' +
  '<div class="r1"><label class="fl">Комиссия<input id="d' + i + '-fee" inputmode="decimal" placeholder="0" value="' + esc(d.fee) + '"></label>' + curSel('d' + i + '-feeCur', d.feeCur, 'Валюта комиссии') + '<span></span></div>' +
  '<div class="r2"><input type="date" id="d' + i + '-date" aria-label="Дата" value="' + esc(d.date) + '"><input id="d' + i + '-note" placeholder="Где: банкомат, обменник" aria-label="Где менял" value="' + esc(d.note) + '"></div></div>';
function renderDrafts() {
  $('drafts').innerHTML = D.map((d, i) => d.type === 'x' ? xDraft(d, i) : '<div class="draft">' + (d.id ? '<span class="dhead">Изменить трату</span>' : '') +
    '<div class="r1"><input id="d' + i + '-amount" inputmode="decimal" placeholder="Сумма" aria-label="Сумма" value="' + esc(d.amount) + '"><select id="d' + i + '-cur" aria-label="Валюта">' + opts(CURS.map(c => [c, c]), d.cur) + '</select><button class="x" data-rm="' + i + '" aria-label="Убрать строку">×</button></div>' +
    '<div class="r2"><select id="d' + i + '-cat" aria-label="Категория">' + opts(CATS.map(c => [c[0], c[1]]), d.cat) + '</select><input type="date" id="d' + i + '-date" aria-label="Дата" value="' + esc(d.date) + '"></div>' +
    '<input id="d' + i + '-note" placeholder="Что это" aria-label="Описание" value="' + esc(d.note) + '"></div>').join('');
  $('draftBar').hidden = !D.length;
  $('saveDrafts').textContent = D.some(d => d.id) && D.length === 1 ? 'Сохранить изменения' : D.length > 1 ? 'Сохранить все ' + D.length : 'Сохранить';
  $('addRow').hidden = D.length === 1 && D[0].type === 'x';
  if (!D.length) $('heard').hidden = true;
}
let draftSave;
function onDraft(e) {
  const m = e.target.id.match(/^d(\d+)-(\w+)$/);
  if (!m || !D[m[1]]) return;
  D[m[1]][m[2]] = e.target.value;
  clearTimeout(draftSave); draftSave = setTimeout(persist, 400);
}
$('drafts').addEventListener('input', onDraft);
$('drafts').addEventListener('change', onDraft);
$('drafts').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; D.splice(+b.dataset.rm, 1); persist(); renderDrafts(); });
const blank = src => ({amount: '', cur: 'LKR', cat: 'food', note: '', date: today(), src});
const blankX = src => ({type: 'x', from: '', fromCur: 'USD', to: '', toCur: 'LKR', fee: '', feeCur: 'LKR', note: '', date: today(), src});
function addBlank() { D.push(blank('hand')); persist(); renderDrafts(); $('d' + (D.length - 1) + '-amount').focus(); }
$('hand').onclick = addBlank;
$('xch').onclick = () => { D.push(blankX('hand')); persist(); renderDrafts(); $('d' + (D.length - 1) + '-from').focus(); };
$('addRow').onclick = addBlank;
$('cancelDrafts').onclick = () => { D = []; persist(); renderDrafts(); say(''); };
$('saveDrafts').onclick = () => {
  for (let i = 0; i < D.length; i++) {
    const d = D[i];
    if (d.type === 'x') {
      const p = !(num(d.from) > 0) ? ['from', 'Сколько отдали?'] : !(num(d.to) > 0) ? ['to', 'Сколько получили?'] : d.fromCur === d.toCur ? ['toCur', 'В обмене две одинаковые валюты.'] : null;
      if (p) { say('Обмен в строке ' + (i + 1) + ': ' + p[1], true); $('d' + i + '-' + p[0]).focus(); return; }
    } else if (!(num(d.amount) > 0)) { say('Укажите сумму в строке ' + (i + 1) + '.', true); $('d' + i + '-amount').focus(); return; }
  }
  let edited = 0;
  for (const d of D) {
    if (d.type === 'x') {
      const rec = {id: d.id || uid(), from: num(d.from), fromCur: CURS.includes(d.fromCur) ? d.fromCur : 'USD', to: num(d.to), toCur: CURS.includes(d.toCur) ? d.toCur : 'LKR',
        fee: num(d.fee) > 0 ? num(d.fee) : 0, feeCur: CURS.includes(d.feeCur) ? d.feeCur : 'LKR', note: String(d.note || '').trim().slice(0, 80), date: okDate(d.date) ? d.date : today(), at: d.at || Date.now(), src: d.src || 'hand'};
      const i = X.findIndex(x => x.id === rec.id);
      if (i >= 0) { X[i] = rec; edited++; } else X.push(rec);
      continue;
    }
    const rec = {id: d.id || uid(), amount: num(d.amount), cur: CURS.includes(d.cur) ? d.cur : 'LKR', cat: CAT[d.cat] ? d.cat : 'other', note: String(d.note || '').trim().slice(0, 80), date: okDate(d.date) ? d.date : today(), at: d.at || Date.now(), src: d.src || 'hand'};
    const i = E.findIndex(e => e.id === rec.id);
    if (i >= 0) { E[i] = rec; edited++; } else E.push(rec);
  }
  const n = D.length;
  D = []; $('say').value = ''; persist(); renderDrafts(); render(); say('');
  toast(edited && n === 1 ? 'Изменено' : n === 1 ? 'Сохранено' : 'Сохранено записей: ' + n);
};
function say(t, err) { $('msg').textContent = t; $('msg').className = 'msg' + (err ? ' err' : ''); }
function addDrafts(res, src, date) {
  const ex = (res && Array.isArray(res.expenses) ? res.expenses : []).map(o => norm(o, src, date)).filter(d => d.amount !== '');
  const xs = (res && Array.isArray(res.exchanges) ? res.exchanges : []).map(o => normX(o, src, date)).filter(d => d.from !== '' && d.to !== '');
  D = D.concat(xs, ex); persist(); renderDrafts();
  return ex.length + xs.length;
}
const curOf = (v, def) => { const c = String(v || '').toUpperCase(); return CURS.includes(c) ? c : def; };
function normX(o, src, date) {
  const f = num(o && o.from_amount), t = num(o && o.to_amount), fee = num(o && o.fee);
  return {type: 'x', from: f > 0 ? f : '', fromCur: curOf(o && o.from_currency, 'USD'), to: t > 0 ? t : '', toCur: curOf(o && o.to_currency, 'LKR'),
    fee: fee > 0 ? fee : '', feeCur: curOf(o && o.fee_currency, 'LKR'), note: String(o && o.note || '').slice(0, 80), date: okDate(o && o.date) ? o.date : (date || today()), src};
}
function norm(o, src, date) {
  const c = String(o && o.currency || '').toUpperCase(), a = num(o && o.amount);
  return {amount: a > 0 ? Math.round(a * 100) / 100 : '', cur: CURS.includes(c) ? c : 'LKR', cat: CAT[o && o.category] ? o.category : 'other',
    note: String(o && o.note || '').slice(0, 80), date: okDate(o && o.date) ? o.date : (date || today()), src};
}

/* ---------- offline text parser ---------- */
const curWord = w => /руб|₽|rub/i.test(w) ? 'RUB' : /долл|бакс|\$|usd/i.test(w) ? 'USD' : /евро|€|eur/i.test(w) ? 'EUR' : /дирх|aed/i.test(w) ? 'AED' : /рупи|lkr|rs/i.test(w) ? 'LKR' : '';
function localExchange(text, base) {
  if (!/поменял|обменял|обмен|снял|банкомат|atm/i.test(text)) return null;
  const re = /(\d[\d\s]*(?:[.,]\d+)?)\s*(к\b|k\b|тыс\S*|тыщ\S*)?\s*(руб\S*|₽|долл\S*|бакс\S*|\$|евро|€|дирх\S*|aed|рупи\S*|lkr|usd|eur|rs\b)?/gi;
  const ms = [...text.matchAll(re)].filter(m => m[1].trim()).map(m => ({a: parseFloat(m[1].replace(/\s/g, '').replace(',', '.')) * (m[2] ? 1000 : 1), c: curWord(m[3] || ''), i: m.index}));
  if (ms.length < 2) return null;
  let [p, q] = ms; const fee = ms[2];
  if (p.c === 'LKR' && q.c !== 'LKR') [p, q] = [q, p];
  const l = text.toLowerCase();
  return {from_amount: p.a, from_currency: p.c || (/снял|банкомат|atm/.test(l) ? 'RUB' : 'USD'), to_amount: q.a, to_currency: q.c || 'LKR',
    fee: fee && /комисс/.test(l) ? fee.a : 0, fee_currency: fee && fee.c || 'LKR', note: /банкомат|atm|снял/.test(l) ? 'Банкомат' : 'Обменник',
    date: /вчера/.test(l) ? addDays(base, -1) : base};
}
function localParse(text, date) {
  const base = date || today();
  const xo = localExchange(text, base);
  if (xo) return {expenses: [], exchanges: [xo]};
  return {exchanges: [], expenses: localParseExp(text, base)};
}
function localParseExp(text, base) {
  return text.split(/[,;\n]+|\sи\s|\.\s/).map(p => p.trim()).filter(Boolean).flatMap(p => {
    const m = p.match(/(\d[\d\s]*(?:[.,]\d+)?)\s*(к|k|тыс\S*|тыщ\S*)?/i); if (!m) return [];
    let a = parseFloat(m[1].replace(/\s/g, '').replace(',', '.')); if (m[2]) a *= 1000;
    const l = p.toLowerCase();
    const cur = /руб|₽/.test(l) ? 'RUB' : /долл|бакс|\$|usd/.test(l) ? 'USD' : /евро|€|eur/.test(l) ? 'EUR' : /дирх|aed/.test(l) ? 'AED' : 'LKR';
    const cat = (CATS.find(c => c[4].test(l)) || CAT.other)[0];
    const note = p.replace(m[0], ' ').replace(/рупи\S*|руб\S*|доллар\S*|бакс\S*|дирх\S*|aed|евро|lkr|rs\b/gi, '').replace(/\s+/g, ' ').trim();
    return [{amount: a, currency: cur, category: cat, note: note.charAt(0).toUpperCase() + note.slice(1), date: /вчера/.test(l) ? addDays(base, -1) : base}];
  });
}

/* ---------- OpenAI ---------- */
async function oa(path, init) {
  let r;
  try { r = await fetch('https://api.openai.com/v1/' + path, {...init, headers: {Authorization: 'Bearer ' + S.apiKey, ...(init.headers || {})}}); }
  catch (e) { throw {code: 'offline'}; }
  if (!r.ok) {
    let m = '';
    try { const j = await r.json(); m = (j.error && j.error.message) || ''; } catch (e) {}
    throw {code: r.status === 401 ? 'auth' : r.status === 429 ? 'limit' : 'api', status: r.status, message: m};
  }
  return r.json();
}
async function chat(content, json) {
  const body = {model: S.model, messages: [{role: 'user', content}]};
  if (json) body.response_format = {type: 'json_object'};
  if (/^(gpt-5|o\d)/.test(S.model)) body.reasoning_effort = 'low';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const j = await oa('chat/completions', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
      return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
    } catch (e) {
      if (attempt === 0 && e.code === 'api' && e.status === 400 && body.reasoning_effort && /reasoning/i.test(e.message)) { delete body.reasoning_effort; continue; }
      throw e;
    }
  }
}
async function transcribe(item) {
  const ext = /mp4|m4a|aac/.test(item.mime) ? 'm4a' : /webm/.test(item.mime) ? 'webm' : /ogg/.test(item.mime) ? 'ogg' : 'wav';
  const send = async model => {
    const fd = new FormData();
    fd.append('file', new File([item.blob], 'voice.' + ext, {type: item.mime}));
    fd.append('model', model);
    fd.append('language', 'ru');
    fd.append('prompt', 'Траты в поездке по Шри-Ланке: тук-тук, рупии, доллары, Коломбо, Галле, Элла, Канди, Мирисса, Сигирия, Яла, Унаватуна, PickMe, гестхаус, котту, роти.');
    const j = await oa('audio/transcriptions', {method: 'POST', body: fd});
    return String(j.text || '').trim();
  };
  try { return await send(S.stt); }
  catch (e) { if (e.code === 'api' && (e.status === 400 || e.status === 404) && S.stt !== 'whisper-1') return send('whisper-1'); throw e; }
}
const catText = () => CATS.map(c => c[0] + ' — ' + c[1] + ': ' + c[3]).join('\n');
const rules = date => 'Запись сделана ' + date + ' (день перед ним: ' + addDays(date, -1) + '). Поездка с ' + S.start + ' по ' + S.end + '.\n' +
  'Валюта по умолчанию LKR (рупии, Rs, රු). «рублей» → RUB, «долларов», «баксов» → USD, «дирхамов» → AED, «евро» → EUR. «тысяча», «тыщ», «к» после числа = ×1000.\n' +
  'Категории (id — название: примеры):\n' + catText() + '\n' +
  'Обмен валюты — это не трата: «поменял 200 долларов на 59 тысяч рупий», «снял в банкомате 20000 рупий, списали 5900 рублей», квитанция обменника. Его клади в exchanges: from_amount/from_currency — что отдали (или сколько списали с карты), to_amount/to_currency — что получили на руки, fee/fee_currency — отдельная комиссия, если названа (иначе 0). Комиссия банкомата из чека тоже идёт в fee.\n' +
  'Ответь только JSON-объектом вида {"expenses": [{"amount": 2500, "currency": "LKR", "category": "transport", "note": "Тук-тук до Галле", "date": "YYYY-MM-DD"}], "exchanges": [{"from_amount": 200, "from_currency": "USD", "to_amount": 59000, "to_currency": "LKR", "fee": 0, "fee_currency": "LKR", "note": "Обменник в Коломбо", "date": "YYYY-MM-DD"}]}. note — коротко по-русски, без суммы. Если суммы нет — не выдумывай, пропусти. Пустые списки оставляй пустыми.';
const pickList = txt => {
  let j;
  try { j = JSON.parse(txt); } catch (e) { const m = String(txt).match(/\{[\s\S]*\}/); try { j = m ? JSON.parse(m[0]) : {}; } catch (x) { j = {}; } }
  if (Array.isArray(j)) return {expenses: j, exchanges: []};
  return {expenses: Array.isArray(j && j.expenses) ? j.expenses : [], exchanges: Array.isArray(j && j.exchanges) ? j.exchanges : []};
};
async function gptText(text, date) {
  const out = await chat('Разбери траты путешественника на Шри-Ланке из текста. Текст часто надиктован голосом, возможны ошибки распознавания: исправляй по смыслу. Каждая отдельная покупка — отдельный объект.\n' + rules(date) + '\n\nТекст: """' + text.slice(0, 3000) + '"""', true);
  return pickList(out);
}
async function gptPhoto(item) {
  const url = await blobToDataURL(item.blob);
  const out = await chat([
    {type: 'text', text: 'На фото — чек, счёт из кафе, квитанция обменника или банкомата, или ценник из поездки по Шри-Ланке. Квитанцию обмена или снятия наличных клади в exchanges, всё остальное — в expenses. Найди итоговую сумму к оплате (с налогом и сервисным сбором, если они есть). Один чек = один объект, по позициям не дроби. Если на фото несколько разных чеков — по объекту на каждый. Дату бери с чека, если она есть, иначе дату записи. note — название заведения или что купили, по-русски кратко. Если суммы не видно — верни {"expenses": [], "exchanges": []}.\n' + rules(item.date)},
    {type: 'image_url', image_url: {url, detail: 'high'}}
  ], true);
  return pickList(out);
}
const blobToDataURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
const errText = e => e.code === 'auth' ? 'Ключ OpenAI не подходит. Проверьте его в настройках.' :
  e.code === 'limit' ? 'OpenAI отказал по лимиту' + (/quota|billing/i.test(e.message || '') ? ': на счёте API нет денег.' : '. Попробуйте через минуту.') :
  e.code === 'offline' ? 'Нет связи с OpenAI.' : 'OpenAI вернул ошибку' + (e.message ? ': ' + e.message : '.');

/* ---------- queue ---------- */
let qBusy = false;
function renderQueue() {
  const box = $('queue');
  if (!Q.length) { box.hidden = true; return; }
  const online = navigator.onLine;
  const why = !S.apiKey ? 'Добавьте ключ OpenAI в настройках, и я их разберу.' : !online ? 'Разберу, когда появится интернет.' : qBusy ? 'Разбираю…' : '';
  box.hidden = false;
  box.innerHTML = '<b>Ждут разбора: ' + Q.length + '</b>' + (why ? '<span class="hint">' + esc(why) + '</span>' : '') +
    Q.map(it => '<div class="qi"><span>' + (it.kind === 'audio' ? 'Голос' : 'Фото чека') + ' · ' + esc(shortF.format(new Date(it.created))) + ', ' + esc(timeF.format(new Date(it.created))) +
      (it.text ? ' · «' + esc(it.text.slice(0, 60)) + '»' : '') + (it.error ? '<small>' + esc(it.error) + '</small>' : '') + '</span><button class="x" data-qdel="' + esc(it.id) + '" aria-label="Удалить запись">×</button></div>').join('') +
    (S.apiKey && online && !qBusy ? '<button class="btn primary" id="qRun">Разобрать сейчас</button>' : '');
}
$('queue').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'qRun') { for (const it of Q) delete it.error; processQueue(true); return; }
  if (b.dataset.qdel) { await qDel(b.dataset.qdel); Q = Q.filter(x => x.id !== b.dataset.qdel); renderQueue(); }
});
async function enqueue(item) {
  item.id = uid(); item.created = Date.now(); item.date = today();
  try { await qPut(item); } catch (e) { say('Не хватает места в памяти телефона для записи.', true); return; }
  Q.push(item); renderQueue();
  processQueue(true);
}
async function processQueue(manual) {
  if (qBusy || !Q.length || !S.apiKey || !navigator.onLine) { renderQueue(); return; }
  qBusy = true; renderQueue();
  let added = 0, stop = null;
  for (const it of [...Q]) {
    if (it.error && !manual) continue;
    try {
      let list;
      if (it.kind === 'audio') {
        if (!it.text) {
          say('Расшифровываю голос…');
          it.text = await transcribe(it);
          await qPut(it);
          if (!it.text) throw {code: 'empty'};
        }
        say('Разбираю: «' + it.text.slice(0, 80) + '»');
        list = await gptText(it.text, it.date);
        $('heard').textContent = 'Услышал: «' + it.text + '»'; $('heard').hidden = false;
      } else {
        say('Читаю чек… обычно 10–30 секунд');
        list = await gptPhoto(it);
      }
      const n = addDrafts(list, it.kind === 'audio' ? 'voice' : 'photo', it.date);
      if (!n) {
        if (it.kind === 'audio') { D.push({...blank('voice'), date: it.date, note: it.text.slice(0, 80)}); persist(); renderDrafts(); }
        else { D.push({...blank('photo'), date: it.date}); persist(); renderDrafts(); }
        say(it.kind === 'audio' ? 'Не нашёл сумму в записи, впишите её.' : 'Сумму на фото не нашёл, впишите её.', true);
      }
      added += n;
      await qDel(it.id); Q = Q.filter(x => x.id !== it.id);
    } catch (e) {
      if (e.code === 'offline' || e.code === 'auth' || e.code === 'limit') { stop = errText(e); break; }
      it.error = e.code === 'empty' ? 'В записи не разобрал слов.' : errText(e);
      try { await qPut(it); } catch (x) {}
    }
    renderQueue();
  }
  qBusy = false; renderQueue();
  if (stop) say(stop, true);
  else if (added) say('Проверьте и сохраните.');
  else if (!D.length) say('');
}
addEventListener('online', () => { renderNet(); processQueue(); });
addEventListener('offline', renderNet);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { processQueue(); if (ST && ST.t !== today()) render(); } });
function renderNet() { $('net').hidden = navigator.onLine; renderQueue(); }

/* ---------- voice recording ---------- */
let rec = null, recKeep = false, recStart = 0, recTick = null;
const recUI = on => {
  $('recBar').hidden = !on; $('rec').classList.toggle('on', on); $('recL').textContent = on ? 'Стоп' : 'Голос';
  clearInterval(recTick);
  if (on) recTick = setInterval(() => {
    const s = Math.floor((Date.now() - recStart) / 1000);
    $('recT').textContent = Math.floor(s / 60) + ':' + pad(s % 60);
    if (s >= 120) stopRec(true);
  }, 250);
};
function stopRec(keep) { if (!rec) return; recKeep = keep; try { rec.stop(); } catch (e) {} }
$('recDone').onclick = () => stopRec(true);
$('recCancel').onclick = () => stopRec(false);
$('rec').onclick = async () => {
  if (rec) { stopRec(true); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    say('Запись голоса здесь недоступна. Нажмите в поле ниже и продиктуйте через микрофон клавиатуры.', true); return;
  }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({audio: true}); }
  catch (e) { say('Нет доступа к микрофону. Разрешите его в настройках айфона или продиктуйте через клавиатуру в поле ниже.', true); return; }
  const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '';
  const chunks = [];
  const r = new MediaRecorder(stream, mime ? {mimeType: mime} : undefined);
  r.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  r.onstop = () => {
    stream.getTracks().forEach(t => t.stop());
    const type = r.mimeType || mime || 'audio/mp4';
    rec = null; recUI(false);
    if (!recKeep || !chunks.length) { say(''); return; }
    if (Date.now() - recStart < 700) { say('Слишком короткая запись. Нажмите «Голос» и говорите.', true); return; }
    enqueue({kind: 'audio', blob: new Blob(chunks, {type}), mime: type});
  };
  rec = r; recKeep = true; recStart = Date.now();
  r.start(1000); recUI(true); say('');
};

/* ---------- photo ---------- */
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(res => c.toBlob(b => res(b || file), 'image/jpeg', 0.82));
  } catch (e) { return file; }
  finally { URL.revokeObjectURL(url); }
}
$('photo').onchange = async () => {
  const f = $('photo').files[0]; if (!f) return;
  $('photo').value = '';
  say('Сохраняю фото…');
  const b = await shrink(f);
  enqueue({kind: 'photo', blob: b, mime: 'image/jpeg'});
};

/* ---------- typed text ---------- */
$('parse').onclick = async () => {
  const text = $('say').value.trim();
  if (!text) { say('Напишите или продиктуйте в поле, на что потратили.', true); $('say').focus(); return; }
  let list = null, viaGpt = false;
  if (S.apiKey && navigator.onLine) {
    $('parse').disabled = true; say('Разбираю…');
    try { list = await gptText(text, today()); viaGpt = true; } catch (e) { say(errText(e), true); }
    $('parse').disabled = false;
  }
  if (!list) list = localParse(text);
  const n = addDrafts(list, 'text');
  if (!n) { say('Не нашёл сумму. Добавьте число, например «обед 3800».', true); return; }
  $('say').value = '';
  say((viaGpt ? '' : 'Разобрал без GPT, проверьте категории. ') + 'Проверьте и сохраните.');
};

/* ---------- GPT advice ---------- */
let plansT;
$('plans').addEventListener('input', () => { S.plans = $('plans').value.slice(0, 1500); clearTimeout(plansT); plansT = setTimeout(persist, 500); });
$('askAi').onclick = async () => {
  const out = $('ai');
  if (!S.apiKey) { out.textContent = 'Добавьте ключ OpenAI в настройках.'; return; }
  if (!navigator.onLine) { out.textContent = 'Нужен интернет. Простой прогноз по среднему — в шапке.'; return; }
  if (!E.length) { out.textContent = 'Сначала добавьте хотя бы пару трат.'; return; }
  const st = stats(), days = [];
  for (let k = 0; k < st.total; k++) if (st.byDay[k]) days.push({дата: addDays(S.start, k), сумма: Math.round(st.byDay[k])});
  const data = {валюта: S.base, бюджет: S.budget, начало: S.start, конец: S.end, человек: S.people, всего_дней: st.total, прошло_дней: st.el, сегодня: st.t,
    потрачено: Math.round(st.spent), до_поездки: Math.round(st.pre),
    по_категориям: Object.fromEntries(Object.entries(st.byCat).map(([k, v]) => [(CAT[k] || CAT.other)[1], Math.round(v)])),
    по_дням: days, средний_расход_в_день_без_разовых: Math.round(st.avg), прогноз_по_среднему: st.proj == null ? null : Math.round(st.proj),
    курс: {USD_LKR: Math.round(lkr()), USD_LKR_по_обменам: !!R.lkr, USD_RUB: S.usdRUB, USD_AED: S.usdAED, EUR_USD: S.eurUSD},
    обмены: X.map(x => ({дата: x.date, отдали: x.from + ' ' + x.fromCur, получили: x.to + ' ' + x.toCur, комиссия: x.fee ? x.fee + ' ' + x.feeCur : 0})),
    рупий_наменяно: Math.round(R.got)};
  const prompt = 'Ты помогаешь путешественникам (человек: ' + S.people + ') держать бюджет поездки по Шри-Ланке. Все суммы ниже в ' + S.base + '.\n' +
    'Дай прогноз итоговых трат к концу поездки. Учти темп трат по дням, разовые траты, планы впереди и типичные цены на Шри-Ланке в этот сезон (сафари, поезда, переезды, жильё на побережье, входные билеты для иностранцев).\n' +
    'Ответ по-русски, простым текстом без markdown, звёздочек и решёток, до 150 слов, четыре коротких абзаца: 1) прогноз одной цифрой и разумный диапазон; 2) что сильнее всего двигает сумму; 3) сколько можно тратить в день до конца, чтобы уложиться в бюджет; 4) один-два конкретных совета, где сэкономить на Шри-Ланке. Если по обменам видно, что курс или комиссии невыгодные, или стоит заранее поменять ещё денег (сколько примерно рупий понадобится до конца), скажи об этом в совете.\n\n' +
    'Данные: ' + JSON.stringify(data) + '\nПланы впереди: ' + ($('plans').value.trim().slice(0, 1500) || 'не указаны');
  $('askAi').disabled = true; out.className = ''; out.textContent = 'Думаю… обычно 10–40 секунд';
  try { out.textContent = (await chat(prompt, false)).trim() || 'GPT ничего не ответил, попробуйте ещё раз.'; }
  catch (e) { out.textContent = errText(e); }
  $('askAi').disabled = false;
};

/* ---------- export / import ---------- */
async function shareFile(name, type, text) {
  const file = new File([text], name, {type});
  if (navigator.canShare && navigator.canShare({files: [file]})) {
    try { await navigator.share({files: [file], title: name}); return true; }
    catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return true;
}
const csvCell = v => { const s = String(v ?? ''); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
$('csv').onclick = () => {
  if (!E.length) { $('dataMsg').textContent = 'Пока нечего выгружать.'; return; }
  const rows = [['Дата', 'Что', 'Категория', 'Сумма', 'Валюта', 'В ' + S.base]].concat(sorted().map(e => [e.date, e.note, (CAT[e.cat] || CAT.other)[1], String(e.amount).replace('.', ','), e.cur, String(Math.round(conv(e.amount, e.cur)))]));
  const xr = [...X].sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(x => [x.date, 'Обмен: ' + x.from + ' ' + x.fromCur + ' → ' + x.to + ' ' + x.toCur + (x.note ? ', ' + x.note : ''), 'Комиссии и обмен', String(x.fee || 0).replace('.', ','), x.feeCur, String(Math.round(x.fee ? conv(x.fee, x.feeCur) : 0))]);
  shareFile('lanka-budget-' + today() + '.csv', 'text/csv', '﻿' + rows.concat(xr).map(r => r.map(csvCell).join(';')).join('\n'));
};
$('backup').onclick = () => {
  const {apiKey, ...safe} = S;
  shareFile('lanka-budget-backup-' + today() + '.json', 'application/json', JSON.stringify({app: 'lanka-budget', v: 2, S: safe, E, X}, null, 1));
};
$('restore').onchange = async () => {
  const f = $('restore').files[0]; $('restore').value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (j.app !== 'lanka-budget' || !Array.isArray(j.E)) throw 0;
    const have = new Set(E.map(e => e.id)); let n = 0;
    for (const e of j.E) if (e && e.id && !have.has(e.id) && num(e.amount) > 0) { E.push({...e, amount: num(e.amount)}); n++; }
    const hx = new Set(X.map(x => x.id));
    for (const x of (Array.isArray(j.X) ? j.X : [])) if (x && x.id && !hx.has(x.id) && num(x.from) > 0 && num(x.to) > 0) { X.push({...x, from: num(x.from), to: num(x.to), fee: num(x.fee) || 0}); n++; }
    if (j.S && !S.saved) Object.assign(S, j.S, {apiKey: S.apiKey});
    persist(); render();
    $('dataMsg').textContent = n ? 'Добавлено записей из копии: ' + n + '. Существующие не тронуты.' : 'Все записи из копии уже есть.';
  } catch (e) { $('dataMsg').textContent = 'Это не резервная копия этого приложения.'; }
};

/* ---------- boot ---------- */
(async () => {
  try {
    const st = await kvGet('state');
    if (st) { S = {...DEF(), ...st.S}; E = Array.isArray(st.E) ? st.E : []; X = Array.isArray(st.X) ? st.X : []; D = Array.isArray(st.D) ? st.D : []; }
    Q = (await qAll()) || [];
  } catch (e) {
    $('dataMsg').textContent = 'Память телефона недоступна (приватный режим?). Траты не сохранятся после закрытия.';
  }
  $('plans').value = S.plans || '';
  render(); renderDrafts(); renderNet();
  if (!S.saved || !S.apiKey) { $('welcome').hidden = false; if (!S.saved) openSet(true); }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  processQueue();
})();
setInterval(() => { if (ST && ST.t !== today()) render(); }, 60000);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
}
