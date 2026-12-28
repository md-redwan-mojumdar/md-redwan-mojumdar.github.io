{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const NAMES = {absolute: ['Growing, CO₂ falling', 'Decoupled'], relative: ['CO₂ rising slower than GDP', 'Partly decoupled'],
  coupled: ['CO₂ rising as fast or faster', 'Not decoupled'], shrinking: ['Economy not growing', 'Shrinking'], nodata: ['No trade data', 'Unknown']};
const KAYA = {population: 'More or fewer people', affluence: 'Income per person', energy_intensity: 'Energy per $ of GDP', carbon_intensity: 'CO₂ per unit of energy'};
const pct = g => g === null ? '–' : `${((Math.exp(g) - 1) * 100).toFixed(1).replace(/^-0\.0$/, '0.0').replace('-', '−')}%`;
const signed = (v, d = 0) => (v < 0 ? '−' : '+') + Math.abs(v).toLocaleString('en', {maximumFractionDigits: d, minimumFractionDigits: d});
const state = {from: 2000, to: 2022, measure: 'co2', country: 'GBR', only: null, sort: 'co2', dir: 1};
let panel, summary, rows = [], dots = [];

const eff = r => state.measure === 'co2' ? {e: r.co2, s: r.status} : {e: r.cons, s: r.statusCons};
function tip(text, x, y) {
  const t = $('tip');
  t.hidden = !text;
  if (!text) return;
  t.textContent = text;
  t.style.left = Math.max(8, Math.min(x + 14, innerWidth - t.offsetWidth - 8)) + 'px';
  t.style.top = Math.max(8, Math.min(y + 14, innerHeight - t.offsetHeight - 8)) + 'px';
}
const ticks = (a, b, n) => {
  const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].find(k => k * p >= raw) * p, out = [];
  for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
};

function scatter() {
  const svg = $('scatter'), W = svg.clientWidth, H = svg.clientHeight, m = {l: 44, r: 10, t: 12, b: 44};
  if (!W) return;
  const P = g => (Math.exp(g) - 1) * 100;
  const pts = rows.map(r => ({r, ...eff(r)})).filter(d => d.s !== 'nodata').map(d => ({...d, gx: P(d.r.gdp), gy: P(d.e)}));
  const ext = k => { const v = pts.map(d => d[k]); return [Math.min(0, ...v) - 1, Math.max(0, ...v) + 1]; };
  const [x0, x1] = ext('gx'), [y0, y1] = ext('gy');
  const X = v => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r), Y = v => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b);
  const big = Math.max(...pts.map(d => d.r.size)), R = v => 3.5 + Math.sqrt(v / big) * (W < 600 ? 22 : 36);
  const top = Math.min(x1, y1);
  let s = `<path d="M${X(0)} ${Y(0)}H${X(x1)}V${Y(y0)}H${X(0)}Z" fill="var(--absolute)" opacity=".2"/>`;
  for (const v of ticks(x0, x1, W < 600 ? 5 : 9)) s += `<path d="M${X(v)} ${m.t}V${H - m.b}" stroke="var(--line)"/><text x="${X(v)}" y="${H - m.b + 18}" text-anchor="middle">${String(v).replace("-", "−")}%</text>`;
  for (const v of ticks(y0, y1, 7)) s += `<path d="M${m.l} ${Y(v)}H${W - m.r}" stroke="${v ? 'var(--line)' : '#8c9ad0'}"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end">${String(v).replace('-', '−')}%</text>`;
  s += `<path d="M${X(0)} ${m.t}V${H - m.b}M${X(0)} ${Y(0)}L${X(top)} ${Y(top)}" stroke="#8c9ad0"/>`;
  s += `<text x="${W - m.r}" y="${H - 6}" text-anchor="end">GDP growth per year</text><text x="${m.l}" y="${m.t - 1}">CO₂ growth per year</text>`;
  s += `<text class="hi" x="${W - m.r - 6}" y="${H - m.b - 10}" text-anchor="end">Growing while CO₂ falls</text>`;
  const boxes = [[W - m.r - 170, H - m.b - 26, 176, 24], [m.l, 0, 150, 18]];
  dots = pts.map(d => ({...d, x: X(d.gx), y: Y(d.gy), rad: R(d.r.size)})).sort((a, b) => b.rad - a.rad);
  for (const d of dots) {
    const sel = d.r.iso === state.country, dim = state.only && d.s !== state.only && !sel;
    s += `<circle cx="${d.x}" cy="${d.y}" r="${d.rad}" fill="var(--${d.s})" fill-opacity="${dim ? .12 : .82}" stroke="${sel ? '#fff' : 'var(--bg)'}" stroke-width="${sel ? 3 : 1.5}"/>`;
  }
  const order = [...dots].sort((a, b) => (b.r.iso === state.country) - (a.r.iso === state.country) || b.rad - a.rad);
  let n = 0;
  for (const d of order) {
    const sel = d.r.iso === state.country;
    if (n >= (W < 600 ? 7 : 18) || (state.only && d.s !== state.only && !sel)) continue;
    const w = d.r.name.length * 7.2 + 4;
    let placed = false;
    for (const [bx, by] of [[d.x + d.rad + 5, d.y - 8], [d.x - d.rad - 5 - w, d.y - 8], [d.x - w / 2, d.y - d.rad - 19], [d.x - w / 2, d.y + d.rad + 3]]) {
      if (bx < m.l || bx + w > W || by < 0 || by + 16 > H - m.b) continue;
      if (boxes.some(b => bx < b[0] + b[2] && bx + w > b[0] && by < b[1] + b[3] && by + 16 > b[1])) continue;
      if (dots.some(o => o !== d && o.rad > 6 && o.x + o.rad > bx && o.x - o.rad < bx + w && o.y + o.rad > by && o.y - o.rad < by + 16)) continue;
      boxes.push([bx, by, w, 16]);
      s += `<text class="hi" x="${bx + 2}" y="${by + 13}">${esc(d.r.name)}</text>`;
      n++;
      placed = true;
      break;
    }
    // The selected country and the largest emitters are always named, on top of their own bubble if need be.
    if (!placed && (sel || d.rad > (W < 600 ? 11 : 17))) {
      const bx = Math.max(m.l, Math.min(d.x - w / 2, W - w)), at = [d.y - 8, d.y - 24, d.y + 8, d.y - 40, d.y + 24].find(by => !boxes.some(b => bx < b[0] + b[2] && bx + w > b[0] && by < b[1] + b[3] && by + 16 > b[1])) ?? d.y - 8;
      boxes.push([bx, at, w, 16]);
      s += `<text class="hi halo" x="${bx + 2}" y="${at + 13}">${esc(d.r.name)}</text>`;
      n++;
    }
  }
  svg.innerHTML = s;
}
function nearest(ev) {
  const b = $('scatter').getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top;
  let best = null, bd = 26;
  for (const d of dots) {
    const q = Math.max(0, Math.hypot(d.x - x, d.y - y) - d.rad) + d.rad / 1000;
    if (q < bd) { bd = q; best = d; }
  }
  return best;
}

function bars(items, unit, digits) {
  const lo = Math.min(0, ...items.map(d => d.v)), hi = Math.max(0, ...items.map(d => d.v)), at = v => (v - lo) / (hi - lo || 1) * 100;
  return items.map(d => `<div class="bar"><span>${esc(d.name)}</span><span class="track"><i style="left:${at(Math.min(0, d.v))}%;width:${Math.abs(at(d.v) - at(0))}%;background:var(--${d.v < 0 ? 'absolute' : 'coupled'});border-radius:${d.v < 0 ? '4px 0 0 4px' : '0 4px 4px 0'}"></i><s style="left:${at(0)}%"></s></span><b>${signed(d.v, digits)} ${unit}</b></div>`).join('');
}

function lines(c) {
  const svg = $('lines'), W = svg.clientWidth, H = svg.clientHeight, m = {l: 38, r: 104, t: 12, b: 28};
  if (!W) return;
  const a = state.from - 1990, b = state.to - 1990, n = b - a;
  const series = [['GDP', c.gdp, 'var(--ink)'], ['CO₂ made', c.co2, 'var(--co2)'], ['CO₂ consumed', c.cons, 'var(--cons)']]
    .filter(s => s[1][a]).map(([name, v, col]) => ({name, col, v: v.slice(a, b + 1).map(x => x === null ? null : x / v[a] * 100)}));
  const all = series.flatMap(s => s.v.filter(v => v !== null)), lo = Math.min(...all) * .95, hi = Math.max(...all) * 1.04;
  const X = i => m.l + i / n * (W - m.l - m.r), Y = v => H - m.b - (v - lo) / (hi - lo) * (H - m.t - m.b);
  let s = ticks(lo, hi, 5).map(v => `<path d="M${m.l} ${Y(v)}H${W - m.r}" stroke="${v === 100 ? '#8c9ad0' : 'var(--line)'}"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('');
  s += `<text x="${X(0)}" y="${H - 6}">${state.from}</text><text x="${X(n)}" y="${H - 6}" text-anchor="end">${state.to}</text>`;
  const ends = series.map(q => { let i = n; while (i > 0 && q.v[i] === null) i--; return {q, i, y: Y(q.v[i])}; }).sort((p, q) => p.y - q.y);
  ends.forEach((e, i) => { if (i && e.y - ends[i - 1].y < 17) e.y = ends[i - 1].y + 17; });
  const over = ends.length ? Math.max(0, ends[ends.length - 1].y - (H - m.b)) : 0;
  for (const e of ends) {
    const d = e.q.v.map((v, i) => v === null ? '' : `${i && e.q.v[i - 1] !== null ? 'L' : 'M'}${X(i)} ${Y(v)}`).join('');
    s += `<path d="${d}" fill="none" stroke="${e.q.col}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(e.i)}" cy="${Y(e.q.v[e.i])}" r="4" fill="${e.q.col}"/><text class="hi" x="${W - m.r + 10}" y="${e.y - over + 4}">${e.q.name}</text>`;
  }
  svg.innerHTML = s + `<path id="cross" stroke="#fff" visibility="hidden"/>`;
  svg.onpointermove = ev => {
    const i = Math.max(0, Math.min(n, Math.round((ev.clientX - svg.getBoundingClientRect().left - m.l) / (W - m.l - m.r) * n)));
    $('cross').setAttribute('d', `M${X(i)} ${m.t}V${H - m.b}`);
    $('cross').setAttribute('visibility', 'visible');
    tip([state.from + i, ...series.map(q => `${q.v[i] === null ? '–' : q.v[i].toFixed(0)}  ${q.name}`)].join('\n'), ev.clientX, ev.clientY);
  };
  svg.onpointerleave = () => { tip(); $('cross').setAttribute('visibility', 'hidden'); };
}

function profile() {
  const c = panel.find(c => c.iso === state.country), r = rows.find(r => r.iso === state.country);
  const verdict = {absolute: 'grew while its CO₂ fell', relative: 'grew, and its CO₂ rose more slowly', coupled: 'grew, and its CO₂ rose at least as fast', shrinking: 'did not grow over this period'};
  $('cname').textContent = `${c.name} ${verdict[r.status]}`;
  $('csum').textContent = `From ${state.from} to ${state.to}, GDP trended ${pct(r.gdp)} a year and CO₂ made inside the country ${pct(r.co2)}. ` +
    (r.cons === null ? 'There is no complete trade-adjusted data for it in this period.' : `CO₂ in what it consumed trended ${pct(r.cons)}.`);
  $('ltitle').textContent = `GDP and CO₂, ${state.from} = 100`;
  lines(c);
  const k = Model.lmdi(c, state.from, state.to), d = c.co2[state.to - 1990] - c.co2[state.from - 1990], dig = c.co2[state.to - 1990] < 100 ? 1 : 0;
  $('kaya').innerHTML = k ? bars(Object.entries(KAYA).map(([f, name]) => ({name, v: k[f]})), 'Mt', dig) : '';
  $('kayanote').textContent = k ? `Million tonnes of CO₂ a year. Together these add up to the change between the two end years, ${signed(d, dig)} Mt.` : 'No energy data for this country in one of these years, so the split can’t be calculated.';
}

function counts() {
  const n = {};
  for (const r of rows) { const s = eff(r).s; n[s] = (n[s] || 0) + 1; }
  $('counts').innerHTML = Object.keys(NAMES).filter(k => k !== 'nodata').map(k => `<button type="button" data-k="${k}" aria-pressed="${state.only === k}"><i class="dot" style="background:var(--${k})"></i><span>${NAMES[k][1]}<small>${NAMES[k][0]}</small></span><b>${n[k] || 0}</b></button>`).join('');
  const both = rows.filter(r => r.status === 'absolute' && r.statusCons === 'absolute').length, has = rows.filter(r => r.cons !== null).length;
  $('note').textContent = `${state.from} to ${state.to}: ${both} of ${has} countries with trade data decoupled on both measures. Bubble size shows CO₂ made in ${state.to}.` + (n.nodata ? ` ${n.nodata} countries without trade data are not shown.` : '') + ' Select a bubble to see that country.';
}

const COLS = [['name', 'Country'], ['gdp', 'GDP a year'], ['co2', 'CO₂ made'], ['cons', 'CO₂ consumed'], ['status', 'Pattern']];
function table() {
  const key = r => state.sort === 'status' ? Object.keys(NAMES).indexOf(eff(r).s) : r[state.sort];
  const sorted = [...rows].sort((a, b) => {
    const x = key(a), y = key(b);
    if (x === null || y === null) return (x === null) - (y === null);
    return (typeof x === 'string' ? x.localeCompare(y) : x - y) * state.dir;
  });
  $('heads').innerHTML = COLS.map(([k, n]) => `<th aria-sort="${state.sort === k ? (state.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-s="${k}">${n}${state.sort === k ? (state.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('');
  $('rows').innerHTML = sorted.map(r => `<tr data-i="${esc(r.iso)}"><td class="name">${esc(r.name)}</td><td>${pct(r.gdp)}</td><td>${pct(r.co2)}</td><td>${pct(r.cons)}</td><td><i class="dot" style="background:var(--${eff(r).s})"></i>${NAMES[eff(r).s][1]}</td></tr>`).join('');
}

function findings() {
  const k = summary.kaya_both;
  $('up').textContent = ((k.population + k.affluence) / 1000).toFixed(1);
  $('kaya26').innerHTML = bars(Object.entries(KAYA).map(([f, name]) => ({name, v: k[f]})), 'Mt', 0);
  const base = Model.classify(panel, 2000, 2022), lost = base.filter(r => r.status === 'absolute' && r.cons !== null && r.statusCons !== 'absolute').sort((a, b) => b.cons - a.cons);
  const lo = -.026, hi = .026, at = v => (v - lo) / (hi - lo) * 100;
  $('trade').innerHTML = lost.map(r => `<div class="bar"><span>${esc(r.name)}</span><span class="track"><s style="left:${at(0)}%"></s><em style="left:${at(r.co2)}%;width:${at(r.cons) - at(r.co2)}%"></em><u style="left:${at(r.co2)}%;background:var(--co2)"></u><u style="left:${at(r.cons)}%;background:var(--cons)"></u></span><b>${pct(r.co2)} → ${pct(r.cons)}</b></div>`).join('');
  const E = summary.elasticities, a = -.45, b = 1, p = v => (v - a) / (b - a) * 100;
  $('elas').innerHTML = E.map(e => `<div class="bar"><span>${esc(e.name)}</span><span class="track"><s style="left:${p(0)}%"></s><em style="left:${p(e.lo)}%;width:${p(e.hi) - p(e.lo)}%"></em><u style="left:${p(e.b)}%;background:var(--${e.name.includes('with Kuwait') ? 'coupled' : 'absolute'})"></u></span><b>${e.b.toFixed(2)}</b></div>`).join('');
  const S = summary.sensitivity, starts = [...new Set(S.map(d => d.start))], ends = [2015, 2019, 2022];
  $('sens').innerHTML = '<span></span>' + ends.map(e => `<span class="soft">to ${e}</span>`).join('') + starts.map(s => `<span class="soft">${s}</span>` + ends.map(e => {
    const d = S.find(d => d.start === s && d.end === e);
    return d ? `<span class="c${s === 2000 && e === 2022 ? ' base' : ''}" style="background:color-mix(in oklab,#0f6874 ${(d.both - 12) / 21 * 100}%,#1b2a5e)">${d.both}</span>` : '<span class="soft">–</span>';
  }).join('')).join('');
}

function render() {
  rows = Model.classify(panel, state.from, state.to);
  for (const [id, k] of [['from', 'from'], ['to', 'to'], ['measure', 'measure'], ['country', 'country']]) $(id).value = state[k];
  counts(); scatter(); profile(); table();
}
function fillYears() {
  const opt = (a, b) => Array.from({length: b - a + 1}, (_, i) => `<option>${a + i}</option>`).join('');
  $('from').innerHTML = opt(1990, 2012);
  $('to').innerHTML = opt(2000, 2022);
}

async function start(saved) {
  try {
    [panel, [summary]] = await Promise.all(['panel.json', 'summary.json'].map(f => fetch(f).then(r => { if (!r.ok) throw Error(f); return r.json(); })));
  } catch (e) {
    $('note').textContent = 'The data did not load. If you opened this file directly, start a local web server as the README describes.';
    return;
  }
  Object.assign(state, saved);
  fillYears();
  $('country').innerHTML = [...panel].sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="${esc(c.iso)}">${esc(c.name)}</option>`).join('');
  $('controls').addEventListener('change', ev => {
    const id = ev.target.id, v = ev.target.value;
    state[id] = id === 'from' || id === 'to' ? +v : v;
    // A trend needs at least ten years to mean much.
    if (state.to - state.from < 10) id === 'from' ? state.to = Math.min(2022, state.from + 10) : state.from = Math.max(1990, state.to - 10);
    render();
  });
  $('counts').addEventListener('click', ev => {
    const k = ev.target.closest('button')?.dataset.k;
    if (!k) return;
    state.only = state.only === k ? null : k;
    counts(); scatter();
    $('counts').querySelector(`[data-k=${k}]`).focus();
  });
  $('scatter').addEventListener('pointermove', ev => {
    const d = nearest(ev);
    tip(d && `${d.r.name}\n${pct(d.r.gdp)} GDP a year\n${pct(d.r.co2)} CO₂ made\n${pct(d.r.cons)} CO₂ consumed`, ev.clientX, ev.clientY);
  });
  $('scatter').addEventListener('pointerleave', () => tip());
  $('scatter').addEventListener('click', ev => { const d = nearest(ev); if (d) { state.country = d.r.iso; render(); } });
  $('heads').addEventListener('click', ev => {
    const k = ev.target.closest('button')?.dataset.s;
    if (!k) return;
    state.dir = state.sort === k ? -state.dir : 1;
    state.sort = k;
    table();
    $('heads').querySelector(`[data-s=${k}]`).focus();
  });
  $('rows').addEventListener('click', ev => {
    const i = ev.target.closest('tr')?.dataset.i;
    if (i) { state.country = i; render(); $('cname').scrollIntoView({block: 'start'}); }
  });
  findings();
  render();
  const resize = new ResizeObserver(() => { scatter(); lines(panel.find(c => c.iso === state.country)); });
  resize.observe($('scatter'));
  window.claude?.hot?.snapshot?.(() => state);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
