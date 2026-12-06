(() => {
'use strict';
const KEY = 'presyopro.v1';
const DAY = 86400000;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ---------- state ----------
const DEFAULT_SETTINGS = { name: 'RAN21', contact: '', markup: 15, minMargin: 8, valid: 7, pin: '1234', vat: true };
function sampleItems() {
  const now = Date.now();
  return window.SAMPLE_ITEMS.map(([name, cat, unit, cost, price, aliases], i) => ({
    id: 'i' + (i + 1), name, cat, unit, cost, price, aliases, updated: now - ((i * 7) % 41) * DAY
  }));
}
function freshQuote() { return { id: null, no: null, customer: '', project: '', lines: [], discount: 0, delivery: 0, created: Date.now() }; }
function freshState() { return { items: sampleItems(), settings: { ...DEFAULT_SETTINGS }, quote: freshQuote(), quotes: [], seq: 1, mode: 'owner' }; }

let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
if (!S || !Array.isArray(S.items)) S = freshState();
S.settings = { ...DEFAULT_SETTINGS, ...S.settings };
if (S.settings.name === 'Sample Hardware') S.settings.name = 'RAN21';
if (!S.lang) S.lang = /^(fil|tl)/i.test(navigator.language || '') ? 'tl' : 'en';
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

// ---------- language ----------
function t(k, v = {}) {
  const s = (window.I18N[S.lang] || {})[k] ?? window.I18N.en[k] ?? k;
  return s.replace(/\{(\w+)\}/g, (m, x) => (x in v ? v[x] : m));
}
function applyLang() {
  document.documentElement.lang = S.lang === 'tl' ? 'fil' : 'en';
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  $$('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === S.lang)));
  setInstallText();
}
const t_ = t; // alias for spots where a local named t holds totals
function setLang(l) { S.lang = l; save(); applyLang(); renderAll(); }
$$('.lang button').forEach(b => b.onclick = () => setLang(b.dataset.lang));

// ---------- helpers ----------
const fmt0 = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 2 });
const fmt2 = new Intl.NumberFormat('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const peso = n => '₱' + fmt0.format(n || 0);
const peso2 = n => '₱' + fmt2.format(n || 0);
const r2 = n => Math.round(n * 100) / 100;
const pct = n => (Math.round(n * 10) / 10) + '%';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().replace(/["'(),/]/g, ' ').replace(/\s+/g, ' ').trim();
const markupOf = (c, p) => c > 0 ? (p - c) / c * 100 : 0;
const marginOf = (c, p) => p > 0 ? (p - c) / p * 100 : 0;
function nicePrice(n) { return n < 100 ? Math.ceil(n) : Math.ceil(n / 5) * 5; }
const suggest = (cost, m) => nicePrice(cost * (1 + m / 100));
const isOwner = () => S.mode === 'owner';
function ago(ts) {
  const d = Math.floor((Date.now() - ts) / DAY);
  return d <= 0 ? t('today') : d === 1 ? t('yesterday') : d < 31 ? t('daysAgo', { n: d }) : new Date(ts).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2000);
}
function cats() { return [...new Set(S.items.map(i => i.cat))].sort(); }

function search(q, cat) {
  const toks = norm(q).split(' ').filter(Boolean);
  const out = [];
  for (const it of S.items) {
    if (cat && it.cat !== cat) continue;
    const hay = norm([it.name, it.cat, it.aliases, it.unit].join(' '));
    if (!toks.every(t => hay.includes(t))) continue;
    const n = norm(it.name);
    let score = 0;
    toks.forEach(t => { if (n.includes(t)) score += 2; if (n.startsWith(t)) score += 3; });
    out.push([score, it]);
  }
  return out.sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name)).map(x => x[1]);
}
function highlight(raw, q) {
  const toks = norm(q).split(' ').filter(t => t.length > 0);
  if (!toks.length) return esc(raw);
  const low = raw.toLowerCase(), mask = new Array(raw.length).fill(false);
  toks.forEach(t => { let i = low.indexOf(t); while (i > -1) { for (let k = i; k < i + t.length; k++) mask[k] = true; i = low.indexOf(t, i + 1); } });
  let html = '', on = false;
  for (let i = 0; i < raw.length; i++) {
    if (mask[i] && !on) { html += '<mark>'; on = true; }
    if (!mask[i] && on) { html += '</mark>'; on = false; }
    html += esc(raw[i]);
  }
  return html + (on ? '</mark>' : '');
}
function ownerPills(it) {
  const m = marginOf(it.cost, it.price), bad = it.price < it.cost || m < S.settings.minMargin;
  return `<span class="pill">${t('cost')} ${peso(it.cost)}</span>
    <span class="pill ${bad ? 'bad' : 'good'}">${t('profit')} ${peso(r2(it.price - it.cost))}</span>
    <span class="pill ${bad ? 'bad' : 'good'}">${t('margin')} ${pct(m)}</span>
    <span class="pill">${t('markup')} ${pct(markupOf(it.cost, it.price))}</span>`;
}

// ---------- mode ----------
function applyMode() {
  document.body.classList.toggle('staff', !isOwner());
  const b = $('#modeBtn'); b.textContent = isOwner() ? t('owner') : t('staff'); b.classList.toggle('staff', !isOwner());
}
$('#modeBtn').onclick = () => {
  if (isOwner()) { S.mode = 'staff'; save(); applyMode(); renderAll(); toast(t('staffToast')); }
  else { $('#pinInput').value = ''; $('#pinErr').textContent = ''; $('#pinDlg').showModal(); }
};
$('#pinForm').addEventListener('submit', e => {
  if (e.submitter?.value !== 'ok') return;
  if ($('#pinInput').value === String(S.settings.pin)) { S.mode = 'owner'; save(); applyMode(); renderAll(); toast(t('ownerToast')); }
  else { e.preventDefault(); $('#pinErr').textContent = t('wrongPin'); }
});

// ---------- tabs ----------
let view = 'search';
$$('.tab').forEach(t => t.onclick = () => {
  view = t.dataset.view;
  $$('.tab').forEach(x => x.classList.toggle('active', x === t));
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  renderAll(); window.scrollTo(0, 0);
});

// ---------- search view ----------
let chip = '';
function renderChips() {
  $('#chips').innerHTML = ['', ...cats()].map(c =>
    `<button type="button" class="chip ${c === chip ? 'on' : ''}" data-c="${esc(c)}">${c ? esc(c) : t('all')}</button>`).join('');
}
$('#chips').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; chip = b.dataset.c; renderChips(); renderResults(); };
$('#q').addEventListener('input', renderResults);

function renderResults() {
  const q = $('#q').value, list = search(q, chip);
  $('#searchHint').textContent = q || chip ? (list.length === 1 ? t('found1') : t('foundN', { n: list.length }))
    : t('hintAll', { n: S.items.length });
  if (!list.length) {
    $('#results').innerHTML = `<li class="empty"><b>${esc(t('noMatch', { q }))}</b>${isOwner() ? esc(t('noMatchOwner')) + '<br><br><button class="btn sm" type="button" data-addnew="1">' + esc(t('addNamed', { q })) + '</button>' : esc(t('noMatchStaff'))}</li>`;
    return;
  }
  $('#results').innerHTML = list.slice(0, 80).map(it => `
    <li class="res">
      <div class="res-top">
        <div><div class="res-name">${highlight(it.name, q)}</div><div class="res-cat">${esc(it.cat)}</div></div>
        <div class="res-price"><b>${peso(it.price)}</b><span>${esc(t('per', { u: it.unit }))}</span></div>
      </div>
      <div class="res-owner owner-only">${ownerPills(it)}</div>
      <div class="res-actions">
        <button class="btn sm" type="button" data-quote="${it.id}">${t('addQuote')}</button>
        <button class="btn ghost sm owner-only" type="button" data-edit="${it.id}">${t('editPrice')}</button>
      </div>
      <div class="updated">${t('updated', { when: ago(it.updated) })}</div>
    </li>`).join('');
}
$('#results').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.quote) addToQuote(b.dataset.quote);
  if (b.dataset.edit) openEditor(b.dataset.edit);
  if (b.dataset.addnew) openEditor(null, $('#q').value);
};

// ---------- items view ----------
$('#iq').addEventListener('input', renderItems);
function renderItems() {
  const list = search($('#iq').value, '');
  $('#itemCount').textContent = '(' + S.items.length + ')';
  const groups = {};
  list.forEach(it => (groups[it.cat] ||= []).push(it));
  const keys = Object.keys(groups).sort();
  $('#itemList').innerHTML = keys.length ? keys.map(c => `
    <div class="group"><h3>${esc(c)}</h3>${groups[c].sort((a, b) => a.name.localeCompare(b.name)).map(it => `
      <button class="irow" type="button" data-id="${it.id}">
        <div><div class="n">${esc(it.name)}</div><div class="u">${esc(t('per', { u: it.unit }))}</div></div>
        <div class="p"><b>${peso(it.price)}</b><small class="owner-only">${t('costSmall')} ${peso(it.cost)} · ${pct(marginOf(it.cost, it.price))}</small></div>
      </button>`).join('')}</div>`).join('') : `<p class="empty">${t('nothing')}</p>`;
}
$('#itemList').onclick = e => {
  const b = e.target.closest('.irow'); if (!b) return;
  if (isOwner()) openEditor(b.dataset.id); else { addToQuote(b.dataset.id); }
};
$('#addBtn').onclick = () => openEditor(null);

// ---------- item editor ----------
let editing = null;
function openEditor(id, presetName = '') {
  editing = id ? S.items.find(i => i.id === id) : null;
  $('#itemDlgTitle').textContent = editing ? t('editItem') : t('newItem');
  $('#catList').innerHTML = cats().map(c => `<option value="${esc(c)}">`).join('');
  const it = editing || { name: presetName, cat: chip || '', unit: 'pc', cost: '', price: '', aliases: '' };
  $('#fName').value = it.name; $('#fCat').value = it.cat; $('#fUnit').value = it.unit;
  $('#fCost').value = it.cost; $('#fPrice').value = it.price; $('#fAliases').value = it.aliases || '';
  $('#fMarkup').value = editing ? Math.round(markupOf(it.cost, it.price) * 10) / 10 : S.settings.markup;
  $('#fDelete').style.visibility = editing ? 'visible' : 'hidden';
  updateProfitBar();
  $('#itemDlg').showModal();
}
function updateProfitBar() {
  const c = +$('#fCost').value, p = +$('#fPrice').value, bar = $('#fProfit');
  if (!c || !p) { bar.textContent = t('profitEmpty'); bar.className = 'profitbar'; return; }
  const m = marginOf(c, p), bad = p < c || m < S.settings.minMargin;
  bar.className = 'profitbar' + (bad ? ' bad' : '');
  bar.textContent = p < c ? t('losing', { x: peso2(c - p) })
    : t('profitLine', { x: peso2(p - c), m: pct(m) }) + (bad ? t('belowFloor', { f: S.settings.minMargin }) : '');
}
$('#fCost').addEventListener('input', () => {
  const c = +$('#fCost').value, m = $('#fMarkup').value;
  if (c && m !== '') $('#fPrice').value = suggest(c, +m);
  updateProfitBar();
});
$('#fMarkup').addEventListener('input', () => {
  const c = +$('#fCost').value, m = $('#fMarkup').value;
  if (c && m !== '') $('#fPrice').value = suggest(c, +m);
  updateProfitBar();
});
$('#fPrice').addEventListener('input', () => {
  const c = +$('#fCost').value, p = +$('#fPrice').value;
  if (c && p) $('#fMarkup').value = Math.round(markupOf(c, p) * 10) / 10;
  updateProfitBar();
});
$('#fSuggest').onclick = () => {
  const c = +$('#fCost').value; if (!c) return toast(t('enterCost'));
  $('#fMarkup').value = S.settings.markup; $('#fPrice').value = suggest(c, S.settings.markup); updateProfitBar();
};
$('#fDelete').onclick = () => {
  if (!editing || !confirm(t('confirmDelete', { n: editing.name }))) return;
  S.items = S.items.filter(i => i !== editing); save(); $('#itemDlg').close(); renderAll(); toast(t('itemDeleted'));
};
$('#itemForm').addEventListener('submit', e => {
  if (e.submitter?.value !== 'save') return;
  const d = { name: $('#fName').value.trim(), cat: $('#fCat').value.trim(), unit: $('#fUnit').value.trim(),
    cost: r2(+$('#fCost').value), price: r2(+$('#fPrice').value), aliases: $('#fAliases').value.trim() };
  if (editing) {
    if (editing.cost !== d.cost || editing.price !== d.price) d.updated = Date.now();
    Object.assign(editing, d);
  } else {
    S.items.push({ id: 'i' + Date.now().toString(36), ...d, updated: Date.now() });
  }
  save(); renderAll(); toast(editing ? t('saved') : t('itemAdded'));
});

// ---------- bulk adjust ----------
$('#bulkBtn').onclick = () => {
  $('#bCat').innerHTML = `<option value="">${t('allCats')}</option>` +cats().map(c => `<option>${esc(c)}</option>`).join('');
  bulkPreview(); $('#bulkDlg').showModal();
};
function bulkCalc(it, p, mode) {
  const cost = r2(it.cost * (1 + p / 100));
  const price = mode === 'keep' ? nicePrice(cost * (it.price / it.cost)) : it.price;
  return { cost, price };
}
function bulkPreview() {
  const c = $('#bCat').value, p = +$('#bPct').value || 0, mode = $('#bMode').value;
  const list = S.items.filter(i => !c || i.cat === c);
  if (!list.length) { $('#bPreview').textContent = ''; return; }
  const ex = list[0], n = bulkCalc(ex, p, mode);
  $('#bPreview').textContent = t('bulkPreview', { n: list.length, name: ex.name, a: peso(ex.cost), b: peso(n.cost), c: peso(ex.price), d: peso(n.price) });
}
['#bCat', '#bPct', '#bMode'].forEach(s => $(s).addEventListener('input', bulkPreview));
$('#bulkForm').addEventListener('submit', e => {
  if (e.submitter?.value !== 'apply') return;
  const c = $('#bCat').value, p = +$('#bPct').value || 0, mode = $('#bMode').value;
  let n = 0;
  S.items.forEach(it => { if (c && it.cat !== c) return; Object.assign(it, bulkCalc(it, p, mode), { updated: Date.now() }); n++; });
  save(); renderAll(); toast(t('pricesUpdated', { n }));
});

// ---------- quotation ----------
const Q = () => S.quote;
function addToQuote(id) {
  const it = S.items.find(i => i.id === id); if (!it) return;
  const line = Q().lines.find(l => l.id === id);
  if (line) line.qty = r2(line.qty + 1);
  else Q().lines.push({ id, name: it.name, unit: it.unit, price: it.price, cost: it.cost, qty: 1 });
  save(); renderBadge(); toast(t('added', { n: it.name }));
  if (view === 'quote') renderQuote();
}
function quoteTotals(q) {
  const sub = q.lines.reduce((s, l) => s + l.price * l.qty, 0);
  const cost = q.lines.reduce((s, l) => s + l.cost * l.qty, 0);
  const total = Math.max(0, sub - (+q.discount || 0) + (+q.delivery || 0));
  const profit = sub - (+q.discount || 0) - cost;
  return { sub: r2(sub), cost: r2(cost), total: r2(total), profit: r2(profit) };
}
function renderBadge() {
  const n = Q().lines.length, b = $('#qBadge'); b.hidden = !n; b.textContent = n;
}
$('#qAdd').addEventListener('input', () => {
  const q = $('#qAdd').value;
  $('#qPick').innerHTML = q ? search(q, '').slice(0, 6).map(it =>
    `<li><button type="button" data-id="${it.id}"><span>${highlight(it.name, q)}</span><span><span class="num">${peso(it.price)}</span> <span class="add">+</span></span></button></li>`).join('') : '';
});
$('#qPick').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  addToQuote(b.dataset.id); $('#qAdd').value = ''; $('#qPick').innerHTML = ''; renderQuote();
};
$('#qCustomer').addEventListener('input', e => { Q().customer = e.target.value; save(); });
$('#qProject').addEventListener('input', e => { Q().project = e.target.value; save(); });

function renderQuote() {
  const q = Q();
  $('#quoteTitle').textContent = q.no ? q.no : t('newQuote');
  $('#qCustomer').value = q.customer; $('#qProject').value = q.project;
  $('#savedCount').textContent = S.quotes.length;
  $('#qLines').innerHTML = q.lines.length ? q.lines.map((l, i) => `
    <li class="qline">
      <div class="qline-top"><div><div class="n">${esc(l.name)}</div><div class="u">${peso2(l.price)} / ${esc(l.unit)}</div></div>
      <div class="amt">${peso2(l.price * l.qty)}</div></div>
      <div class="qline-bot">
        <div class="stepper"><button type="button" data-dec="${i}" aria-label="${t('less')}">−</button>
        <input type="number" inputmode="decimal" min="0" step="any" value="${l.qty}" data-qty="${i}" aria-label="${t('qty')}">
        <button type="button" data-inc="${i}" aria-label="${t('more')}">+</button></div>
        <button class="linkbtn" type="button" data-del="${i}">${t('remove')}</button>
      </div>
    </li>`).join('') : `<li class="empty"><b>${t('noItems')}</b>${esc(t('noItemsSub'))}</li>`;
  renderTotals();
  renderBadge();
}
function renderTotals() {
  const q = Q(), t = quoteTotals(q), s = S.settings;
  const vatable = r2(t.total / 1.12), vat = r2(t.total - vatable);
  const m = t.sub ? t.profit / (t.sub - (+q.discount || 0)) * 100 : 0;
  $('#qTotals').innerHTML = `
    <div class="tr"><span>${t_('subtotal')}</span><span>${peso2(t.sub)}</span></div>
    <div class="tr"><span>${t_('discount')}</span><input type="number" inputmode="decimal" min="0" id="qDisc" value="${q.discount || ''}" placeholder="0"></div>
    <div class="tr"><span>${t_('delivery')}</span><input type="number" inputmode="decimal" min="0" id="qDeliv" value="${q.delivery || ''}" placeholder="0"></div>
    <div class="tr grand"><span>${t_('total')}</span><span>${peso2(t.total)}</span></div>
    ${s.vat ? `<div class="tr vat"><span>${t_('vatable')}</span><span>${peso2(vatable)}</span></div><div class="tr vat"><span>${t_('vat')}</span><span>${peso2(vat)}</span></div>` : ''}
    ${q.lines.length ? `<div class="owner-box owner-only ${t.profit < 0 || m < s.minMargin ? 'bad' : ''}">${t_('ownerBox', { c: peso2(t.cost), p: peso2(t.profit), m: pct(m) })}${t.profit < 0 ? t_('loses') : ''}</div>` : ''}`;
}
$('#qTotals').addEventListener('change', e => {
  if (e.target.id === 'qDisc') Q().discount = Math.max(0, +e.target.value || 0);
  if (e.target.id === 'qDeliv') Q().delivery = Math.max(0, +e.target.value || 0);
  save(); renderTotals();
});
$('#qLines').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const L = Q().lines;
  if (b.dataset.inc) L[b.dataset.inc].qty = r2(L[b.dataset.inc].qty + 1);
  if (b.dataset.dec) L[b.dataset.dec].qty = Math.max(0, r2(L[b.dataset.dec].qty - 1));
  if (b.dataset.del) L.splice(+b.dataset.del, 1);
  save(); renderQuote();
});
$('#qLines').addEventListener('change', e => {
  if (e.target.dataset.qty === undefined) return;
  Q().lines[e.target.dataset.qty].qty = Math.max(0, r2(+e.target.value || 0)); save(); renderQuote();
});

function saveQuote(silent) {
  const q = Q();
  if (!q.lines.length) { toast(t('addFirst')); return false; }
  if (!q.no) { q.no = `Q-${new Date().getFullYear()}-${String(S.seq++).padStart(4, '0')}`; q.id = q.no; }
  const copy = JSON.parse(JSON.stringify(q)); copy.saved = Date.now();
  const i = S.quotes.findIndex(x => x.id === q.id);
  if (i > -1) S.quotes[i] = copy; else S.quotes.unshift(copy);
  save(); renderQuote(); if (!silent) toast(t('savedNo', { no: q.no }));
  return true;
}
$('#qSave').onclick = () => saveQuote();
$('#qClear').onclick = () => {
  if (Q().lines.length && !confirm(t('confirmClear'))) return;
  S.quote = freshQuote(); save(); renderQuote();
};
function quoteText(q) {
  const s = S.settings, t = quoteTotals(q), d = new Date(q.created).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' });
  const lines = [`QUOTATION ${q.no}`, s.name, s.contact, `Date: ${d} · valid ${s.valid} days`,
    q.customer && `Customer: ${q.customer}`, q.project && `Project: ${q.project}`, ''].filter(x => x !== '' && x != null);
  lines.push('');
  q.lines.forEach(l => lines.push(`${l.name}\n   ${l.qty} ${l.unit} × ${peso2(l.price)} = ${peso2(l.price * l.qty)}`));
  lines.push('', `Subtotal: ${peso2(t.sub)}`);
  if (+q.discount) lines.push(`Less discount: ${peso2(q.discount)}`);
  if (+q.delivery) lines.push(`Delivery: ${peso2(q.delivery)}`);
  lines.push(`TOTAL: ${peso2(t.total)}`);
  if (s.vat) lines.push('Prices are VAT-inclusive.');
  return lines.join('\n');
}
$('#qShare').onclick = async () => {
  if (!saveQuote(true)) return;
  const text = quoteText(Q());
  if (navigator.share) { try { await navigator.share({ title: Q().no, text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast(t('copied')); }
  catch (e) { prompt(t('copyThis'), text); }
};
$('#qPrint').onclick = () => {
  if (!saveQuote(true)) return;
  const q = Q(), s = S.settings, t = quoteTotals(q);
  const d = new Date(q.created).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' });
  $('#printQuote').innerHTML = `
    <div class="hdr"><div><h1>${esc(s.name)}</h1><div>${esc(s.contact)}</div></div>
    <div style="text-align:right"><b>QUOTATION</b><br>${esc(q.no)}<br>${d}</div></div>
    <p>${q.customer ? '<b>Customer:</b> ' + esc(q.customer) + '<br>' : ''}${q.project ? '<b>Project:</b> ' + esc(q.project) : ''}</p>
    <table><thead><tr><th>Item</th><th class="r">Qty</th><th>Unit</th><th class="r">Unit price</th><th class="r">Amount</th></tr></thead><tbody>
    ${q.lines.map(l => `<tr><td>${esc(l.name)}</td><td class="r">${l.qty}</td><td>${esc(l.unit)}</td><td class="r">${peso2(l.price)}</td><td class="r">${peso2(l.price * l.qty)}</td></tr>`).join('')}
    </tbody><tbody>
    <tr class="tot"><td colspan="4" class="r">Subtotal</td><td class="r">${peso2(t.sub)}</td></tr>
    ${+q.discount ? `<tr class="tot"><td colspan="4" class="r">Less discount</td><td class="r">${peso2(q.discount)}</td></tr>` : ''}
    ${+q.delivery ? `<tr class="tot"><td colspan="4" class="r">Delivery</td><td class="r">${peso2(q.delivery)}</td></tr>` : ''}
    <tr class="grand"><td colspan="4" class="r">TOTAL</td><td class="r">${peso2(t.total)}</td></tr></tbody></table>
    <p style="margin-top:18pt;font-size:10pt">${s.vat ? 'Prices are VAT-inclusive. ' : ''}This quotation is valid for ${s.valid} days from the date above. Prices subject to change without prior notice after validity.</p>
    <p style="margin-top:40pt">______________________<br>Prepared by</p>`;
  window.print();
};
$('#savedBtn').onclick = () => { renderSaved(); $('#savedDlg').showModal(); };
function renderSaved() {
  $('#savedList').innerHTML = S.quotes.length ? S.quotes.map((q, i) => `
    <li><div><b>${esc(q.no)}</b> · ${peso2(quoteTotals(q).total)}<div class="meta">${esc(q.customer || t('noCustomer'))} · ${new Date(q.saved).toLocaleDateString('en-PH')}</div></div>
    <div><button class="btn sm" type="button" data-open="${i}">${t('open')}</button> <button class="linkbtn" type="button" data-rm="${i}">${t('del')}</button></div></li>`).join('')
    : `<li class="muted">${t('noSaved')}</li>`;
}
$('#savedList').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.open) { S.quote = JSON.parse(JSON.stringify(S.quotes[+b.dataset.open])); save(); $('#savedDlg').close(); renderQuote(); }
  if (b.dataset.rm && confirm(t('confirmRm'))) { S.quotes.splice(+b.dataset.rm, 1); save(); renderSaved(); renderQuote(); }
};

// ---------- settings ----------
const SMAP = { sLang: 'lang', sName: 'name', sContact: 'contact', sMarkup: 'markup', sMinMargin: 'minMargin', sValid: 'valid', sPin: 'pin', sVat: 'vat' };
function renderSettings() {
  for (const [id, k] of Object.entries(SMAP)) { const el = $('#' + id); if (k === 'lang') el.value = S.lang; else if (el.type === 'checkbox') el.checked = !!S.settings[k]; else el.value = S.settings[k]; }
}
$('#settingsForm').addEventListener('change', e => {
  const k = SMAP[e.target.id]; if (!k) return;
  if (k === 'lang') { setLang(e.target.value); return; }
  let v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  if (['markup', 'minMargin', 'valid'].includes(k)) v = Math.max(0, +v || 0);
  if (k === 'pin' && !v) { toast(t('pinEmpty')); renderSettings(); return; }
  S.settings[k] = v; save(); renderHeader(); toast(t('saved'));
});
$('#exportBtn').onclick = () => {
  const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `pricebook-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$('#importFile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!Array.isArray(d.items)) throw new Error('bad file');
    if (!confirm(t('confirmImport', { n: d.items.length }))) return;
    S = { ...freshState(), ...d, settings: { ...DEFAULT_SETTINGS, ...d.settings } }; save(); renderAll(); toast(t('restored'));
  } catch (err) { toast(t('badBackup')); }
  e.target.value = '';
};
$('#resetBtn').onclick = () => {
  if (!confirm(t('confirmReset'))) return;
  S = freshState(); save(); chip = ''; $('#q').value = ''; renderAll(); toast(t('resetDone'));
};

// ---------- dialogs: close buttons skip validation ----------
$$('dialog .x').forEach(b => { b.type = 'button'; b.onclick = () => b.closest('dialog').close(); });
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

// ---------- render ----------
function renderHeader() { $('#storeName').textContent = S.settings.name || 'My Hardware'; document.title = (S.settings.name || 'RAN21') + ' · ' + t('tagline'); }
function renderAll() {
  renderHeader(); applyMode(); renderBadge();
  if (view === 'search') { renderChips(); renderResults(); }
  if (view === 'items') renderItems();
  if (view === 'quote') renderQuote();
  if (view === 'settings') renderSettings();
}

// ---------- offline indicator ----------
function netState() { $('#offTag').hidden = navigator.onLine; }
addEventListener('online', netState); addEventListener('offline', netState);
// Ask the browser to keep this data (stops Safari/Chrome clearing it when storage runs low)
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// ---------- install banner ----------
const SHARE_ICON = '<svg aria-hidden="true" viewBox="0 0 24 24" style="width:17px;height:17px;vertical-align:-3px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>';
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const bar = $('#installBar');
let deferred = null;
if (!standalone && !localStorage.getItem('pp.installDismissed')) {
  if (isIOS) {
    $('#installBtn').hidden = true; bar.hidden = false;
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; bar.hidden = false; });
}
$('#installBtn').onclick = async () => {
  if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; bar.hidden = true;
};
$('#installX').onclick = () => { bar.hidden = true; localStorage.setItem('pp.installDismissed', '1'); };
addEventListener('appinstalled', () => { bar.hidden = true; toast(t('installed')); });

function setInstallText() {
  if (isIOS) $('#installText').innerHTML = t('installIOS', { icon: SHARE_ICON });
  else $('#installText').textContent = t('installDefault');
}
applyLang(); netState(); renderAll();

if ('serviceWorker' in navigator &&(location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
})();
