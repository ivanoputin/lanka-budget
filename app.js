'use strict';
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- constants ---------- */
const PALETTE = ['#e2772c', '#2f86c4', '#b8476c', '#0f8f80', '#c79a00', '#7e6cb3', '#6f8091', '#9a6b4f', '#d0456b', '#3f9a3a', '#8a5cc2', '#c0632b'];
const DEF_CATS = [
  {id: 'food', name: 'Еда', color: '#e2772c', hint: 'кафе, рестораны, вода, фрукты, кокосы, продукты'},
  {id: 'transport', name: 'Транспорт', color: '#2f86c4', hint: 'тук-тук, такси, PickMe, Uber, поезд, автобус, аренда байка, бензин'},
  {id: 'stay', name: 'Жильё', color: '#b8476c', hint: 'отели, гестхаусы, виллы, Airbnb'},
  {id: 'tours', name: 'Экскурсии и входы', color: '#0f8f80', hint: 'экскурсии, входные билеты, сафари, сёрф, дайвинг, массаж, аюрведа'},
  {id: 'shop', name: 'Покупки', color: '#c79a00', hint: 'сувениры, одежда, чай на подарок, аптека, косметика'},
  {id: 'other', name: 'Связь и прочее', color: '#7e6cb3', hint: 'сим-карта, интернет, чаевые, стирка, всё остальное'},
  {id: 'fees', name: 'Комиссии и обмен', color: '#9a6b4f', hint: 'комиссии банкомата, обменника, банка'},
  {id: 'flight', name: 'Перелёт и визы', color: '#6f8091', hint: 'авиабилеты, виза ETA, страховка — разовые траты', one: true}
];
const PROTECTED = new Set(['other', 'fees']);
const KW = {food: /еда|обед|ужин|завтрак|кафе|ресторан|вода|фрукт|кокос|кофе|пиво|роти|котту|карри|продукт|магазин/, transport: /тук|такси|поезд|автобус|байк|скутер|бензин|трансфер|pickme|uber|водител/,
  stay: /отел|гестх|вилл|жиль|ноч|airbnb|booking/, tours: /экскурс|вход|сафари|сёрф|серф|дайв|снорк|массаж|аюрвед|храм|форт|сигири/, shop: /сувенир|одежд|подар|аптек|крем|шорт|футбол|сарон/,
  other: /сим|интернет|связь|чаев|стирк/, fees: /комисс/, flight: /перел|авиа|самол|виза|eta|страхов/};
const DEF_ACCS = [{id: 'usd', name: 'Доллары', cur: 'USD', start: 0}, {id: 'lkr', name: 'Рупии', cur: 'LKR', start: 0}, {id: 'aed', name: 'Дирхамы', cur: 'AED', start: 0}];
const CURS = ['LKR', 'RUB', 'USD', 'AED', 'EUR'];
const SYM = {RUB: '₽', USD: '$', EUR: '€', LKR: 'Rs', AED: 'AED'};
const CUR_NAME = {LKR: 'Рупии', RUB: 'Рубли', USD: 'Доллары', AED: 'Дирхамы', EUR: 'Евро'};
const SRC = {voice: 'голосом', photo: 'по фото', text: 'текстом', hand: '', gpt: ''};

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
const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };

/* ---------- state ---------- */
const DEF = () => { const t = today(); return {start: t, end: addDays(t, 13), budget: 250000, base: 'RUB', people: 2, usdLKR: 300, usdRUB: 80, usdAED: 3.6725, eurUSD: 1.16, view: 'RUB', spendAcc: 'all', plans: '',
  provider: 'gemini', gKey: '', gModel: 'gemini-flash-latest', apiKey: '', model: 'gpt-5-mini', stt: 'gpt-4o-mini-transcribe', saved: false, cats: DEF_CATS.map(c => ({...c})), accounts: DEF_ACCS.map(a => ({...a})), defAcc: 'lkr', planned: [], ratesAt: 0, ratesSrc: ''}; };
let S = DEF(), E = [], X = [], D = [], Q = [], ST = null, askDel = null, tab = 'plan';

const isG = () => S.provider !== 'openai';
const aiKey = () => isG() ? S.gKey : S.apiKey;
const aiName = () => isG() ? 'Gemini' : 'GPT';

/* ---------- categories & accounts ---------- */
const catOf = id => S.cats.find(c => c.id === id) || S.cats.find(c => c.id === 'other') || S.cats[0];
const hasCat = id => S.cats.some(c => c.id === id);
const accOf = id => S.accounts.find(a => a.id === id);
const accFor = cur => S.accounts.find(a => a.cur === cur);
const accForSpend = cur => accFor(cur) || accOf(S.defAcc) || S.accounts[0];
const selAcc = () => accOf(S.spendAcc) || null;
const spendCur = () => (selAcc() || {}).cur || 'LKR';
/* an expense in a currency is paid only from an account in that currency: the selected one, the default one, the first one, or a new one */
const accForCur = cur => { const s = selAcc(), d = accOf(S.defAcc); return (s && s.cur === cur ? s : d && d.cur === cur ? d : accFor(cur) || {id: 'new:' + cur}).id; };
const nextColor = () => PALETTE.find(p => !S.cats.some(c => c.color === p)) || PALETTE[S.cats.length % PALETTE.length];
function newAccount(cur, name, start) {
  const a = {id: 'a' + uid(), name: name || CUR_NAME[cur] || cur, cur, start: start || 0};
  S.accounts.push(a); return a;
}
function migrate() {
  if (!Array.isArray(S.cats) || !S.cats.length) S.cats = DEF_CATS.map(c => ({...c}));
  for (const id of PROTECTED) if (!hasCat(id)) S.cats.push({...DEF_CATS.find(c => c.id === id)});
  if (!Array.isArray(S.accounts) || !S.accounts.length) S.accounts = DEF_ACCS.map(a => ({...a}));
  if (!accOf(S.defAcc)) S.defAcc = (accFor('LKR') || S.accounts[0]).id;
  if (S.spendAcc !== 'all' && !accOf(S.spendAcc)) S.spendAcc = 'all';
  if (!Array.isArray(S.planned)) S.planned = [];
  for (const p of S.planned) if (!hasCat(p.cat)) p.cat = 'other';
  /* first plan version stored price × qty; now the amount is the total and n is just "for how many" */
  for (const p of S.planned) if (p.qty != null) { p.amount = (+p.amount || 0) * (+p.qty || 1); p.n = +p.qty > 1 ? +p.qty : 0; p.unit = p.cat === 'stay' ? 'nights' : 'times'; delete p.qty; }
  for (const e of E) { if (!accOf(e.acc) || accOf(e.acc).cur !== e.cur) e.acc = (accFor(e.cur) || newAccount(e.cur)).id; if (!hasCat(e.cat)) e.cat = 'other'; }
  for (const x of X) {
    if (!accOf(x.fromAcc)) x.fromAcc = (accFor(x.fromCur) || newAccount(x.fromCur)).id;
    if (!accOf(x.toAcc)) x.toAcc = (accFor(x.toCur) || newAccount(x.toCur)).id;
    if (!accOf(x.feeAcc)) x.feeAcc = (accFor(x.feeCur) || accOf(x.fromAcc)).id;
    x.fromCur = accOf(x.fromAcc).cur; x.toCur = accOf(x.toAcc).cur; x.feeCur = accOf(x.feeAcc).cur;
  }
}

/* ---------- rates ---------- */
/* LKR rate: weighted average of the user's own exchanges into rupees, else the settings rate */
const R = {lkr: 0, n: 0};
const nonLkrUSD = (a, c) => c === 'USD' ? a : c === 'RUB' ? a / S.usdRUB : c === 'AED' ? a / S.usdAED : c === 'EUR' ? a * S.eurUSD : 0;
function recalcRate() {
  let l = 0, u = 0, n = 0;
  for (const x of X) {
    if (x.toCur === 'LKR' && x.fromCur !== 'LKR') { l += x.to; u += nonLkrUSD(x.from, x.fromCur); n++; }
    else if (x.fromCur === 'LKR' && x.toCur !== 'LKR') { l += x.from; u += nonLkrUSD(x.to, x.toCur); n++; }
  }
  R.lkr = u > 0 ? l / u : 0; R.n = n;
}
const lkr = () => R.lkr || S.usdLKR;
const toUSD = (a, c) => c === 'USD' ? a : c === 'LKR' ? a / lkr() : c === 'RUB' ? a / S.usdRUB : c === 'AED' ? a / S.usdAED : a * S.eurUSD;
const fromUSD = (u, c) => c === 'USD' ? u : c === 'LKR' ? u * lkr() : c === 'RUB' ? u * S.usdRUB : c === 'AED' ? u * S.usdAED : u / S.eurUSD;
const cc = (a, from, to) => from === to ? (+a || 0) : fromUSD(toUSD(+a || 0, from), to);
const conv = (a, c) => cc(a, c, S.base);
/* sums are kept in the budget currency; money() shows them in the currency picked in the header */
const view = () => CURS.includes(S.view) ? S.view : S.base;
const fmtCur = (n, c) => ((c === 'USD' || c === 'EUR' || c === 'AED') && Math.abs(n) < 1000 ? nf2.format(n) : nf.format(n)) + ' ' + SYM[c];
const money = n => { const v = view(); return nf.format(Math.round(cc(n, S.base, v))) + ' ' + SYM[v]; };
const moneyOrig = (n, c) => fmtCur(n, c);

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

/* ---------- stats & balances ---------- */
function stats() {
  const t = today(), total = Math.max(1, diff(S.start, S.end) + 1);
  const el = Math.max(0, Math.min(total, diff(S.start, t) + 1));
  let spent = 0, varIn = 0, todaySp = 0, pre = 0;
  const byCat = {}, byDay = new Array(total).fill(0);
  const add = (v, cat, date, one) => {
    spent += v; byCat[cat] = (byCat[cat] || 0) + v;
    const k = okDate(date) ? diff(S.start, date) : 0;
    if (k < 0) pre += v; else byDay[Math.min(k, total - 1)] += v;
    if (!one && k >= 0 && k < el) varIn += v;
    if (date === t) todaySp += v;
  };
  for (const e of E) add(conv(e.amount, e.cur), catOf(e.cat).id, e.date, catOf(e.cat).one);
  for (const x of X) if (x.fee > 0) add(conv(x.fee, x.feeCur), 'fees', x.date, false);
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
function balances() {
  const b = {};
  for (const a of S.accounts) b[a.id] = +a.start || 0;
  const sub = (id, amt, cur) => { const a = accOf(id); if (a) b[id] -= cc(amt, cur, a.cur); };
  for (const x of X) {
    if (b[x.fromAcc] != null) b[x.fromAcc] -= x.from;
    if (b[x.toAcc] != null) b[x.toAcc] += x.to;
    if (x.fee > 0) sub(x.feeAcc, x.fee, x.feeCur);
  }
  for (const e of E) sub(e.acc, e.amount, e.cur);
  return b;
}
const usedAcc = id => E.filter(e => e.acc === id).length + X.filter(x => x.fromAcc === id || x.toAcc === id || x.feeAcc === id).length;

/* ---------- hero + chart ---------- */
function meter(id, frac, label, over) {
  const m = $(id);
  m.classList.toggle('over', !!over);
  m.querySelector('b').style.width = Math.max(0, Math.min(100, frac * 100)) + '%';
  m.lastElementChild.textContent = label;
}
function renderHero() {
  const st = ST = stats();
  $('dates').textContent = shortF.format(dOf(S.start)) + ' — ' + shortF.format(dOf(S.end)) + ' · ' + S.people + ' ' + plural(S.people, 'человек', 'человека', 'человек');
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
  } else if (st.before) v = '<span>Прогноз по тратам появится с первого дня поездки. Пунктир — ровный расход до бюджета.</span>';
  $('verdict').innerHTML = v;
  drawChart();
}
const svg = $('chart');
function drawChart() {
  const st = ST; if (!st || tab !== 'plan') return;
  const W = Math.max(260, svg.clientWidth || 320), H = 190, pl = 4, pr = 4, pt = 18, pb = 22, tot = st.total, cum = st.cum, n = st.el;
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

/* ---------- plan tab ---------- */
const curOpts = sel => CURS.map(c => '<option value="' + c + '"' + (c === sel ? ' selected' : '') + '>' + c + '</option>').join('');
function fillPlan() {
  const f = document.activeElement;
  const set = (id, v) => { if (f !== $(id)) $(id).value = v; };
  set('pBudget', S.budget); if (f !== $('pBase')) $('pBase').innerHTML = curOpts(S.base);
  set('pPeople', S.people); set('pDays', diff(S.start, S.end) + 1); set('pStart', S.start); set('pEnd', S.end);
  if (f !== $('plans')) $('plans').value = S.plans || '';
}
function renderTiles() {
  const st = ST, days = st.total, ppl = Math.max(1, S.people);
  const t = (label, val, sub, cls) => '<div class="tile' + (cls ? ' ' + cls : '') + '"><span>' + esc(label) + '</span><b>' + esc(val) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>';
  let h = t('На всех в день', money(S.budget / days), days + ' ' + plural(days, 'день', 'дня', 'дней')) +
    t('На человека в день', money(S.budget / days / ppl), ppl + ' ' + plural(ppl, 'человек', 'человека', 'человек')) +
    t('На человека за поездку', money(S.budget / ppl), '') +
    t('Потрачено', money(st.spent), Math.round(st.spent / S.budget * 100) + '% бюджета');
  const pls = planSum();
  if (pls > 0) h += t('Запланировано', money(pls), 'на остальное ' + money((S.budget - pls) / days) + ' в день', S.budget - pls < 0 ? 'warn' : '');
  if (st.el > 0) {
    const plan = S.budget / days, good = st.avg <= plan;
    h += t('Тратите в день', money(st.avg), (good ? 'ниже плана на ' : 'выше плана на ') + money(Math.abs(plan - st.avg)), good ? 'good' : 'warn') +
      t('На человека в день', money(st.avg / ppl), 'по факту, без разовых трат');
    if (st.proj != null && !st.after) { const d = S.budget - st.proj; h += t('Прогноз на поездку', money(st.proj), d >= 0 ? 'запас ' + money(d) : 'не хватит ' + money(-d), d >= 0 ? 'good' : 'warn'); }
  }
  $('tiles').innerHTML = h;
}
function pMsg(t, err) { $('pMsg').textContent = t; $('pMsg').className = 'msg' + (err ? ' err' : ''); }
function savePlan(src) {
  const n = {budget: num($('pBudget').value), base: $('pBase').value, people: Math.round(num($('pPeople').value)), start: $('pStart').value, end: $('pEnd').value};
  const days = Math.round(num($('pDays').value));
  if (src === 'pDays' && okDate(n.start) && days >= 1 && days <= 366) { n.end = addDays(n.start, days - 1); $('pEnd').value = n.end; }
  if (src === 'pStart' && okDate(n.start) && days >= 1) { n.end = addDays(n.start, days - 1); $('pEnd').value = n.end; }
  const bad = !(n.budget > 0) ? 'Бюджет должен быть больше нуля.' : !(n.people >= 1) ? 'Сколько человек едет?' : !okDate(n.start) || !okDate(n.end) ? 'Укажите даты.' : diff(n.start, n.end) < 0 ? 'Конец поездки раньше начала.' : '';
  if (bad) { pMsg(bad, true); return; }
  pMsg('');
  Object.assign(S, n, {saved: true});
  persist(); render();
}
for (const id of ['pBudget', 'pBase', 'pPeople', 'pDays', 'pStart', 'pEnd']) $(id).addEventListener('change', () => savePlan(id));
let plansT;
$('plans').addEventListener('input', () => { S.plans = $('plans').value.slice(0, 1500); clearTimeout(plansT); plansT = setTimeout(persist, 500); });

/* ---------- categories summary + list ---------- */
function renderCats() {
  const a = selAcc();
  let byCat = ST.byCat, total = ST.spent;
  if (a) {
    byCat = {}; total = 0;
    const add = (c, v) => { byCat[c] = (byCat[c] || 0) + v; total += v; };
    for (const e of E) if (e.acc === a.id) add(catOf(e.cat).id, cc(e.amount, e.cur, a.cur));
    for (const x of X) if (x.fee > 0 && x.feeAcc === a.id) add('fees', cc(x.fee, x.feeCur, a.cur));
  }
  $('catH').textContent = a ? 'По категориям · ' + a.name : 'По категориям';
  const st = {spent: total}, rows = S.cats.map(c => [c, byCat[c.id] || 0]).filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]);
  if (!rows.length) { $('cats').innerHTML = '<p class="empty">Появится после первых трат.</p>'; return; }
  const max = rows[0][1];
  $('cats').innerHTML = rows.map(([c, v]) => '<div class="cat"><span>' + esc(c.name) + '</span><i><b style="width:' + (v / max * 100) + '%;background:' + esc(c.color) + '"></b></i><span class="num">' + esc(a ? fmtCur(v, a.cur) : money(v)) + ' <small>' + Math.round(v / st.spent * 100) + '%</small></span></div>').join('');
}
const sorted = () => [...E].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.at || 0) - (a.at || 0));
function renderList() {
  const sa = selAcc();
  $('listH').textContent = sa ? 'Движения по счёту «' + sa.name + '»' : 'Все траты';
  const rows = (sa ? E.filter(e => e.acc === sa.id) : E).map(e => ({e, date: e.date, at: e.at}));
  if (sa) for (const x of X) if (x.fromAcc === sa.id || x.toAcc === sa.id || (x.fee > 0 && x.feeAcc === sa.id)) rows.push({x, date: x.date, at: x.at});
  rows.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.at || 0) - (a.at || 0));
  if (!rows.length) { $('list').innerHTML = '<p class="empty">' + (sa ? 'По этому счёту пока ничего нет.' : 'Пока ни одной траты. Нажмите «Голос» и скажите, на что потратили, или сфотографируйте чек.') + '</p>'; return; }
  const groups = new Map();
  for (const r of rows) { const k = r.date || ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  const many = S.accounts.length > 1 && !sa;
  let h = '';
  for (const [d, rs] of groups) {
    const items = rs.filter(r => r.e).map(r => r.e);
    const sum = sa ? items.reduce((a, e) => a + e.amount, 0) : items.reduce((a, e) => a + conv(e.amount, e.cur), 0);
    h += '<div class="day"><div class="dayh"><span>' + esc(okDate(d) ? dayF.format(dOf(d)) : 'без даты') + '</span><span class="num">' + (items.length ? esc(sa ? fmtCur(sum, sa.cur) : money(sum)) : '') + '</span></div>';
    for (const r of rs) {
      if (r.x) {
        const x = r.x, delta = (x.toAcc === sa.id ? x.to : 0) - (x.fromAcc === sa.id ? x.from : 0) - (x.fee > 0 && x.feeAcc === sa.id ? cc(x.fee, x.feeCur, sa.cur) : 0);
        h += '<div class="it"><span class="dot" style="background:' + esc(catOf('fees').color) + '"></span><button class="what" data-xgo="' + esc(x.id) + '"><b>Обмен ' + esc(moneyOrig(x.from, x.fromCur)) + ' → ' + esc(moneyOrig(x.to, x.toCur)) + '</b><small>' +
          esc([x.note, x.fee > 0 ? 'комиссия ' + moneyOrig(x.fee, x.feeCur) : ''].filter(Boolean).join(' · ')) + '</small></button><span class="amt num ' + (delta >= 0 ? 'pos' : 'neg') + '">' + (delta >= 0 ? '+' : '−') + esc(fmtCur(Math.abs(delta), sa.cur)) + '</span><span></span></div>';
        continue;
      }
      const e = r.e;
      const c = catOf(e.cat), a = accOf(e.acc), meta = [c.name, many && a ? a.name : '', SRC[e.src]].filter(Boolean).join(' · ');
      h += '<div class="it"><span class="dot" style="background:' + esc(c.color) + '"></span><button class="what" data-edit="' + esc(e.id) + '"><b>' + esc(e.note || c.name) + '</b><small>' + esc(meta) + '</small></button><span class="amt num">' + esc(moneyOrig(e.amount, e.cur)) + (e.cur !== view() ? '<small>≈ ' + esc(money(conv(e.amount, e.cur))) + '</small>' : '') + '</span><button class="x" data-del="' + esc(e.id) + '" aria-label="Удалить">×</button>';
      if (askDel === e.id) h += '<div class="confirm"><span>Удалить эту трату?</span><button class="btn" data-yes="' + esc(e.id) + '">Удалить</button><button class="btn" data-no="1">Нет</button></div>';
      h += '</div>';
    }
    h += '</div>';
  }
  $('list').innerHTML = h;
}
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
  if (b.dataset.xgo) { setTab('xch'); editX(b.dataset.xgo); return; }
  if (b.dataset.edit) {
    const e = E.find(x => x.id === b.dataset.edit); if (!e) return;
    D = D.filter(d => !d.id).concat([{...e}]);
    persist(); renderDrafts();
    $('addH').scrollIntoView({behavior: 'smooth'});
  }
});

/* ---------- exchange tab ---------- */
const accOpts = (sel, extra) => S.accounts.map(a => '<option value="' + esc(a.id) + '"' + (a.id === sel ? ' selected' : '') + '>' + esc(a.name) + ' · ' + a.cur + '</option>').join('') +
  (extra && String(sel).startsWith('new:') ? '<option value="' + esc(sel) + '" selected>+ новый счёт ' + esc(sel.slice(4)) + '</option>' : '');
let xEdit = null;
function fillXSelects() {
  const keep = id => $(id).value;
  const f = keep('xFromAcc') || (accFor('USD') || S.accounts[0]).id, t = keep('xToAcc') || (accFor('LKR') || S.accounts[S.accounts.length > 1 ? 1 : 0]).id, fe = keep('xFeeAcc') || t;
  $('xFromAcc').innerHTML = accOpts(accOf(f) ? f : S.accounts[0].id);
  $('xToAcc').innerHTML = accOpts(accOf(t) ? t : S.accounts[0].id);
  $('xFeeAcc').innerHTML = accOpts(accOf(fe) ? fe : $('xToAcc').value);
  $('defAcc').innerHTML = accOpts(S.defAcc);
  $('aCur').innerHTML = curOpts($('aCur').value || 'RUB');
  if (!$('xDate').value) $('xDate').value = today();
  xRateText();
}
function xRateText() {
  const fa = accOf($('xFromAcc').value), ta = accOf($('xToAcc').value), f = num($('xFrom').value), t = num($('xTo').value);
  if (!fa || !ta || !(f > 0) || !(t > 0) || fa.cur === ta.cur) { $('xRate').textContent = ''; return; }
  const big = t / f >= 1 ? '1 ' + fa.cur + ' = ' + nf2.format(t / f) + ' ' + ta.cur : '1 ' + ta.cur + ' = ' + nf2.format(f / t) + ' ' + fa.cur;
  const ref = cc(f, fa.cur, ta.cur), loss = ref > 0 ? (1 - t / ref) * 100 : 0;
  $('xRate').textContent = 'Курс: ' + big + (Math.abs(loss) >= 0.5 && !(ta.cur === 'LKR' && R.lkr) ? (loss > 0 ? ' · хуже курса из настроек на ' : ' · лучше курса из настроек на ') + nf2.format(Math.abs(loss)) + '%' : '');
}
for (const id of ['xFrom', 'xTo', 'xFromAcc', 'xToAcc']) $(id).addEventListener('input', xRateText);
$('xFromAcc').addEventListener('change', () => { if (!num($('xFee').value)) $('xFeeAcc').value = $('xFromAcc').value; });
function xMsg(t, err) { $('xMsg').textContent = t; $('xMsg').className = 'msg' + (err ? ' err' : ''); }
function xProblem(d) {
  return !(num(d.from) > 0) ? 'Сколько отдали?' : !(num(d.to) > 0) ? 'Сколько получили?' :
    d.fromAcc === d.toAcc ? 'Счета «откуда» и «куда» совпадают.' :
    (accOf(d.fromAcc) || {}).cur === (accOf(d.toAcc) || {}).cur && accOf(d.fromAcc) ? 'У обоих счетов одна валюта: это перевод, а не обмен.' : '';
}
function resolveAcc(v, made) {
  if (accOf(v)) return v;
  if (String(v).startsWith('new:')) { const cur = v.slice(4); if (!made[cur]) made[cur] = (accFor(cur) || newAccount(cur)).id; return made[cur]; }
  return S.accounts[0].id;
}
function xRecord(d, made) {
  const fromAcc = resolveAcc(d.fromAcc, made), toAcc = resolveAcc(d.toAcc, made), feeAcc = d.feeAcc ? resolveAcc(d.feeAcc, made) : fromAcc;
  return {id: d.id || uid(), from: num(d.from), fromAcc, fromCur: accOf(fromAcc).cur, to: num(d.to), toAcc, toCur: accOf(toAcc).cur,
    fee: num(d.fee) > 0 ? num(d.fee) : 0, feeAcc, feeCur: accOf(feeAcc).cur, note: String(d.note || '').trim().slice(0, 80), date: okDate(d.date) ? d.date : today(), at: d.at || Date.now(), src: d.src || 'hand'};
}
function putX(rec) { const i = X.findIndex(x => x.id === rec.id); if (i >= 0) X[i] = rec; else X.push(rec); return i >= 0; }
$('xSave').onclick = () => {
  const d = {id: xEdit, from: $('xFrom').value, fromAcc: $('xFromAcc').value, to: $('xTo').value, toAcc: $('xToAcc').value, fee: $('xFee').value, feeAcc: $('xFeeAcc').value, date: $('xDate').value, note: $('xNote').value, at: xEdit && (X.find(x => x.id === xEdit) || {}).at};
  const p = xProblem(d); if (p) { xMsg(p, true); return; }
  const edited = putX(xRecord(d, {}));
  xClear(); persist(); render(); toast(edited ? 'Обмен изменён' : 'Обмен сохранён');
};
function xClear() { xEdit = null; for (const id of ['xFrom', 'xTo', 'xFee', 'xNote']) $(id).value = ''; $('xDate').value = today(); $('xH').textContent = 'Новый обмен'; $('xSave').textContent = 'Сохранить обмен'; $('xCancel').hidden = true; xMsg(''); xRateText(); }
$('xCancel').onclick = xClear;
function renderX() {
  if (!R.n) $('xSum').textContent = X.length ? '' : 'Обменов пока нет.';
  else $('xSum').textContent = 'Средний курс по ' + R.n + ' ' + plural(R.n, 'обмену', 'обменам', 'обменам') + ': 1 USD ≈ ' + nf.format(R.lkr) + ' Rs. Траты в рупиях пересчитываются по нему.';
  const fees = X.reduce((a, x) => a + (x.fee > 0 ? conv(x.fee, x.feeCur) : 0), 0);
  if (fees > 0) $('xSum').textContent += ' Комиссии всего: ' + money(fees) + '.';
  $('xList').innerHTML = [...X].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.at || 0) - (a.at || 0)).map(x => {
    const fa = accOf(x.fromAcc), ta = accOf(x.toAcc), r = x.to / x.from;
    return '<div class="it"><span class="dot" style="background:' + esc(catOf('fees').color) + '"></span><button class="what" data-xedit="' + esc(x.id) + '"><b>' + esc(moneyOrig(x.from, x.fromCur)) + ' → ' + esc(moneyOrig(x.to, x.toCur)) + '</b><small>' +
      esc([okDate(x.date) ? shortF.format(dOf(x.date)) : '', (fa ? fa.name : '') + ' → ' + (ta ? ta.name : ''), x.note, x.fee > 0 ? 'комиссия ' + moneyOrig(x.fee, x.feeCur) : ''].filter(Boolean).join(' · ')) + '</small></button><span class="amt num">' +
      esc(nf2.format(r >= 1 ? r : 1 / r)) + '<small>' + esc(r >= 1 ? x.toCur + ' за 1 ' + x.fromCur : x.fromCur + ' за 1 ' + x.toCur) + '</small></span><button class="x" data-xdel="' + esc(x.id) + '" aria-label="Удалить обмен">×</button>' +
      (askDel === 'x:' + x.id ? '<div class="confirm"><span>Удалить этот обмен?</span><button class="btn" data-xyes="' + esc(x.id) + '">Удалить</button><button class="btn" data-xno="1">Нет</button></div>' : '') + '</div>';
  }).join('');
}
$('xList').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.xdel) { askDel = 'x:' + b.dataset.xdel; renderX(); return; }
  if (b.dataset.xno) { askDel = null; renderX(); return; }
  if (b.dataset.xyes) { const gone = X.find(x => x.id === b.dataset.xyes); X = X.filter(x => x.id !== b.dataset.xyes); askDel = null; persist(); render(); toast('Обмен удалён', () => { if (gone) X.push(gone); }); return; }
  if (b.dataset.xedit) editX(b.dataset.xedit);
});
function editX(id) {
  {
    const x = X.find(y => y.id === id); if (!x) return;
    xEdit = x.id; $('xFrom').value = x.from; $('xTo').value = x.to; $('xFee').value = x.fee || ''; $('xDate').value = x.date; $('xNote').value = x.note || '';
    $('xFromAcc').value = x.fromAcc; $('xToAcc').value = x.toAcc; $('xFeeAcc').value = x.feeAcc;
    $('xH').textContent = 'Изменить обмен'; $('xSave').textContent = 'Сохранить изменения'; $('xCancel').hidden = false; xRateText();
    setTimeout(() => $('xH').scrollIntoView({behavior: 'smooth'}), 30);
  }
}

/* ---------- account switcher on the spend tab ---------- */
function renderAccSw() {
  const b = balances(), s = S.spendAcc, st = ST || stats();
  const rest = cc(S.budget - st.spent, S.base, 'RUB'), budRub = cc(S.budget, S.base, 'RUB');
  const got = id => X.reduce((t, x) => t + (x.toAcc === id ? x.to : 0), 0);
  const chip = (id, name, val, sub, neg) => '<button data-sw="' + esc(id) + '" aria-pressed="' + (s === id) + '"><span>' + esc(name) + '</span><b class="' + (neg ? 'neg' : '') + '">' + esc(val) + '</b><small>' + esc(sub || '\u00a0') + '</small></button>';
  $('accSw').innerHTML = chip('all', 'Бюджет, ₽', fmtCur(rest, 'RUB'), 'из ' + fmtCur(budRub, 'RUB'), rest < 0) +
    S.accounts.map(a => { const v = b[a.id] || 0, g = got(a.id); return chip(a.id, a.name, fmtCur(v, a.cur), a.start ? 'в начале ' + fmtCur(a.start, a.cur) : g ? 'обменяно ' + fmtCur(g, a.cur) : '', v < -0.005); }).join('');
  requestAnimationFrame(() => {
    const c = $('accSw'), on = c.querySelector('[aria-pressed=true]'); if (!on || !c.clientWidth) return;
    const r = on.getBoundingClientRect(), cr = c.getBoundingClientRect();
    if (r.left < cr.left || r.right > cr.right) c.scrollLeft += r.left - cr.left - (cr.width - r.width) / 2;
  });
  const a = selAcc();
  if (!a) {
    const cash = S.accounts.reduce((t, x) => t + cc(b[x.id] || 0, x.cur, 'RUB'), 0), any = S.accounts.some(x => x.start) || X.length;
    $('accHint').innerHTML = '<span>Сколько осталось от бюджета: бюджет минус все траты и комиссии.' + (any ? ' Денег на счетах сейчас ≈ ' + esc(fmtCur(cash, 'RUB')) + '.' : '') + ' <button class="link" data-goplan="1">Изменить бюджет</button></span>';
    return;
  }
  $('accHint').innerHTML = '<span>Траты в ' + a.cur + ' списываются только с этого счёта' + (X.some(x => x.fromAcc === a.id || x.toAcc === a.id) ? ', обмены его пополняют или уменьшают' : '') + '.</span>' +
    '<div class="startrow"><label for="swStart">На начало поездки</label><input id="swStart" inputmode="decimal" placeholder="0" value="' + esc(a.start || '') + '"><span>' + esc(SYM[a.cur]) + '</span><button class="btn" data-swsave="' + esc(a.id) + '">Сохранить</button></div>';
}
function saveStart(id) {
  const a = accOf(id), v = num($('swStart').value);
  if (!a || !(v >= 0)) { toast('Введите сумму числом'); return; }
  if (v === (+a.start || 0)) return;
  a.start = v; persist(); render(); toast('«' + a.name + '»: в начале ' + fmtCur(v, a.cur));
}
$('accSw').addEventListener('click', e => {
  const b = e.target.closest('[data-sw]'); if (!b || b.dataset.sw === S.spendAcc) return;
  S.spendAcc = b.dataset.sw; askDel = null; persist(); renderAccSw(); renderCats(); renderList();
});
$('accHint').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.goplan) setTab('plan');
  if (b.dataset.swsave) saveStart(b.dataset.swsave);
});
$('accHint').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'swStart') { e.preventDefault(); saveStart(S.spendAcc); } });

/* ---------- accounts ---------- */
let accEdit = null;
function renderAccounts() {
  const b = balances();
  let total = 0;
  $('accList').innerHTML = S.accounts.map(a => {
    const bal = b[a.id] || 0; total += cc(bal, a.cur, S.base);
    const used = usedAcc(a.id);
    let h = '<div class="it"><span class="dot" style="background:' + (a.id === S.defAcc ? 'var(--acc)' : 'var(--line)') + '"></span><button class="what" data-aedit="' + esc(a.id) + '"><b>' + esc(a.name) + '</b><small>' + esc(a.cur + (a.start ? ' · в начале ' + fmtCur(a.start, a.cur) : ' · начальный остаток не задан') + (a.id === S.defAcc ? ' · по умолчанию для трат' : '')) + '</small></button><span class="amt num' + (bal < 0 ? ' neg' : '') + '">' + esc(fmtCur(bal, a.cur)) + (a.cur !== view() ? '<small>≈ ' + esc(money(cc(bal, a.cur, S.base))) + '</small>' : '') + '</span><span></span>';
    if (accEdit === a.id) h += '<div class="edit"><div class="acts3"><input id="eaName" value="' + esc(a.name) + '" aria-label="Название"><span class="hint">' + a.cur + '</span><input id="eaStart" inputmode="decimal" value="' + esc(a.start || '') + '" placeholder="Остаток" aria-label="Начальный остаток"></div><div class="row"><button class="btn primary" data-asave="' + esc(a.id) + '">Сохранить</button>' + (used ? '' : '<button class="btn ghost-bad" data-adel="' + esc(a.id) + '">Удалить счёт</button>') + '<button class="btn" data-ano="1">Отмена</button></div>' + (used ? '<p class="hint">Счёт нельзя удалить: на нём ' + used + ' ' + plural(used, 'запись', 'записи', 'записей') + '.</p>' : '') + '</div>';
    return h + '</div>';
  }).join('');
  $('accSum').textContent = 'Всего на счетах ≈ ' + money(total) + (Object.values(b).some(v => v < 0) ? '. Минус на счёте значит, что не задан начальный остаток или забыт обмен.' : '');
}
function aMsg(t, err) { $('aMsg').textContent = t; $('aMsg').className = 'msg' + (err ? ' err' : ''); }
$('accList').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.aedit) { accEdit = accEdit === b.dataset.aedit ? null : b.dataset.aedit; renderAccounts(); return; }
  if (b.dataset.ano) { accEdit = null; renderAccounts(); return; }
  if (b.dataset.asave) {
    const a = accOf(b.dataset.asave); if (!a) return;
    a.name = $('eaName').value.trim().slice(0, 40) || a.name; a.start = num($('eaStart').value) || 0;
    accEdit = null; persist(); render(); toast('Счёт сохранён'); return;
  }
  if (b.dataset.adel) {
    if (S.accounts.length < 2) { aMsg('Нужен хотя бы один счёт.', true); return; }
    S.accounts = S.accounts.filter(a => a.id !== b.dataset.adel);
    if (!accOf(S.defAcc)) S.defAcc = S.accounts[0].id;
    accEdit = null; persist(); render(); toast('Счёт удалён');
  }
});
$('aAdd').onclick = () => {
  const name = $('aName').value.trim(), cur = $('aCur').value;
  if (!name) { aMsg('Как назвать счёт?', true); $('aName').focus(); return; }
  newAccount(cur, name.slice(0, 40), num($('aStart').value) || 0);
  $('aName').value = ''; $('aStart').value = ''; aMsg(''); persist(); render(); toast('Счёт добавлен');
};
$('defAcc').addEventListener('change', () => { S.defAcc = $('defAcc').value; persist(); render(); });

/* ---------- category editor ---------- */
let catDel = null;
function renderCatEdit() {
  $('catEdit').innerHTML = S.cats.map(c => {
    const n = E.filter(e => e.cat === c.id).length;
    return '<div style="display:grid;gap:6px"><div class="cedit"><button class="swatch" data-color="' + esc(c.id) + '" style="background:' + esc(c.color) + '" aria-label="Сменить цвет"></button><input data-cname="' + esc(c.id) + '" value="' + esc(c.name) + '" aria-label="Название категории">' +
      (PROTECTED.has(c.id) ? '<span></span>' : '<button class="x" data-cdel="' + esc(c.id) + '" aria-label="Удалить категорию">×</button>') + '</div>' +
      '<input data-chint="' + esc(c.id) + '" value="' + esc(c.hint || '') + '" placeholder="Подсказка для ИИ: что сюда относится" aria-label="Подсказка">' +
      (catDel === c.id ? '<div class="confirm"><span>Удалить «' + esc(c.name) + '»?' + (n ? ' ' + n + ' ' + plural(n, 'трата перейдёт', 'траты перейдут', 'трат перейдут') + ' в «' + esc(catOf('other').name) + '».' : '') + '</span><button class="btn bad" data-cyes="' + esc(c.id) + '">Удалить</button><button class="btn" data-cno="1">Нет</button></div>' : '') + '</div>';
  }).join('');
}
$('catEdit').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.color) { const c = catOf(b.dataset.color), i = PALETTE.indexOf(c.color); c.color = PALETTE[(i + 1) % PALETTE.length]; persist(); renderCatEdit(); renderCats(); renderList(); return; }
  if (b.dataset.cdel) { catDel = b.dataset.cdel; renderCatEdit(); return; }
  if (b.dataset.cno) { catDel = null; renderCatEdit(); return; }
  if (b.dataset.cyes) { deleteCat(b.dataset.cyes); catDel = null; persist(); render(); toast('Категория удалена'); }
});
$('catEdit').addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.cname) { const v = t.value.trim().slice(0, 40); if (v) { catOf(t.dataset.cname).name = v; persist(); renderCats(); renderList(); } else t.value = catOf(t.dataset.cname).name; }
  if (t.dataset.chint != null) { catOf(t.dataset.chint).hint = t.value.trim().slice(0, 200); persist(); }
});
function addCat(name, hint) {
  name = String(name || '').trim().slice(0, 40);
  if (!name || S.cats.some(c => c.name.toLowerCase() === name.toLowerCase())) return null;
  const c = {id: 'c' + uid(), name, color: nextColor(), hint: String(hint || '').slice(0, 200)};
  S.cats.splice(S.cats.findIndex(x => x.id === 'other'), 0, c);
  return c;
}
function deleteCat(id) {
  if (PROTECTED.has(id) || !hasCat(id)) return false;
  for (const e of E) if (e.cat === id) e.cat = 'other';
  for (const d of D) if (d.cat === id) d.cat = 'other';
  S.cats = S.cats.filter(c => c.id !== id);
  return true;
}
$('addCat').onclick = () => {
  const c = addCat($('newCat').value);
  if (!c) { toast($('newCat').value.trim() ? 'Такая категория уже есть' : 'Напишите название категории'); return; }
  $('newCat').value = ''; persist(); render(); toast('Категория «' + c.name + '» добавлена');
};

/* ---------- toast ---------- */
let tt, undoFn = null;
function toast(t, undo) {
  $('toastT').textContent = t; $('toastB').hidden = !undo; $('toast').hidden = false; undoFn = undo || null;
  clearTimeout(tt); tt = setTimeout(() => { $('toast').hidden = true; undoFn = null; }, undo ? 10000 : 2600);
}
$('toastB').onclick = async () => { const f = undoFn; undoFn = null; $('toast').hidden = true; if (!f) return; await f(); persist(); render(); renderDrafts(); renderQueue(); };

/* ---------- tabs & display currency ---------- */
function setTab(t) {
  tab = t; document.body.dataset.tab = t;
  for (const b of document.querySelectorAll('#tabs button')) { if (b.dataset.t === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  if (t === 'plan') drawChart();
  scrollTo(0, 0);
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (b) setTab(b.dataset.t); });
$('curSw').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b || b.dataset.v === view()) return;
  S.view = b.dataset.v; persist(); render();
});

/* ---------- settings ---------- */
function fillSettings() {
  fillRates();
  $('sKey').value = S.apiKey; $('sModel').value = S.model; $('sStt').value = S.stt;
  $('sProv').value = isG() ? 'gemini' : 'openai'; $('sGKey').value = S.gKey; $('sGModel').value = S.gModel;
  provUI();
}
function provUI() {
  const g = $('sProv').value !== 'openai';
  for (const el of document.querySelectorAll('.pG')) el.hidden = !g;
  for (const el of document.querySelectorAll('.pO')) el.hidden = g;
}
$('sProv').addEventListener('change', () => { provUI(); setMsg(''); });
function setMsg(t, err) { $('setMsg').textContent = t; $('setMsg').className = 'msg' + (err ? ' err' : ''); }
$('saveSet').onclick = () => {
  const n = {usdLKR: num($('sLKR').value), usdRUB: num($('sRUB').value), usdAED: num($('sAED').value), eurUSD: num($('sEUR').value),
    provider: $('sProv').value === 'openai' ? 'openai' : 'gemini', gKey: $('sGKey').value.trim(), gModel: $('sGModel').value.trim().replace(/^models\//, '') || 'gemini-flash-latest',
    apiKey: $('sKey').value.trim(), model: $('sModel').value.trim() || 'gpt-5-mini', stt: $('sStt').value.trim() || 'gpt-4o-mini-transcribe'};
  if (!(n.usdLKR > 0 && n.usdRUB > 0 && n.usdAED > 0 && n.eurUSD > 0)) { setMsg('Курсы должны быть больше нуля.', true); return; }
  Object.assign(S, n);
  persist(); render(); setMsg(''); $('welcome').hidden = !!aiKey(); toast('Настройки сохранены');
  processQueue();
};
$('testKey').onclick = async () => {
  if ($('sProv').value !== 'openai') {
    const key = $('sGKey').value.trim();
    if (!key) { setMsg('Вставьте ключ Gemini из aistudio.google.com.', true); return; }
    setMsg('Проверяю…');
    try {
      const names = await gemModels(key), want = $('sGModel').value.trim().replace(/^models\//, '') || 'gemini-flash-latest';
      let note = '';
      if (!names.includes(want)) { const best = pickFlash(names); if (best) { $('sGModel').value = best; note = ' Модель «' + want + '» недоступна, выбрал ' + best + '.'; } }
      setMsg('Ключ работает.' + note + ' Не забудьте нажать «Сохранить».');
    } catch (e) { setMsg(errText(e, true), true); }
    return;
  }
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
const catSel = (id, v) => '<select id="' + id + '" aria-label="Категория">' + opts(S.cats.map(c => [c.id, c.name]), v) + '</select>';
const accSel = (id, v, label) => '<select id="' + id + '" aria-label="' + label + '">' + accOpts(v, true) + '</select>';
const eDraft = (d, i) => '<div class="draft">' + (d.id ? '<span class="dhead">Изменить трату</span>' : '') +
  '<div class="r1 r1a"><input id="d' + i + '-amount" inputmode="decimal" placeholder="Сумма" aria-label="Сумма" value="' + esc(d.amount) + '">' + accSel('d' + i + '-acc', d.acc, 'Счёт и валюта') + '<button class="x" data-rm="' + i + '" aria-label="Убрать строку">×</button></div>' +
  '<div class="r2">' + catSel('d' + i + '-cat', d.cat) + '<input type="date" id="d' + i + '-date" aria-label="Дата" value="' + esc(d.date) + '"></div>' +
  '<input id="d' + i + '-note" placeholder="Что это" aria-label="Описание" value="' + esc(d.note) + '"></div>';
const xDraft = (d, i) => '<div class="draft xd"><span class="dhead">' + (d.id ? 'Изменить обмен' : 'Обмен валюты') + '</span>' +
  '<div class="xrow"><label>Отдал<input id="d' + i + '-from" inputmode="decimal" value="' + esc(d.from) + '"></label><label>Со счёта' + accSel('d' + i + '-fromAcc', d.fromAcc, 'Со счёта') + '</label></div>' +
  '<div class="xrow"><label>Получил<input id="d' + i + '-to" inputmode="decimal" value="' + esc(d.to) + '"></label><label>На счёт' + accSel('d' + i + '-toAcc', d.toAcc, 'На счёт') + '</label></div>' +
  '<div class="xrow"><label>Комиссия<input id="d' + i + '-fee" inputmode="decimal" placeholder="0" value="' + esc(d.fee) + '"></label><label>Со счёта' + accSel('d' + i + '-feeAcc', d.feeAcc, 'Комиссия со счёта') + '</label></div>' +
  '<div class="xrow"><input type="date" id="d' + i + '-date" aria-label="Дата" value="' + esc(d.date) + '"><input id="d' + i + '-note" placeholder="Где: банкомат, обменник" aria-label="Где менял" value="' + esc(d.note) + '"></div>' +
  '<button class="btn" data-rm="' + i + '">Убрать</button></div>';
function renderDrafts() {
  $('drafts').innerHTML = D.map((d, i) => d.type === 'x' ? xDraft(d, i) : eDraft(d, i)).join('');
  $('draftBar').hidden = !D.length;
  $('saveDrafts').textContent = D.some(d => d.id) && D.length === 1 ? 'Сохранить изменения' : D.length > 1 ? 'Сохранить все ' + D.length : 'Сохранить';
  $('addRow').hidden = D.length === 1 && D[0].id;
  if (!D.length) $('heard').hidden = true;
}
let draftSave;
function onDraft(e) {
  const m = e.target.id.match(/^d(\d+)-(\w+)$/);
  if (!m || !D[m[1]]) return;
  const d = D[m[1]], f = m[2], v = e.target.value;
  if (f === 'acc') d.cur = accOf(v) ? accOf(v).cur : String(v).startsWith('new:') ? v.slice(4) : d.cur;
  d[f] = v;
  clearTimeout(draftSave); draftSave = setTimeout(persist, 400);
}
$('drafts').addEventListener('input', onDraft);
$('drafts').addEventListener('change', onDraft);
$('drafts').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; D.splice(+b.dataset.rm, 1); persist(); renderDrafts(); });
const blank = src => { const a = selAcc() || accOf(S.defAcc) || S.accounts[0]; return {amount: '', cur: a.cur, acc: a.id, cat: 'food', note: '', date: today(), src}; };
function addBlank() { D.push(blank('hand')); persist(); renderDrafts(); $('d' + (D.length - 1) + '-amount').focus(); }
$('hand').onclick = addBlank;
$('addRow').onclick = addBlank;
$('cancelDrafts').onclick = () => { D = []; persist(); renderDrafts(); say(''); };
$('saveDrafts').onclick = () => {
  for (let i = 0; i < D.length; i++) {
    const d = D[i];
    if (d.type === 'x') { const p = xProblem(d); if (p) { say('Обмен в строке ' + (i + 1) + ': ' + p, true); return; } }
    else if (!(num(d.amount) > 0)) { say('Укажите сумму в строке ' + (i + 1) + '.', true); $('d' + i + '-amount').focus(); return; }
  }
  let edited = 0; const made = {}, touched = new Set();
  for (const d of D) {
    if (d.type === 'x') { const xr = xRecord(d, made); if (putX(xr)) edited++; touched.add(xr.fromAcc); touched.add(xr.feeAcc); continue; }
    const acc = resolveAcc(d.acc, made); touched.add(acc);
    const rec = {id: d.id || uid(), amount: num(d.amount), cur: accOf(acc).cur, acc, cat: hasCat(d.cat) ? d.cat : 'other', note: String(d.note || '').trim().slice(0, 80), date: okDate(d.date) ? d.date : today(), at: d.at || Date.now(), src: d.src || 'hand'};
    const i = E.findIndex(e => e.id === rec.id);
    if (i >= 0) { E[i] = rec; edited++; } else E.push(rec);
  }
  const n = D.length;
  D = []; $('say').value = ''; persist(); renderDrafts(); render(); say('');
  const bal = balances(), neg = [...touched].map(accOf).find(a => a && bal[a.id] < -0.005);
  toast((edited && n === 1 ? 'Изменено' : n === 1 ? 'Сохранено' : 'Сохранено записей: ' + n) + (neg ? '. На счёте «' + neg.name + '» минус ' + fmtCur(-bal[neg.id], neg.cur) + ': запишите обмен или поправьте остаток' : ''));
};
function say(t, err) { $('msg').textContent = t; $('msg').className = 'msg' + (err ? ' err' : ''); }
const curOf = (v, def) => { const c = String(v || '').toUpperCase(); return CURS.includes(c) ? c : def; };
function norm(o, src, date) {
  const a = num(o && o.amount), cur = curOf(o && o.currency, spendCur());
  const acc = accOf(o && o.account) && accOf(o.account).cur === cur ? o.account : accForCur(cur);
  return {amount: a > 0 ? Math.round(a * 100) / 100 : '', cur, acc, cat: hasCat(o && o.category) ? o.category : 'other',
    note: String(o && o.note || '').slice(0, 80), date: okDate(o && o.date) ? o.date : (date || today()), src};
}
function normX(o, src, date) {
  const f = num(o && o.from_amount), t = num(o && o.to_amount), fee = num(o && o.fee);
  const fc = curOf(o && o.from_currency, 'USD'), tc = curOf(o && o.to_currency, 'LKR'), ec = curOf(o && o.fee_currency, tc);
  const pick = (id, cur) => accOf(id) ? id : (accFor(cur) || {id: 'new:' + cur}).id;
  const fromAcc = pick(o && o.from_account, fc), toAcc = pick(o && o.to_account, tc);
  const feeAcc = accOf(o && o.fee_account) ? o.fee_account : ec === fc ? fromAcc : ec === tc ? toAcc : pick(null, ec);
  return {type: 'x', from: f > 0 ? f : '', fromAcc, to: t > 0 ? t : '', toAcc, fee: fee > 0 ? fee : '', feeAcc,
    note: String(o && o.note || '').slice(0, 80), date: okDate(o && o.date) ? o.date : (date || today()), src};
}
function addDrafts(res, src, date) {
  const ex = (res && Array.isArray(res.expenses) ? res.expenses : []).map(o => norm(o, src, date)).filter(d => d.amount !== '');
  const xs = (res && Array.isArray(res.exchanges) ? res.exchanges : []).map(o => normX(o, src, date)).filter(d => d.from !== '' && d.to !== '');
  D = D.concat(xs, ex); persist(); renderDrafts();
  return ex.length + xs.length;
}

/* ---------- offline text parser ---------- */
const curWord = w => /руб|₽|rub/i.test(w) ? 'RUB' : /долл|бакс|\$|usd/i.test(w) ? 'USD' : /евро|€|eur/i.test(w) ? 'EUR' : /дирх|aed/i.test(w) ? 'AED' : /рупи|lkr|rs/i.test(w) ? 'LKR' : '';
function localExchange(text, base) {
  if (!/поменял|обменял|обмен|снял|банкомат|atm/i.test(text)) return null;
  const re = /(\d[\d\s]*(?:[.,]\d+)?)\s*(к\b|k\b|тыс\S*|тыщ\S*)?\s*(руб\S*|₽|долл\S*|бакс\S*|\$|евро|€|дирх\S*|aed|рупи\S*|lkr|usd|eur|rs\b)?/gi;
  const ms = [...text.matchAll(re)].filter(m => m[1].trim()).map(m => ({a: parseFloat(m[1].replace(/\s/g, '').replace(',', '.')) * (m[2] ? 1000 : 1), c: curWord(m[3] || '')}));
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
  const exps = text.split(/[,;\n]+|\sи\s|\.\s/).map(p => p.trim()).filter(Boolean).flatMap(p => {
    const m = p.match(/(\d[\d\s]*(?:[.,]\d+)?)\s*(к|k|тыс\S*|тыщ\S*)?/i); if (!m) return [];
    let a = parseFloat(m[1].replace(/\s/g, '').replace(',', '.')); if (m[2]) a *= 1000;
    const l = p.toLowerCase();
    const cur = curWord(l) || spendCur();
    const cat = (S.cats.find(c => !KW[c.id] && l.includes(c.name.toLowerCase().slice(0, 5))) || S.cats.find(c => KW[c.id] && KW[c.id].test(l)) || catOf('other')).id;
    const note = p.replace(m[0], ' ').replace(/рупи\S*|руб\S*|доллар\S*|бакс\S*|дирх\S*|aed|евро|lkr|rs\b/gi, '').replace(/\s+/g, ' ').trim();
    return [{amount: a, currency: cur, category: cat, note: note.charAt(0).toUpperCase() + note.slice(1), date: /вчера/.test(l) ? addDays(base, -1) : base}];
  });
  return {expenses: exps, exchanges: []};
}

/* ---------- OpenAI ---------- */
async function oa(path, init) {
  let r;
  try { r = await fetch('https://api.openai.com/v1/' + path, {...init, headers: {Authorization: 'Bearer ' + S.apiKey, ...(init.headers || {})}}); }
  catch (e) { throw {code: 'offline', message: e && e.message}; }
  if (!r.ok) {
    let m = '';
    try { const j = await r.json(); m = (j.error && j.error.message) || ''; } catch (e) {}
    throw {code: r.status === 401 ? 'auth' : r.status === 429 ? 'limit' : 'api', status: r.status, message: m};
  }
  return r.json();
}
async function chat(content, json) {
  if (isG()) return gemChat(content, json);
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
const parseJSON = txt => { try { return JSON.parse(txt); } catch (e) { const m = String(txt).match(/\{[\s\S]*\}/); try { return m ? JSON.parse(m[0]) : {}; } catch (x) { return {}; } } };
async function transcribe(item) {
  const ext = /mp4|m4a|aac/.test(item.mime) ? 'm4a' : /webm/.test(item.mime) ? 'webm' : /ogg/.test(item.mime) ? 'ogg' : 'wav';
  const send = async model => {
    const fd = new FormData();
    fd.append('file', new File([item.blob], 'voice.' + ext, {type: item.mime}));
    fd.append('model', model);
    fd.append('language', 'ru');
    fd.append('prompt', 'Траты в поездке по Шри-Ланке: тук-тук, рупии, доллары, дирхамы, Коломбо, Галле, Элла, Канди, Мирисса, Сигирия, Яла, Унаватуна, Дубай, PickMe, гестхаус, котту, роти, обменник, банкомат.');
    const j = await oa('audio/transcriptions', {method: 'POST', body: fd});
    return String(j.text || '').trim();
  };
  try { return await send(S.stt); }
  catch (e) { if (e.code === 'api' && (e.status === 400 || e.status === 404) && S.stt !== 'whisper-1') return send('whisper-1'); throw e; }
}
const rules = date => 'Запись сделана ' + date + ' (день перед ним: ' + addDays(date, -1) + '). Поездка с ' + S.start + ' по ' + S.end + '.\n' +
  'Если валюта не названа — ' + spendCur() + '. «рупий», Rs, රු → LKR, «рублей» → RUB, «долларов», «баксов» → USD, «дирхамов» → AED, «евро» → EUR. «тысяча», «тыщ», «к» после числа = ×1000.\n' +
  'Категории (id — название: что сюда относится):\n' + S.cats.map(c => c.id + ' — ' + c.name + (c.hint ? ': ' + c.hint : '')).join('\n') + '\n' +
  'Счета (id — название, валюта): ' + S.accounts.map(a => a.id + ' — ' + a.name + ', ' + a.cur).join('; ') + '. Трата списывается только со счёта в её валюте; если таких счетов несколько и понятно, с какого платили, укажи account, иначе не указывай.\n' +
  'Обмен валюты и снятие наличных — не трата: «поменял 200 долларов на 59 тысяч рупий», «снял в банкомате 20000 рупий, списали 5900 рублей», квитанция обменника. Клади их в exchanges: from_amount/from_currency — что отдали или сколько списали с карты, to_amount/to_currency — что получили на руки, fee/fee_currency — отдельная комиссия, если названа (иначе 0). from_account/to_account — id счёта, если понятно.\n' +
  'Ответь только JSON-объектом вида {"expenses": [{"amount": 2500, "currency": "LKR", "category": "transport", "note": "Тук-тук до Галле", "date": "YYYY-MM-DD", "account": "lkr"}], "exchanges": [{"from_amount": 200, "from_currency": "USD", "to_amount": 59000, "to_currency": "LKR", "fee": 0, "fee_currency": "LKR", "note": "Обменник в Коломбо", "date": "YYYY-MM-DD"}]}. note — коротко по-русски, без суммы. Если суммы нет — не выдумывай, пропусти. Пустые списки оставляй пустыми.';
const pickList = txt => { const j = parseJSON(txt); if (Array.isArray(j)) return {expenses: j, exchanges: []}; return {expenses: Array.isArray(j.expenses) ? j.expenses : [], exchanges: Array.isArray(j.exchanges) ? j.exchanges : []}; };
async function gptText(text, date) {
  return pickList(await chat('Разбери траты путешественника на Шри-Ланке из текста. Текст часто надиктован голосом, возможны ошибки распознавания: исправляй по смыслу. Каждая отдельная покупка — отдельный объект.\n' + rules(date) + '\n\nТекст: """' + text.slice(0, 3000) + '"""', true));
}
async function gptPhoto(item) {
  const url = await blobToDataURL(item.blob);
  return pickList(await chat([
    {type: 'text', text: 'На фото — чек, счёт из кафе, квитанция обменника или банкомата, или ценник из поездки по Шри-Ланке. Квитанцию обмена или снятия наличных клади в exchanges, всё остальное — в expenses. Найди итоговую сумму к оплате (с налогом и сервисным сбором, если они есть). Один чек = один объект, по позициям не дроби. Дату бери с чека, если она есть, иначе дату записи. note — название заведения или что купили, по-русски кратко. Если суммы не видно — верни {"expenses": [], "exchanges": []}.\n' + rules(item.date)},
    {type: 'image_url', image_url: {url, detail: 'high'}}
  ], true));
}
const blobToDataURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
const errText = (e, g = isG()) => e.code === 'auth' ? 'Ключ ' + (g ? 'Gemini' : 'OpenAI') + ' не подходит. Проверьте его в настройках.' :
  e.code === 'busy' ? (g ? 'Gemini' : 'OpenAI') + ' сейчас перегружен и не ответил, хотя я попробовал несколько моделей. Попробуйте через пару минут: голос и фото подождут в очереди.' :
  e.code === 'region' ? 'Gemini не работает из этой страны. Включите VPN или попробуйте уже на Шри-Ланке.' :
  e.code === 'limit' ? (g ? 'Gemini: бесплатный лимит на сейчас исчерпан. Подождите минуту; если не помогло, лимит дневной — до завтра.' :
    'OpenAI отказал по лимиту' + (/quota|billing/i.test(e.message || '') ? ': на счёте API нет денег.' : '. Попробуйте через минуту.')) :
  e.code === 'offline' ? 'Нет связи с ' + (g ? 'Google' : 'OpenAI') + (e.message ? ' (' + e.message + ')' : '') + '. Найти причину: «Настройки» → «Проверить связь».' : (g ? 'Gemini' : 'OpenAI') + ' вернул ошибку' + (e.message ? ': ' + e.message : '.');

/* ---------- Gemini ---------- */
const GURL = 'https://generativelanguage.googleapis.com/v1beta/';
async function gem(path, init, key, ms = 30000) {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), ms);
  let r;
  try { r = await fetch(GURL + path, {...init, signal: ctl.signal, headers: {'x-goog-api-key': key || S.gKey, ...(init.headers || {})}}); }
  catch (e) { throw e && e.name === 'AbortError' ? {code: 'busy', timeout: true, message: 'нет ответа за ' + ms / 1000 + ' с'} : {code: 'offline', message: e && e.message}; }
  finally { clearTimeout(tm); }
  if (!r.ok) {
    let m = '';
    try { const j = await r.json(); m = (j.error && j.error.message) || ''; } catch (e) {}
    throw {code: /location is not supported|not available in your country/i.test(m) ? 'region' : /api key|api_key|permission/i.test(m) || r.status === 401 || r.status === 403 ? 'auth' : r.status === 429 ? 'limit' : r.status >= 500 ? 'busy' : 'api', status: r.status, message: m};
  }
  return r.json();
}
async function gemModels(key) {
  const j = await gem('models?pageSize=1000', {method: 'GET'}, key);
  return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name).replace(/^models\//, ''));
}
/* flash models best first: plain "gemini-X-flash" newest first, the flash alias, then the lite ones; any other flash as a last resort */
function rankFlash(names) {
  const ver = n => { const m = n.match(/^gemini-(\d+(?:\.\d+)?)-flash(-lite)?$/); return m ? parseFloat(m[1]) - (m[2] ? 100 : 0) : null; };
  const r = names.filter(n => ver(n) != null).sort((a, b) => ver(b) - ver(a));
  if (names.includes('gemini-flash-latest')) { const i = r.findIndex(n => /lite/.test(n)); r.splice(i < 0 ? r.length : i, 0, 'gemini-flash-latest'); }
  return r.length ? r : names.filter(n => /flash/.test(n) && !/image|tts|live|audio|embed/.test(n));
}
const pickFlash = names => rankFlash(names)[0] || '';
const dataPart = url => { const m = String(url).match(/^data:([^;]+);base64,(.*)$/); return m ? {inline_data: {mime_type: m[1], data: m[2]}} : {text: ''}; };
const toParts = c => typeof c === 'string' ? [{text: c}] : c.map(p => p.type === 'text' ? {text: p.text} : p.type === 'image_url' ? dataPart(p.image_url.url) : p.type === 'inline' ? {inline_data: {mime_type: p.mime, data: p.data}} : null).filter(Boolean);
/* Overloaded (5xx), rate-limited or vanished model: wait and retry once, then go down the list of other flash models */
async function gemChat(content, json) {
  const body = JSON.stringify({contents: [{role: 'user', parts: toParts(content)}], ...(json ? {generationConfig: {responseMimeType: 'application/json'}} : {})});
  const tried = new Set(), ms = body.length > 150000 ? 120000 : 45000;
  let model = S.gModel, alts = null, last = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const txt = await gemCall(model, body, ms);
      if (model !== S.gModel) { toast('Модель ' + S.gModel + ' не ответила, перешёл на ' + model); S.gModel = model; persist(); $('sGModel').value = model; }
      return txt;
    } catch (e) {
      last = e;
      const busy = e.code === 'busy' || e.code === 'offline', gone = e.code === 'api' && e.status === 404;
      if (!busy && !gone && e.code !== 'limit') throw e;
      if (busy && !e.timeout && attempt === 0) { await new Promise(r => setTimeout(r, 2500)); continue; }
      tried.add(model);
      if (!alts) { try { alts = rankFlash(await gemModels()); } catch (x) { throw e; } }
      const next = alts.find(n => !tried.has(n));
      if (!next) throw e;
      if (gone && model === S.gModel) { S.gModel = next; persist(); $('sGModel').value = next; }
      model = next;
    }
  }
  throw last;
}
async function gemCall(model, body, ms) {
  const j = await gem('models/' + encodeURIComponent(model) + ':generateContent', {method: 'POST', headers: {'Content-Type': 'application/json'}, body}, null, ms);
  const c = j.candidates && j.candidates[0];
  if (!c || !c.content) throw {code: 'api', message: j.promptFeedback && j.promptFeedback.blockReason ? 'запрос отклонён фильтром' : 'пустой ответ'};
  return (c.content.parts || []).filter(p => p.text && !p.thought).map(p => p.text).join('');
}
/* iPhone records AAC in mp4; Gemini wants wav/mp3/aac/ogg/flac, so decode and send 16 kHz mono WAV */
async function toWav(blob) {
  const ab = await blob.arrayBuffer();
  const AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
  let buf;
  try { buf = await new Promise((res, rej) => { const p = ac.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }); }
  finally { try { ac.close(); } catch (e) {} }
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let rate = 16000, off;
  try { off = new OAC(1, Math.ceil(buf.duration * rate), rate); } catch (e) { rate = 22050; off = new OAC(1, Math.ceil(buf.duration * rate), rate); }
  const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start(0);
  const out = (await new Promise((res, rej) => { off.oncomplete = e => res(e.renderedBuffer); const p = off.startRendering(); if (p && p.then) p.then(res, rej); })).getChannelData(0);
  const dv = new DataView(new ArrayBuffer(44 + out.length * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); dv.setUint32(4, 36 + out.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, out.length * 2, true);
  for (let i = 0; i < out.length; i++) { const s = Math.max(-1, Math.min(1, out[i])); dv.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
  return new Blob([dv], {type: 'audio/wav'});
}
async function gemAudio(item) {
  let mime = 'audio/wav', data;
  try { data = (await blobToDataURL(await toWav(item.blob))).split(',')[1]; }
  catch (e) { mime = /webm/.test(item.mime) ? 'audio/webm' : /ogg/.test(item.mime) ? 'audio/ogg' : 'audio/aac'; data = (await blobToDataURL(item.blob)).split(',')[1]; }
  const txt = await gemChat([
    {type: 'text', text: 'Это голосовая запись путешественника на Шри-Ланке, говорит по-русски: перечисляет траты или обмен валюты. Сначала точно расшифруй речь и положи расшифровку в поле "text" ответа. Потом разбери её: каждая отдельная покупка — отдельный объект. Если речи нет — верни {"text": "", "expenses": [], "exchanges": []}.\n' + rules(item.date) + '\nВ ответе обязательно поле "text" с расшифровкой.'},
    {type: 'inline', mime, data}
  ], true);
  return {text: String(parseJSON(txt).text || '').trim(), ...pickList(txt)};
}

/* ---------- queue ---------- */
let qBusy = false;
function renderQueue() {
  const box = $('queue');
  if (!Q.length) { box.hidden = true; return; }
  const online = navigator.onLine;
  const why = !aiKey() ? 'Добавьте ключ ' + (isG() ? 'Gemini' : 'OpenAI') + ' на вкладке «Настройки», и я их разберу.' : !online ? 'Разберу, когда появится интернет.' : qBusy ? 'Разбираю…' : '';
  box.hidden = false;
  box.innerHTML = '<b>Ждут разбора: ' + Q.length + '</b>' + (why ? '<span class="hint">' + esc(why) + '</span>' : '') +
    Q.map(it => '<div class="qi"><span>' + (it.kind === 'audio' ? 'Голос' : 'Фото') + ' · ' + esc(shortF.format(new Date(it.created))) + ', ' + esc(timeF.format(new Date(it.created))) +
      (it.text ? ' · «' + esc(it.text.slice(0, 60)) + '»' : '') + (it.error ? '<small>' + esc(it.error) + '</small>' : '') + '</span><button class="x" data-qdel="' + esc(it.id) + '" aria-label="Удалить запись">×</button></div>').join('') +
    (aiKey() && online && !qBusy ? '<button class="btn primary" id="qRun">Разобрать сейчас</button>' : '');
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
  if (qBusy || !Q.length || !aiKey() || !navigator.onLine) { renderQueue(); return; }
  qBusy = true; renderQueue();
  let added = 0, stop = null;
  for (const it of [...Q]) {
    if (it.error && !manual) continue;
    try {
      let list;
      if (it.kind === 'audio' && isG()) {
        say('Слушаю запись…');
        const r = await gemAudio(it);
        it.text = r.text; list = r;
        if (!it.text && !list.expenses.length && !list.exchanges.length) throw {code: 'empty'};
        if (it.text) { $('heard').textContent = 'Услышал: «' + it.text + '»'; $('heard').hidden = false; }
      } else if (it.kind === 'audio') {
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
        D.push({...blank(it.kind === 'audio' ? 'voice' : 'photo'), date: it.date, note: it.kind === 'audio' ? (it.text || '').slice(0, 80) : ''}); persist(); renderDrafts();
        say(it.kind === 'audio' ? 'Не нашёл сумму в записи, впишите её.' : 'Сумму на фото не нашёл, впишите её.', true);
      }
      added += n;
      await qDel(it.id); Q = Q.filter(x => x.id !== it.id);
    } catch (e) {
      if (['offline', 'auth', 'limit', 'busy', 'region'].includes(e.code)) { stop = errText(e); break; }
      it.error = e.code === 'empty' ? 'В записи не разобрал слов.' : errText(e);
      try { await qPut(it); } catch (x) {}
    }
    renderQueue();
  }
  qBusy = false; renderQueue();
  if (stop) say(stop, true);
  else if (added) { say('Проверьте и сохраните.'); setTab('spend'); }
}
addEventListener('online', () => { renderNet(); processQueue(); updateRates(); });
addEventListener('offline', renderNet);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { processQueue(); updateRates(); if (ST && ST.t !== today()) render(); } });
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
  enqueue({kind: 'photo', blob: await shrink(f), mime: 'image/jpeg'});
};

/* ---------- typed text ---------- */
$('parse').onclick = async () => {
  const text = $('say').value.trim();
  if (!text) { say('Напишите или продиктуйте в поле, на что потратили.', true); $('say').focus(); return; }
  let list = null, viaGpt = false;
  if (aiKey() && navigator.onLine) {
    $('parse').disabled = true; say('Разбираю…');
    try { list = await gptText(text, today()); viaGpt = true; } catch (e) { say(errText(e), true); }
    $('parse').disabled = false;
  }
  if (!list) list = localParse(text);
  const n = addDrafts(list, 'text');
  if (!n) { say('Не нашёл сумму. Добавьте число, например «обед 3800».', true); return; }
  $('say').value = '';
  say((viaGpt ? '' : 'Разобрал без ИИ, проверьте категории и счета. ') + 'Проверьте и сохраните.');
};

/* ---------- GPT forecast ---------- */
$('askAi').onclick = async () => {
  const out = $('ai');
  if (!aiKey()) { out.textContent = 'Добавьте ключ ' + (isG() ? 'Gemini (бесплатно)' : 'OpenAI') + ' на вкладке «Настройки».'; return; }
  if (!navigator.onLine) { out.textContent = 'Нужен интернет. Простой прогноз по среднему — в плитках выше.'; return; }
  const st = stats(), days = [], b = balances();
  for (let k = 0; k < st.total; k++) if (st.byDay[k]) days.push({дата: addDays(S.start, k), сумма: Math.round(st.byDay[k])});
  const data = {валюта: S.base, бюджет: S.budget, начало: S.start, конец: S.end, дней: st.total, человек: S.people, прошло_дней: st.el, сегодня: st.t,
    на_человека_в_день_по_плану: Math.round(S.budget / st.total / Math.max(1, S.people)),
    потрачено: Math.round(st.spent), до_поездки: Math.round(st.pre),
    по_категориям: Object.fromEntries(Object.entries(st.byCat).map(([k, v]) => [catOf(k).name, Math.round(v)])),
    по_дням: days, средний_расход_в_день_без_разовых: Math.round(st.avg), прогноз_по_среднему: st.proj == null ? null : Math.round(st.proj),
    курс: {USD_LKR: Math.round(lkr()), USD_LKR_по_обменам: !!R.lkr, USD_RUB: S.usdRUB, USD_AED: S.usdAED},
    счета: S.accounts.map(a => ({название: a.name, валюта: a.cur, остаток: Math.round(b[a.id] || 0)})),
    обмены: X.map(x => ({дата: x.date, отдали: x.from + ' ' + x.fromCur, получили: x.to + ' ' + x.toCur, комиссия: x.fee ? x.fee + ' ' + x.feeCur : 0}))};
  const intro = st.spent === 0
    ? 'Поездка ещё не началась, трат нет. Оцени, реалистичен ли бюджет на этих людей и этот срок для Шри-Ланки с учётом планов: сколько обычно уходит в день на человека на жильё, еду, транспорт и экскурсии, хватит ли денег, сколько закладывать в день и на что.'
    : 'Дай прогноз итоговых трат к концу поездки. Учти темп трат по дням, разовые траты, остатки на счетах, планы впереди и типичные цены на Шри-Ланке.';
  const prompt = 'Ты помогаешь путешественникам держать бюджет поездки по Шри-Ланке. Все суммы ниже в ' + S.base + '.\n' + intro + '\n' +
    'Ответ по-русски, простым текстом без markdown, звёздочек и решёток, до 160 слов, четыре коротких абзаца: 1) прогноз или оценка одной цифрой и разумный диапазон; 2) что сильнее всего двигает сумму; 3) сколько можно тратить в день на всех и на человека, чтобы уложиться; 4) один-два конкретных совета, включая обмен валюты (сколько рупий понадобится, если по счетам видно, что их мало).\n\n' +
    'Данные (запланировано — траты, известные заранее; часть из них может уже быть оплачена и сидеть в тратах): ' + JSON.stringify({...data, запланировано: S.planned.map(p => ({что: p.note, категория: catOf(p.cat).name, сумма: Math.round(conv(planTotal(p), p.cur))}))}) + '\nПланы: ' + ($('plans').value.trim().slice(0, 1500) || 'не указаны');
  $('askAi').disabled = true; out.className = ''; out.textContent = 'Думаю… обычно 10–40 секунд';
  try { out.textContent = (await chat(prompt, false)).trim() || aiName() + ' ничего не ответил, попробуйте ещё раз.'; }
  catch (e) { out.textContent = errText(e); }
  $('askAi').disabled = false;
};

/* ---------- change the app with GPT ---------- */
let cmdActs = [], cmdDev = '';
const catName = id => hasCat(id) ? '«' + catOf(id).name + '»' : id;
const accName = id => accOf(id) ? '«' + accOf(id).name + '»' : id;
function describe(a) {
  switch (a.type) {
    case 'set_budget': return 'Бюджет: ' + fmtCur(num(a.amount), curOf(a.currency, S.base));
    case 'set_dates': return 'Даты: ' + a.start + ' — ' + a.end;
    case 'set_people': return 'Человек: ' + a.count;
    case 'set_rate': return 'Курс: 1 USD = ' + a.per_usd + ' ' + a.currency;
    case 'set_eur': return 'Курс: 1 EUR = ' + a.usd_per_eur + ' USD';
    case 'set_view': return 'Показывать суммы в ' + a.currency;
    case 'add_category': return 'Новая категория «' + a.name + '»' + (a.hint ? ' (' + a.hint + ')' : '');
    case 'rename_category': return 'Категория ' + catName(a.id) + (a.name ? ' → «' + a.name + '»' : '') + (a.hint ? ', подсказка: ' + a.hint : '');
    case 'delete_category': return PROTECTED.has(a.id) || !hasCat(a.id) ? '' : 'Удалить категорию ' + catName(a.id) + ', её траты перейдут в ' + catName('other');
    case 'move_category': return 'Перенести траты из ' + catName(a.from) + ' в ' + catName(a.to);
    case 'add_account': return 'Новый счёт «' + a.name + '», ' + a.currency + (num(a.start) ? ', в начале ' + fmtCur(num(a.start), curOf(a.currency, 'USD')) : '');
    case 'update_account': return 'Счёт ' + accName(a.id) + (a.name ? ' → «' + a.name + '»' : '') + (a.start != null ? ', начальный остаток ' + a.start : '');
    case 'delete_account': return 'Удалить счёт ' + accName(a.id);
    case 'set_default_account': return 'Траты по умолчанию со счёта ' + accName(a.id);
    default: return '';
  }
}
function applyAct(a) {
  switch (a.type) {
    case 'set_budget': if (num(a.amount) > 0) { S.budget = num(a.amount); S.base = curOf(a.currency, S.base); return true; } break;
    case 'set_dates': if (okDate(a.start) && okDate(a.end) && diff(a.start, a.end) >= 0) { S.start = a.start; S.end = a.end; return true; } break;
    case 'set_people': if (Math.round(num(a.count)) >= 1) { S.people = Math.round(num(a.count)); return true; } break;
    case 'set_rate': { const k = {LKR: 'usdLKR', RUB: 'usdRUB', AED: 'usdAED'}[curOf(a.currency, '')]; if (k && num(a.per_usd) > 0) { S[k] = num(a.per_usd); return true; } break; }
    case 'set_eur': if (num(a.usd_per_eur) > 0) { S.eurUSD = num(a.usd_per_eur); return true; } break;
    case 'set_view': if (CURS.includes(a.currency)) { S.view = a.currency; return true; } break;
    case 'add_category': return !!addCat(a.name, a.hint);
    case 'rename_category': if (hasCat(a.id)) { const c = catOf(a.id); if (a.name) c.name = String(a.name).slice(0, 40); if (a.hint) c.hint = String(a.hint).slice(0, 200); return true; } break;
    case 'delete_category': return deleteCat(a.id);
    case 'move_category': if (hasCat(a.from) && hasCat(a.to)) { for (const e of E) if (e.cat === a.from) e.cat = a.to; return true; } break;
    case 'add_account': { const c = curOf(a.currency, ''); if (c && a.name) { newAccount(c, String(a.name).slice(0, 40), num(a.start) || 0); return true; } break; }
    case 'update_account': if (accOf(a.id)) { const x = accOf(a.id); if (a.name) x.name = String(a.name).slice(0, 40); if (a.start != null && !isNaN(num(a.start))) x.start = num(a.start); return true; } break;
    case 'delete_account': if (accOf(a.id) && !usedAcc(a.id) && S.accounts.length > 1) { S.accounts = S.accounts.filter(x => x.id !== a.id); if (!accOf(S.defAcc)) S.defAcc = S.accounts[0].id; return true; } break;
    case 'set_default_account': if (accOf(a.id)) { S.defAcc = a.id; return true; } break;
  }
  return false;
}
function cmdMsg(t, err) { $('cmdMsg').textContent = t; $('cmdMsg').className = 'msg' + (err ? ' err' : ''); }
$('cmdRun').onclick = async () => {
  const text = $('cmd').value.trim();
  if (!text) { cmdMsg('Напишите, что поменять.', true); return; }
  if (!aiKey()) { cmdMsg('Сначала вставьте ключ нейросети выше.', true); return; }
  if (!navigator.onLine) { cmdMsg('Нужен интернет.', true); return; }
  const b = balances();
  const state = {бюджет: S.budget, валюта_бюджета: S.base, начало: S.start, конец: S.end, человек: S.people, показ_в: view(), курсы: {USD_LKR: S.usdLKR, USD_RUB: S.usdRUB, USD_AED: S.usdAED, EUR_USD: S.eurUSD},
    категории: S.cats.map(c => ({id: c.id, name: c.name, hint: c.hint, трат: E.filter(e => e.cat === c.id).length})),
    счета: S.accounts.map(a => ({id: a.id, name: a.name, currency: a.currency || a.cur, start: a.start, остаток: Math.round(b[a.id] || 0), записей: usedAcc(a.id)})), счёт_по_умолчанию: S.defAcc, сегодня: today()};
  const prompt = 'Ты настраиваешь приложение учёта бюджета поездки на Шри-Ланку по просьбе пользователя. Текущее состояние: ' + JSON.stringify(state) + '\n' +
    'Доступные действия (каждое — JSON-объект):\n' +
    '{"type":"set_budget","amount":3000,"currency":"USD"} — валюты: LKR, RUB, USD, AED, EUR\n' +
    '{"type":"set_dates","start":"YYYY-MM-DD","end":"YYYY-MM-DD"}\n{"type":"set_people","count":2}\n' +
    '{"type":"set_rate","currency":"LKR|RUB|AED","per_usd":300}\n{"type":"set_eur","usd_per_eur":1.16}\n{"type":"set_view","currency":"RUB"}\n' +
    '{"type":"add_category","name":"Дайвинг","hint":"дайвинг, снорклинг, аренда снаряжения"}\n{"type":"rename_category","id":"food","name":"Еда и кафе","hint":"..."}\n' +
    '{"type":"delete_category","id":"..."} — нельзя для other и fees\n{"type":"move_category","from":"id","to":"id"} — перенести все траты\n' +
    '{"type":"add_account","name":"Карта ₽","currency":"RUB","start":0}\n{"type":"update_account","id":"usd","name":"...","start":1500} — start: сколько было на счёте до первой записи\n' +
    '{"type":"delete_account","id":"..."} — только если записей 0\n{"type":"set_default_account","id":"lkr"}\n' +
    'Ответь только JSON-объектом {"actions":[...],"reply":"коротко по-русски, что изменится","dev_request":""}. ' +
    'Если просьба про внешний вид, новые функции или поведение, которого нет в действиях, — actions пустой, в reply объясни, что это меняется в коде приложения, а в dev_request одной-двумя фразами сформулируй задачу для разработчика.\n' +
    'Просьба: """' + text.slice(0, 2000) + '"""';
  $('cmdRun').disabled = true; cmdMsg('Думаю…'); $('cmdOut').hidden = true;
  try {
    const j = parseJSON(await chat(prompt, true));
    cmdActs = (Array.isArray(j.actions) ? j.actions : []).filter(a => a && describe(a));
    cmdDev = String(j.dev_request || '').trim();
    $('cmdReply').textContent = String(j.reply || '').trim();
    $('cmdList').innerHTML = cmdActs.map(a => '<li>' + esc(describe(a)) + '</li>').join('');
    $('cmdApply').hidden = !cmdActs.length; $('cmdCopy').hidden = !cmdDev;
    $('cmdOut').hidden = false; cmdMsg(cmdActs.length ? '' : cmdDev ? '' : 'Нечего менять.');
  } catch (e) { cmdMsg(errText(e), true); }
  $('cmdRun').disabled = false;
};
$('cmdApply').onclick = () => {
  const before = JSON.stringify({S, E}), ok = cmdActs.filter(applyAct).length;
  $('cmdOut').hidden = true; $('cmd').value = '';
  migrate(); persist(); render(); renderDrafts();
  cmdMsg(ok === cmdActs.length ? 'Готово: ' + ok + ' ' + plural(ok, 'изменение', 'изменения', 'изменений') + '.' : 'Применено ' + ok + ' из ' + cmdActs.length + ': остальное не подошло по условиям.');
  if (ok) toast('Изменения применены', () => { const p = JSON.parse(before); S = p.S; E = p.E; migrate(); });
};
$('cmdCancel').onclick = () => { $('cmdOut').hidden = true; cmdMsg(''); };
$('cmdCopy').onclick = async () => {
  try { await navigator.clipboard.writeText(cmdDev); cmdMsg('Просьба скопирована: отправьте её разработчику.'); }
  catch (e) { cmdMsg(cmdDev); }
};

/* ---------- connection check: where exactly the phone loses Gemini ---------- */
async function probe(url, init = {}, ms = 10000) {
  const ctl = new AbortController(), t0 = performance.now(), tm = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, {...init, signal: ctl.signal, cache: 'no-store'});
    let body = '';
    if (r.type !== 'opaque') { try { body = await r.text(); } catch (e) {} }
    return {ok: true, status: r.type === 'opaque' ? 0 : r.status, body, ms: Math.round(performance.now() - t0)};
  } catch (e) {
    return {ok: false, err: e.name === 'AbortError' ? 'нет ответа за ' + ms / 1000 + ' с' : e.name + ': ' + e.message, ms: Math.round(performance.now() - t0)};
  } finally { clearTimeout(tm); }
}
const gErr = body => { try { const j = JSON.parse(body); return j.error ? ((j.error.status || '') + ' ' + (j.error.message || '')).trim() : ''; } catch (e) { return String(body || '').slice(0, 160); } };
$('netTest').onclick = async () => {
  const key = $('sGKey').value.trim() || S.gKey, model = ($('sGModel').value.trim() || S.gModel).replace(/^models\//, '');
  const out = $('netOut'), lines = [];
  let verdict = '';
  const show = () => { out.hidden = false; out.textContent = lines.join('\n') + (verdict ? '\n\nВывод: ' + verdict : ''); };
  const step = async (name, url, init, ms) => {
    lines.push(name + ': проверяю…'); show();
    const r = await probe(url, init, ms);
    lines[lines.length - 1] = name + ': ' + (r.ok ? 'есть ответ' + (r.status ? ' ' + r.status : '') : 'НЕТ — ' + r.err) + ' (' + r.ms + ' мс)';
    show(); return r;
  };
  const note = t => { lines[lines.length - 1] += ' → ' + t; show(); };
  $('netTest').disabled = true; $('netCopy').hidden = true; $('netUse').hidden = true;
  lines.push('Время: ' + new Date().toLocaleString('ru-RU'),
    'Интернет по мнению телефона: ' + (navigator.onLine ? 'есть' : 'нет'),
    'Открыто: ' + (matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'с иконки' : 'в браузере'),
    'Ключ Gemini: ' + (key ? 'вставлен, ' + key.length + ' символов, начало ' + key.slice(0, 4) : 'не вставлен'), 'Модель: ' + model,
    'Браузер: ' + navigator.userAgent, '');
  const site = await step('1. Сайт приложения', './manifest.webmanifest');
  const geo = await step('2. Страна по IP (ipinfo.io)', 'https://ipinfo.io/json');
  let country = '';
  if (geo.ok) { try { const j = JSON.parse(geo.body); country = j.country || ''; note((country || '?') + (j.org ? ', ' + j.org : '')); } catch (e) {} }
  else note('Safari часто блокирует этот сервис, на работу не влияет');
  const g = await step('3. google.com', 'https://www.google.com/generate_204', {mode: 'no-cors'});
  const gn = await step('4. Адрес Gemini API', GURL + 'models', {mode: 'no-cors'});
  const gc = await step('5. Gemini API из приложения', GURL + 'models?pageSize=1', key ? {headers: {'x-goog-api-key': key}} : {});
  const e5 = gc.ok ? gErr(gc.body) : '';
  if (gc.ok) note(gc.status === 200 ? 'ключ принят' : e5);
  let gg = null, e6 = '', good = '';
  const ask = (name, m, ms) => step(name, GURL + 'models/' + encodeURIComponent(m) + ':generateContent',
    {method: 'POST', headers: {'x-goog-api-key': key, 'Content-Type': 'application/json'}, body: JSON.stringify({contents: [{parts: [{text: 'Ответь одним словом: ок'}]}]})}, ms);
  if (key && gc.ok && gc.status === 200) {
    gg = await ask('6. Модель ' + model, model, 30000);
    if (gg.ok) { e6 = gg.status === 200 ? '' : gErr(gg.body); note(gg.status === 200 ? 'ответила' : e6); }
    if (!(gg.ok && gg.status === 200)) {
      let alts = [];
      try { alts = rankFlash(await gemModels(key)).filter(n => n !== model).slice(0, 3); } catch (e) {}
      for (const m of alts) {
        const r = await ask('   запасная ' + m, m, 20000);
        if (r.ok && r.status === 200) { note('ответила'); good = m; break; }
        if (r.ok) note(gErr(r.body));
      }
    }
  }
  await step('7. OpenAI API', 'https://api.openai.com/v1/models', {mode: 'no-cors'});
  const loc = /location|country|region/i.test(e5 + ' ' + e6);
  verdict = !site.ok ? 'интернета нет совсем (не открылся даже сайт приложения).' :
    !g.ok && !gn.ok ? 'Google целиком недоступен из этой сети' + (country ? ' (выход через ' + country + ')' : '') + '. Включите VPN или смените в нём сервер и проверьте снова.' :
    !gn.ok ? 'google.com открывается, а адрес Gemini API в этой сети закрыт. Включите VPN или смените в нём сервер.' :
    !gc.ok ? 'адрес Gemini доступен, но запрос из приложения обрывается (' + gc.err + '). Похоже на блокировщик рекламы, «Частный узел iCloud» или фильтр VPN. Пришлите этот отчёт.' :
    loc ? 'Google не обслуживает страну, из которой идёт запрос' + (country ? ' (' + country + ')' : '') + '. Нужен VPN другой страны.' :
    !key ? 'связь с Gemini есть, осталось вставить ключ.' :
    gc.status !== 200 ? 'связь есть, но Google не принял ключ: ' + e5 :
    gg && gg.ok && gg.status === 200 ? 'всё работает.' :
    good ? 'связь и ключ в порядке, но модель «' + model + '» сейчас не отвечает' + (gg && !gg.ok ? ' (' + gg.err + ')' : '') + ', а «' + good + '» отвечает. Нажмите «Использовать ' + good + '».' :
    gg && gg.ok && gg.status === 404 ? 'модель «' + model + '» не найдена. Сотрите поле «Модель» и нажмите «Проверить ключ».' :
    gg && gg.ok && gg.status >= 500 ? 'связь и ключ в порядке, просто модель «' + model + '» сейчас перегружена у Google. Приложение само повторит запрос и попробует другие модели.' :
    gg && gg.ok && gg.status === 429 ? 'связь и ключ в порядке, но у модели исчерпан или нулевой бесплатный лимит: ' + e6 :
    'ключ принят, но модель не ответила: ' + (gg ? (gg.ok ? e6 : gg.err) : '?');
  show(); $('netTest').disabled = false; $('netCopy').hidden = false;
  if (good) { $('netUse').textContent = 'Использовать ' + good; $('netUse').dataset.m = good; $('netUse').hidden = false; }
};
$('netUse').onclick = () => {
  const m = $('netUse').dataset.m; if (!m) return;
  S.gModel = m; $('sGModel').value = m; persist(); $('netUse').hidden = true; toast('Теперь Gemini работает через ' + m); processQueue();
};
$('netCopy').onclick = async () => {
  try { await navigator.clipboard.writeText($('netOut').textContent); toast('Отчёт скопирован'); }
  catch (e) { const r = document.createRange(); r.selectNodeContents($('netOut')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Выделил отчёт: нажмите «Скопировать»'); }
};

/* ---------- export / import / reset ---------- */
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
  if (!E.length && !X.length) { $('dataMsg').textContent = 'Пока нечего выгружать.'; return; }
  const an = id => (accOf(id) || {}).name || '';
  const rows = [['Дата', 'Что', 'Категория', 'Счёт', 'Сумма', 'Валюта', 'В ' + S.base]].concat(sorted().map(e => [e.date, e.note, catOf(e.cat).name, an(e.acc), String(e.amount).replace('.', ','), e.cur, String(Math.round(conv(e.amount, e.cur)))]));
  const xr = [...X].sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(x => [x.date, 'Обмен: ' + x.from + ' ' + x.fromCur + ' → ' + x.to + ' ' + x.toCur + (x.note ? ', ' + x.note : ''), catOf('fees').name, an(x.feeAcc), String(x.fee || 0).replace('.', ','), x.feeCur, String(Math.round(x.fee ? conv(x.fee, x.feeCur) : 0))]);
  shareFile('lanka-budget-' + today() + '.csv', 'text/csv', '﻿' + rows.concat(xr).map(r => r.map(csvCell).join(';')).join('\n'));
};
$('backup').onclick = () => {
  const {apiKey, gKey, ...safe} = S;
  shareFile('lanka-budget-backup-' + today() + '.json', 'application/json', JSON.stringify({app: 'lanka-budget', v: 3, S: safe, E, X}, null, 1));
};
$('restore').onchange = async () => {
  const f = $('restore').files[0]; $('restore').value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (j.app !== 'lanka-budget' || !Array.isArray(j.E)) throw 0;
    if (j.S) {
      for (const c of (j.S.cats || [])) if (c && c.id && !hasCat(c.id)) S.cats.push(c);
      for (const a of (j.S.accounts || [])) if (a && a.id && !accOf(a.id)) S.accounts.push(a);
      for (const p of (j.S.planned || [])) if (p && p.id && !S.planned.some(q => q.id === p.id)) S.planned.push(p);
      if (!S.saved) Object.assign(S, j.S, {apiKey: S.apiKey, gKey: S.gKey, cats: S.cats, accounts: S.accounts});
    }
    const have = new Set(E.map(e => e.id)), hx = new Set(X.map(x => x.id)); let n = 0;
    for (const e of j.E) if (e && e.id && !have.has(e.id) && num(e.amount) > 0) { E.push({...e, amount: num(e.amount)}); n++; }
    for (const x of (Array.isArray(j.X) ? j.X : [])) if (x && x.id && !hx.has(x.id) && num(x.from) > 0 && num(x.to) > 0) { X.push({...x, from: num(x.from), to: num(x.to), fee: num(x.fee) || 0}); n++; }
    migrate(); persist(); render();
    $('dataMsg').textContent = n ? 'Добавлено записей из копии: ' + n + '. Существующие не тронуты.' : 'Все записи из копии уже есть.';
  } catch (e) { $('dataMsg').textContent = 'Это не резервная копия этого приложения.'; }
};
const resetAsk = o => { $('resetAsk').hidden = !o; $('resetBtn').hidden = o; };
$('resetBtn').onclick = () => {
  $('resetQ').textContent = 'Удалить все траты (' + E.length + '), обмены (' + X.length + ')' + (Q.length ? ' и записи в очереди (' + Q.length + ')' : '') + '? Поездка, бюджет, счета с начальными остатками, категории, курсы и ключ останутся.';
  resetAsk(true);
};
$('resetNo').onclick = () => resetAsk(false);
$('resetBackup').onclick = () => $('backup').click();
$('resetYes').onclick = async () => {
  const keep = {E, X, D, Q};
  E = []; X = []; D = []; Q = [];
  try { await tx('queue', 'readwrite', s => s.clear()); } catch (e) {}
  persist(); render(); renderDrafts(); renderQueue(); resetAsk(false); $('ai').textContent = '';
  toast('Траты обнулены', async () => {
    E = keep.E.concat(E); X = keep.X.concat(X); D = keep.D.concat(D);
    for (const it of keep.Q) { try { await qPut(it); Q.push(it); } catch (e) {} }
  });
};

/* ---------- live exchange rates: refreshed on open, at most every 3 hours ---------- */
const upperKeys = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k.toUpperCase(), v]));
const RATE_SRC = [
  ['open.er-api.com', 'https://open.er-api.com/v6/latest/USD', j => j.result === 'success' && j.rates],
  ['currency-api', 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json', j => upperKeys(j.usd)],
  ['currency-api', 'https://latest.currency-api.pages.dev/v1/currencies/usd.json', j => upperKeys(j.usd)]
];
let ratesBusy = false;
async function updateRates(manual) {
  if (ratesBusy) return;
  if (!navigator.onLine) { if (manual) toast('Нет интернета, курсы прежние'); return; }
  if (!manual && Date.now() - (S.ratesAt || 0) < 3 * 3600e3) return;
  ratesBusy = true; if (manual) $('ratesBtn').disabled = true;
  let ok = false;
  for (const [name, url, pick] of RATE_SRC) {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 10000);
    try {
      const r = await fetch(url, {cache: 'no-store', signal: ctl.signal});
      const rt = r.ok ? pick(await r.json()) : null;
      if (!rt || !(rt.LKR > 0 && rt.RUB > 0 && rt.AED > 0 && rt.EUR > 0)) continue;
      const rd = (v, k) => Math.round(v * k) / k;
      Object.assign(S, {usdLKR: rd(rt.LKR, 100), usdRUB: rd(rt.RUB, 100), usdAED: rd(rt.AED, 1e4), eurUSD: rd(1 / rt.EUR, 1e4), ratesAt: Date.now(), ratesSrc: name});
      ok = true; break;
    } catch (e) {} finally { clearTimeout(tm); }
  }
  ratesBusy = false; $('ratesBtn').disabled = false;
  if (ok) { persist(); fillRates(); render(); }
  if (manual) toast(ok ? 'Курсы обновлены' : 'Не удалось обновить курсы, остались прежние');
}
function fillRates() {
  const f = document.activeElement;
  for (const [id, v] of [['sLKR', S.usdLKR], ['sRUB', S.usdRUB], ['sAED', S.usdAED], ['sEUR', S.eurUSD]]) if (f !== $(id)) $(id).value = v;
  $('rateAt').textContent = S.ratesAt ? 'Обновлено ' + shortF.format(new Date(S.ratesAt)) + ', ' + timeF.format(new Date(S.ratesAt)) + ' · ' + S.ratesSrc + '. Курсы обновляются сами при открытии приложения.' : 'Курсы ещё не загружались из интернета.';
}
function marketLine() {
  $('xMarket').textContent = 'Курс сегодня' + (S.ratesAt ? ' (' + shortF.format(new Date(S.ratesAt)) + ')' : '') + ': 1 USD = ' + nf2.format(S.usdLKR) + ' Rs · ' + nf2.format(S.usdRUB) + ' ₽ · ' + nf2.format(S.usdAED) + ' AED';
}
$('ratesBtn').onclick = () => updateRates(true);

/* ---------- plan: costs known in advance, kept apart from real spending ---------- */
/* an item is a total sum, optionally "for N nights/days/lessons" so the per-unit price can be shown */
const UNITS = {nights: ['ночь', 'ночи', 'ночей'], days: ['день', 'дня', 'дней'], lessons: ['урок', 'урока', 'уроков'], times: ['раз', 'раза', 'раз']};
const unitWord = (n, u) => { const f = UNITS[u] || UNITS.times; return plural(n, f[0], f[1], f[2]); };
const planTotal = p => +p.amount || 0;
const planSum = () => S.planned.reduce((t, p) => t + conv(planTotal(p), p.cur), 0);
const planFor = p => p.n > 0 ? 'за ' + nf.format(p.n) + ' ' + unitWord(p.n, p.unit) + (p.n > 1 ? ' · ' + fmtCur(p.amount / p.n, p.cur) + ' за ' + (UNITS[p.unit] || UNITS.times)[0] : '') : '';
let plEdit = null;
function plMsg(t, err) { $('plMsg').textContent = t; $('plMsg').className = 'msg' + (err ? ' err' : ''); }
function plCalc() {
  const a = num($('plAmt').value), n = Math.round(num($('plN').value)) || 0, c = $('plCur').value;
  $('plCalc').textContent = a > 0 ? fmtCur(a, c) + (n > 0 ? ' ' + planFor({amount: a, n, unit: $('plUnit').value, cur: c}) : '') + (c !== view() ? ' ≈ ' + money(conv(a, c)) : '') : '';
}
for (const id of ['plAmt', 'plN', 'plCur', 'plUnit']) $(id).addEventListener('input', plCalc);
$('plCat').addEventListener('change', () => { if (!$('plN').value.trim()) $('plUnit').value = $('plCat').value === 'stay' ? 'nights' : $('plCat').value === 'tours' ? 'lessons' : 'days'; });
function plClear() {
  plEdit = null; for (const id of ['plNote', 'plAmt', 'plN']) $(id).value = '';
  $('plAddH').textContent = 'Добавить в план'; $('plSave').textContent = 'Добавить в план'; $('plCancel').hidden = true; plMsg(''); plCalc();
}
$('plCancel').onclick = plClear;
$('plSave').onclick = () => {
  const a = num($('plAmt').value), nRaw = $('plN').value.trim(), n = nRaw ? Math.round(num(nRaw)) : 0, cat = $('plCat').value;
  if (!(a > 0)) { plMsg('Укажите сумму.', true); $('plAmt').focus(); return; }
  if (nRaw && !(n > 0)) { plMsg('«За сколько» — целое число, например 5.', true); return; }
  const p = {id: plEdit || uid(), note: $('plNote').value.trim().slice(0, 80) || catOf(cat).name, amount: a, cur: $('plCur').value, n, unit: $('plUnit').value, cat};
  const i = S.planned.findIndex(x => x.id === p.id);
  if (i >= 0) S.planned[i] = p; else S.planned.push(p);
  S.plCur = p.cur; S.plCat = p.cat;
  const edited = i >= 0; plClear(); persist(); render(); toast(edited ? 'План изменён' : 'Добавлено в план');
};
function renderPlan() {
  const st = ST, days = st.total, ppl = Math.max(1, S.people), sum = planSum(), free = S.budget - sum;
  const t = (label, val, sub, cls) => '<div class="tile' + (cls ? ' ' + cls : '') + '"><span>' + esc(label) + '</span><b>' + esc(val) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>';
  $('plTiles').innerHTML = t('Бюджет', money(S.budget), days + ' ' + plural(days, 'день', 'дня', 'дней') + ', ' + ppl + ' ' + plural(ppl, 'человек', 'человека', 'человек')) +
    t('Запланировано', money(sum), Math.round(sum / S.budget * 100) + '% бюджета') +
    t('Остаётся на остальное', money(free), free < 0 ? 'план больше бюджета' : 'еда, транспорт, мелочи', free < 0 ? 'warn' : 'good') +
    t('На остальное в день', money(free / days), money(free / days / ppl) + ' на человека', free < 0 ? 'warn' : '');
  const f = document.activeElement;
  if (f !== $('plCur')) $('plCur').innerHTML = curOpts($('plCur').value || S.plCur || 'USD');
  if (f !== $('plUnit')) { const u = $('plUnit').value || 'nights'; $('plUnit').innerHTML = opts([['nights', 'ночей'], ['days', 'дней'], ['lessons', 'уроков'], ['times', 'раз']], u); }
  if (f !== $('plCat')) { const v = $('plCat').value || S.plCat || 'stay'; $('plCat').innerHTML = opts(S.cats.map(c => [c.id, c.name]), hasCat(v) ? v : 'stay'); }
  const byPlan = {};
  for (const p of S.planned) byPlan[p.cat] = (byPlan[p.cat] || 0) + conv(planTotal(p), p.cur);
  const rows = S.cats.filter(c => byPlan[c.id]).map(c => [c, byPlan[c.id], st.byCat[c.id] || 0]);
  $('plCats').innerHTML = rows.length ? rows.map(([c, pv, fv]) => '<div class="cat"><span>' + esc(c.name) + '</span><i><b style="width:' + Math.min(100, fv / pv * 100) + '%;background:' + (fv > pv ? 'var(--bad)' : esc(c.color)) + '"></b></i><span class="num">' + esc(money(fv)) + ' <small>из ' + esc(money(pv)) + '</small></span></div>').join('') +
    '<p class="hint">Полоса — сколько уже потрачено по категории из запланированного.</p>' : '<p class="empty">Появится, когда добавите что-нибудь в план.</p>';
  const items = [...S.planned].sort((a, b) => S.cats.findIndex(c => c.id === a.cat) - S.cats.findIndex(c => c.id === b.cat));
  $('plList').innerHTML = items.length ? items.map(p => {
    const c = catOf(p.cat), tot = planTotal(p);
    return '<div class="it"><span class="dot" style="background:' + esc(c.color) + '"></span><button class="what" data-pedit="' + esc(p.id) + '"><b>' + esc(p.note) + '</b><small>' + esc([c.name, planFor(p)].filter(Boolean).join(' · ')) + '</small></button><span class="amt num">' + esc(fmtCur(tot, p.cur)) + (p.cur !== view() ? '<small>≈ ' + esc(money(conv(tot, p.cur))) + '</small>' : '') + '</span><button class="x" data-pdel="' + esc(p.id) + '" aria-label="Удалить из плана">×</button>' +
      (askDel === 'p:' + p.id ? '<div class="confirm"><span>Убрать из плана?</span><button class="btn" data-pyes="' + esc(p.id) + '">Убрать</button><button class="btn" data-pno="1">Нет</button></div>' : '') + '</div>';
  }).join('') : '<p class="empty">Пока пусто. Добавьте жильё, сёрфинг, экскурсии — всё, что знаете заранее.</p>';
}
$('plList').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.pdel) { askDel = 'p:' + b.dataset.pdel; renderPlan(); return; }
  if (b.dataset.pno) { askDel = null; renderPlan(); return; }
  if (b.dataset.pyes) { const gone = S.planned.find(p => p.id === b.dataset.pyes); S.planned = S.planned.filter(p => p.id !== b.dataset.pyes); askDel = null; persist(); render(); toast('Убрано из плана', () => { if (gone) S.planned.push(gone); }); return; }
  if (b.dataset.pedit) {
    const p = S.planned.find(x => x.id === b.dataset.pedit); if (!p) return;
    plEdit = p.id; $('plNote').value = p.note; $('plAmt').value = p.amount; $('plN').value = p.n > 0 ? p.n : ''; $('plCur').value = p.cur; $('plUnit').value = p.unit || 'nights'; $('plCat').value = p.cat;
    $('plAddH').textContent = 'Изменить план'; $('plSave').textContent = 'Сохранить'; $('plCancel').hidden = false; plMsg(''); plCalc();
    $('plAddH').scrollIntoView({behavior: 'smooth'});
  }
});

/* ---------- render all ---------- */
function render() {
  recalcRate(); renderHero(); fillPlan(); renderTiles(); renderAccSw(); renderCats(); renderList();
  fillXSelects(); renderX(); renderAccounts(); renderCatEdit(); renderPlan(); marketLine();
  $('rateHint').textContent = R.lkr ? 'Рупии сейчас считаются по вашим обменам: 1 USD ≈ ' + nf.format(R.lkr) + ' LKR. Курс выше нужен, пока обменов нет.' : 'Как только запишете обмен в рупии, траты в рупиях будут пересчитываться по вашему реальному курсу.';
}

/* ---------- boot ---------- */
(async () => {
  try {
    const st = await kvGet('state');
    if (st) { S = {...DEF(), ...st.S}; E = Array.isArray(st.E) ? st.E : []; X = Array.isArray(st.X) ? st.X : []; D = Array.isArray(st.D) ? st.D : []; }
    Q = (await qAll()) || [];
  } catch (e) {
    $('dataMsg').textContent = 'Память телефона недоступна (приватный режим?). Данные не сохранятся после закрытия.';
  }
  migrate();
  fillSettings(); setTab('plan'); render(); renderDrafts(); renderNet();
  $('welcome').hidden = !!aiKey();
  if (!S.saved) pMsg('Укажите бюджет, сколько человек и даты — ниже сразу посчитается, сколько выходит в день.');
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  processQueue(); updateRates();
})();
setInterval(() => { if (ST && ST.t !== today()) render(); }, 60000);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
}
