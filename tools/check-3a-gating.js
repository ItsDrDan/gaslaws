#!/usr/bin/env node
/* Under Pressure: CHEM 3A gating check (v40, class-method alignment batch 3).
   Usage: ~/.local/node/bin/node tools/check-3a-gating.js [n]   (default n = 3000 questions per generator)
   Runs the page's script in Node (no browser) as a CHEM 3A student and checks that the 3A view now includes the
   problems Dr. Dan teaches in CHEM 3A, and that every generated answer matches a calculation written here from the
   numbers printed in the prompt (own R, own +273.15, own 760 mmHg/atm, own molar masses):
   - Molar Mass & Mystery Gas: both STP and non-STP problems (n = PV/RT, then M = g ÷ mol), atm or mmHg only (no kPa)
   - Partial Pressures: the balloon (He + H₂) and rigid-tank (gas + Ar, P₁/n₁ = P₂/n₂) problems
   - Ideal Gas Law: solving for T
   - Gas Stoichiometry: volume to volume at STP
   Exit code 1 on any failure. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), BRAND = path.join(ROOT, '..', 'games', 'brand');
const N = +process.argv[2] || 3000;
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const stub = () => { const f = function () { return p }; const p = new Proxy(f, { get(t, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'length') return 0; if (k === Symbol.iterator) return function* () {}; if (k === 'then') return undefined; return p }, set() { return true }, apply() { return p }, construct() { return p }, has() { return true } }); return p };
const D = stub(), store = {};
const ctx = { console: { log() {}, warn() {}, error() {}, info() {} }, Math, Number, String, Object, Array, Set, Map, WeakMap, JSON, Date, RegExp, Symbol, Promise, Error, TypeError, structuredClone, isNaN, isFinite, parseFloat, parseInt, Intl, URLSearchParams, encodeURIComponent, decodeURIComponent,
  document: D, navigator: { userAgent: 'node', maxTouchPoints: 0 }, location: { search: '', hash: '', href: 'file:///x', pathname: '/x' }, history: D,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k] }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  addEventListener() {}, removeEventListener() {}, getComputedStyle: () => D, innerWidth: 375, innerHeight: 812, devicePixelRatio: 1, performance: { now: () => Date.now() },
  CSS: { escape: s => s }, IntersectionObserver: function () { return D }, ResizeObserver: function () { return D }, MutationObserver: function () { return D }, Image: function () { return D }, Audio: function () { return D }, fetch: () => new Promise(() => {}), scrollTo() {}, alert() {}, confirm: () => false };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.parent = ctx; ctx.top = ctx;
vm.createContext(ctx);
for (const f of ['chemparse.v2.js', 'mathfmt.v1.js']) { const p = path.join(BRAND, f); if (!fs.existsSync(p)) { console.log('FAIL  ' + p + ' not found (clone the games repo next to this one)'); process.exit(1); } vm.runInContext(fs.readFileSync(p, 'utf8'), ctx); }
scripts.forEach((s, i) => { try { vm.runInContext(s, ctx, { filename: 'script' + i }) } catch (e) { } });
const run = s => vm.runInContext(s, ctx);

/* independent constants and molar masses (Yellow Sheet values) */
const Rc = 0.08206, K0 = 273.15, MMHG = 760;
const AT = { H: 1.008, He: 4.003, C: 12.01, N: 14.01, O: 16.00, Ne: 20.18, Na: 22.99, Mg: 24.31, Cl: 35.45, Ar: 39.95, K: 39.10, Ca: 40.08, Zn: 65.38, Kr: 83.80, Xe: 131.29, F: 19.00, S: 32.07 };
const mm = f => { let s = 0; for (const [, e, n] of f.matchAll(/([A-Z][a-z]?)(\d*)/g)) { if (!(e in AT)) throw new Error('no mass for ' + e); s += AT[e] * (n ? +n : 1); } return s; };
const txt = h => String(h).replace(/<sub>(\d+)<\/sub>/g, '$1').replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 8320)).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const num = s => +String(s).replace(/,/g, '');

let checks = 0, fails = 0; const seen = new Set();
function ok(c, m) { checks++; if (!c) { fails++; const k = m.slice(0, 60); if (!seen.has(k) && seen.size < 30) { seen.add(k); console.log('FAIL  ' + m.slice(0, 300)); } } }
const near = (a, b, tol = 0.002) => Math.abs(a - b) <= tol * Math.max(Math.abs(b), 1e-9);
function pToAtm(v, u) { return u === 'atm' ? v : u === 'mmHg' ? v / MMHG : NaN; }

run("S.course='3A'");
ok(run('C()') === '3A', 'course did not switch to 3A');

/* ---- Molar Mass & Mystery Gas ---- */
const seenMolar = { stp: 0, non: 0, atm: 0, mmHg: 0, mm: 0, mystery: 0 };
for (let i = 0; i < N; i++) {
  const q = run('genMolar()'), t = txt(q.prompt);
  ok(!/kPa/.test(t), '3A molar-mass prompt uses kPa: ' + t);
  const m = t.match(/An? ([\d.,]+) g sample of a gas occupies ([\d.,]+) L (at STP|at ([\d.,]+) (atm|mmHg) and (-?\d+) °C)/);
  if (!m) { ok(false, 'molar prompt not parsed: ' + t); continue; }
  const g = num(m[1]), V = num(m[2]);
  let n;
  if (m[3] === 'at STP') { seenMolar.stp++; n = V / 22.4; }
  else { seenMolar.non++; seenMolar[m[5]]++; const P = pToAtm(num(m[4]), m[5]), T = +m[6] + K0; n = P * V / (Rc * T);
    ok(q.guide.some(s => /n = PV\/RT/.test(s.ask || '')), 'non-STP 3A molar problem has no n = PV/RT step'); }
  const M = g / n;
  if (q.kind === 'numeric') { seenMolar.mm++; ok(near(q.answer, M), `molar mass ${q.answer} vs ${M} :: ${t}`); }
  else { seenMolar.mystery++;
    const cands = q.options.map(o => o.key); let best = null;
    for (const c of cands) if (!best || Math.abs(mm(c) - M) < Math.abs(mm(best) - M)) best = c;
    ok(q.answer === best, `mystery gas ${q.answer}, closest by own calculation is ${best} (M = ${M.toFixed(2)}) :: ${t}`); }
  const mstep = q.guide.find(s => s.title === 'Molar mass'); ok(mstep && near(mstep.answer, M), 'Molar mass step answer differs');
}
ok(seenMolar.stp > N * 0.3 && seenMolar.non > N * 0.3, '3A molar mass should be about half STP and half not: ' + JSON.stringify(seenMolar));
ok(seenMolar.atm > 0 && seenMolar.mmHg > 0, '3A non-STP molar mass should use both atm and mmHg: ' + JSON.stringify(seenMolar));

/* ---- Partial Pressures: balloon and rigid tank ---- */
const seenD = {};
for (let i = 0; i < N; i++) {
  const q = run('genDalton()'), t = txt(q.prompt); seenD[q.mode] = (seenD[q.mode] || 0) + 1;
  if (q.mode === 'Partial pressure (balloon)') {
    const m = t.match(/contains (\d\.00) mol of He\. Then (\d\.00) mol of H2/); if (!m) { ok(false, 'balloon prompt not parsed: ' + t); continue; }
    const a = +m[1], b = +m[2]; ok(near(q.answer, b / (a + b) * 1.00), `balloon ${q.answer} vs ${b / (a + b)}`);
    ok(/Avogadro/.test(q.hints[0]), '3A balloon hint should use the class wording (Avogadro, match the outside pressure)');
  }
  if (q.mode === 'Adding gas to a rigid tank') {
    const m = t.match(/holds ([\d.,]+) g of ([A-Z][A-Za-z0-9]*) at ([\d.,]+) atm\. Argon gas is added until the pressure reaches ([\d.,]+) atm/); if (!m) { ok(false, 'rigid prompt not parsed: ' + t); continue; }
    const n1 = num(m[1]) / mm(m[2]), n2 = n1 * num(m[4]) / num(m[3]), ans = (n2 - n1) * AT.Ar;
    ok(near(q.answer, ans, 0.004), `rigid tank ${q.answer} vs ${ans} :: ${t}`);
    ok(q.guide.some(s => /P<sub>1<\/sub>\/n<sub>1<\/sub> = P<sub>2<\/sub>\/n<sub>2<\/sub>/.test(s.ask || '')), '3A rigid-tank step should use P1/n1 = P2/n2');
  }
}
ok(seenD['Partial pressure (balloon)'] > 0 && seenD['Adding gas to a rigid tank'] > 0, '3A Dalton set is missing balloon or rigid tank: ' + JSON.stringify(seenD));

/* ---- Ideal gas law: T ---- */
let nT = 0;
for (let i = 0; i < N; i++) {
  const q = run('genIdeal()'); if (q.unit !== 'K') continue; nT++; const t = txt(q.prompt);
  const m = t.match(/At what temperature \(in K\) will ([\d.,]+) (mol|g) of ([A-Z][A-Za-z0-9]*) exert ([\d.,]+) (atm|mmHg) in an? ([\d.,]+) L container/);
  if (!m) { ok(false, 'ideal-T prompt not parsed: ' + t); continue; }
  const n = m[2] === 'mol' ? num(m[1]) : num(m[1]) / mm(m[3]), P = pToAtm(num(m[4]), m[5]), V = num(m[6]), T = P * V / (n * Rc);
  ok(near(q.answer, T, 0.003), `ideal T ${q.answer} vs ${T} :: ${t}`);
}
ok(nT > N * 0.08, '3A Ideal Gas Law never solves for T (' + nT + ')');

/* ---- Gas stoichiometry: volume to volume at STP ---- */
let nV = 0;
for (let i = 0; i < N; i++) {
  const q = run('genStoich()'); if (q.mode !== 'Volume to volume') continue; nV++; const t = txt(q.prompt), eq = txt(q.equationHTML);
  ok(/All gases are at STP\./.test(t), '3A volume-to-volume prompt should say STP: ' + t);
  const m = t.match(/liters of ([A-Z][A-Za-z0-9]*) (?:are needed to react with|form from) ([\d.,]+) L of ([A-Z][A-Za-z0-9]*)/); if (!m) { ok(false, 'vv prompt not parsed: ' + t); continue; }
  const coef = f => { const r = eq.match(new RegExp('(?:^|[ +→] ?)(\\d+ )?' + f + '\\(')); return r && r[1] ? +r[1] : 1; };
  const ans = num(m[2]) * coef(m[1]) / coef(m[3]);
  ok(near(q.answer, ans), `vv ${q.answer} vs ${ans} :: ${eq} :: ${t}`);
}
ok(nV > N * 0.1, '3A Gas Stoichiometry never asks volume to volume (' + nV + ')');

if (fails) { console.log(`${fails} of ${checks} checks failed`); process.exit(1); }
console.log(`OK ${checks} checks on CHEM 3A molar mass (${seenMolar.stp} STP, ${seenMolar.non} non-STP), Dalton balloon/rigid tank, ideal-gas T (${nT}), volume to volume (${nV}): all passed`);
