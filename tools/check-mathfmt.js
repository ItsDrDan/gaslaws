#!/usr/bin/env node
/* Under Pressure: OpenStax-style equations check (v37).
   Usage: ~/.local/node/bin/node tools/check-mathfmt.js [questionsPerTopic]   (default 150)
   Runs the page's own script in Node (no browser), generates questions in every Learn Trail topic and Practice Quest for
   CHEM 3A and CHEM 1A (Piston Lab included), and puts every student-facing text through the same display helpers the page
   uses (mT for prompts, options, hints and questions; mD for worked steps and explanations). Fails if ddMath.verify() says
   the wording changed, if a centered equation is empty or sits inside a button, if a fraction has an empty part, or if a
   phase label, a unit after a number, a formula letter or a non-variable is set in italic. Needs ../games (the games repo
   clone) next to this repo for games/brand/mathfmt.v1.js and chemparse. Exit code 1 on any failure. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), BRAND = path.join(ROOT, '..', 'games', 'brand');
const N = +process.argv[2] || 150;

/* ---- load the page's inline scripts with a do-nothing DOM ---- */
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (/\(\?<[=!]/.test(html)) { console.log('FAIL index.html has a regex lookbehind: iOS Safari before 16.4 cannot parse it and the whole script fails'); process.exit(1); }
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
scripts.forEach((s, i) => { try { vm.runInContext(s, ctx, { filename: 'script' + i }) } catch (e) { /* page wiring that needs a real DOM */ } });
const R = s => vm.runInContext(s, ctx), dd = ctx.ddMath;

/* ---- the checks ---- */
const VARS = ['P', 'V', 'n', 'T', 'R', 'M', 'm', 'd', 'u', 'χ', 'PV', 'nRT', 'RT', 'PM'];
const COEF = ['R', 'n'];
let checks = 0, fails = 0; const seen = new Set();
function ok(c, m) { checks++; if (!c) { fails++; const k = m.slice(0, 70); if (!seen.has(k) && seen.size < 40) { seen.add(k); console.log('FAIL  ' + m.slice(0, 320)); } } }
function test(before, after, where) {
  if (typeof before !== 'string' || !before) return;
  /* a bare '<' (P<sub>real</sub> < P<sub>ideal</sub>) shows as text; ddMath escapes it, so compare against the escaped source */
  for (const p of dd.verify(before.replace(/<(?![a-zA-Z\/!])/g, '&lt;'), after)) ok(false, `${where}: ${p} :: ${before.slice(0, 140)}`);
  checks++;
  for (const seg of after.split('<span class="dd-eq">').slice(1)) ok(seg.split('</span>')[0] !== '' && seg.replace(/<[^>]+>/g, '').trim().length > 0, `${where}: empty equation :: ${before.slice(0, 140)}`);
  for (const m of after.matchAll(/<i class="dd-v">([^<]*)<\/i>/g)) {
    const pre = after.slice(0, m.index), post = after.slice(m.index + m[0].length, m.index + m[0].length + 12);
    ok(VARS.includes(m[1]), `${where}: italic "${m[1]}" is not a variable :: ${before.slice(0, 160)}`);
    ok(!(/\($/.test(pre) && /^\)/.test(post) && /^(s|l|g|aq)$/.test(m[1])), `${where}: phase label in italic :: ${before.slice(0, 140)}`);
    ok(!/\d[  ]$/.test(pre.replace(/<[^>]*>/g, '')) || COEF.includes(m[1]), `${where}: unit after a number in italic "${m[1]}" :: ${before.slice(0, 160)}`);
    ok(!/<span class="formula">(?:(?!<\/span>)[\s\S])*$/.test(pre) && !/<small>$/.test(pre), `${where}: italic inside a formula or label :: ${before.slice(0, 140)}`);
  }
  for (const m of after.matchAll(/<span class="dd-fr"><span>([\s\S]*?)<\/span><span>([\s\S]*?)<\/span><\/span>/g)) ok(m[1].replace(/<[^>]*>/g, '').trim() && m[2].replace(/<[^>]*>/g, '').trim(), `${where}: empty fraction part :: ${before.slice(0, 140)}`);
  ok(!/<button[^>]*>(?:(?!<\/button>)[\s\S])*dd-eq/.test(after), `${where}: centered equation inside a button`);
}
const T = (x, w) => test(x, R('mT')(x), w), Dp = (x, w) => test(x, R('mD')(x), w);
function walk(q, w) {
  T(q.prompt, w + '.prompt'); T(q.equationHTML, w + '.equation');
  for (const o of q.options || []) T(o.html, w + '.option');
  for (const h of q.hints || []) T(h, w + '.hint');
  for (const s of q.guide || []) { T(s.ask, w + '.ask'); T(s.setup, w + '.setup'); Dp(s.explain, w + '.step'); for (const o of s.options || []) T(o.html, w + '.stepOption'); }
  for (const s of q.solSteps || []) Dp(s.explain, w + '.solStep');
  Dp(q.finalExplain, w + '.finalExplain');
  for (const t of q.traps || []) Dp(t.msg, w + '.trap');
  if (q.eq) { T(R('cardWhy')(q), w + '.cardWhy'); for (const c of R('CARDS')) { T(c.html(), 'card ' + c.k); if (c.k !== q.eq) T(R('cardMiss')(q, c.k), w + '.cardMiss'); } }
  if (q.lab) { const sp = q.lab; T(sp.predict.ask, w + '.lab.ask'); for (const o of sp.predict.options) T(o.html, w + '.lab.option'); T(sp.explain.ask, w + '.lab.explainAsk');
    for (const o of sp.explain.options) T(o.html, w + '.lab.explainOption'); for (const x of Object.values(sp.explain.why || {})) T(x, w + '.lab.why'); Dp(sp.explain.right, w + '.lab.right'); T(sp.apply.prompt, w + '.lab.apply');
    for (const o of sp.apply.options || []) T(o.html, w + '.lab.applyOption'); Dp(sp.apply.explain, w + '.lab.applyExplain'); for (const x of sp.apply.steps || []) Dp(x, w + '.lab.applyStep'); }
}
let made = 0;
for (const course of ['3A', '1A']) {
  R(`S.course='${course}'`);
  for (const l of R('LEVELS')) {
    if (!l.courses.includes(course)) continue;
    T(l.idea, 'idea ' + l.id);
    for (let i = 0; i < N; i++) { R('S.noLab=false'); const q = R('tagEq')(l.gen()); walk(q, `${course} ${l.id}`); made++; }
  }
  for (const qd of R('QUESTS')) { if (qd[0] === 'check') continue; for (let i = 0; i < Math.ceil(N / 3); i++) { let q; try { q = R('tagEq')(qd[5]()); } catch (e) { continue; } walk(q, `${course} quest ${qd[0]}`); made++; } }
}
/* Reference sheet (the page runs mT on each law once) */
for (const m of html.matchAll(/<div class="law[^"]*"><b>[^<]*<\/b><span>([\s\S]*?)<\/span><\/div>(?=<div class="law|\s*<\/div>|\n)/g)) T(m[1], 'Reference');
/* the helpers must leave an already-typeset string alone (the page can run mT on a reused string) */
const once = R('mT')('Solve for P<sub>2</sub>: P<sub>2</sub> = P<sub>1</sub>V<sub>1</sub>/V<sub>2</sub>.');
ok(R('mT')(once) === once, 'mT is not idempotent: ' + once);
ok(/dd-fr/.test(once) && /dd-v/.test(once), 'P₁V₁/V₂ did not become an italic stacked fraction: ' + once);
console.log(`${made} questions (3A + 1A, every topic and quest): ${checks} checks, ${fails} failed`);
process.exit(fails ? 1 : 0);
