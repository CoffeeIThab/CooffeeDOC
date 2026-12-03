/* Numeric animations: count up once, never randomly jump or resize the layout. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const site = path.resolve(__dirname, '../..');
const engine = fs.readFileSync(path.join(site, 'source/src/engine.js'), 'utf8');
const css = fs.readFileSync(path.join(site, 'source/src/base.css'), 'utf8');
const between = (text, start, end) => text.slice(text.indexOf(start), text.indexOf(end, text.indexOf(start)));
const counterCode = between(engine, '  var motionQuery =', '  function marquees()');
const sponsorCode = between(engine, '  function sponsorStats()', '  function sponsorProjects()');

function runCounter(attr, target, suffix = '', reduced = false, display = 'inline-block') {
  const pending = [];
  const env = {
    window: { matchMedia: () => ({ matches: reduced }) },
    $$: () => [],
    getComputedStyle: () => ({ display }),
    requestAnimationFrame: cb => pending.push(cb),
  };
  vm.runInNewContext(counterCode + '\nthis.testCounter = counter;', env);
  const attrs = { [attr]: String(target), 'data-suffix': suffix };
  const el = {
    dataset: {}, style: {}, textContent: String(target) + suffix,
    hasAttribute: name => Object.hasOwn(attrs, name),
    getAttribute: name => attrs[name] || null,
    getBoundingClientRect: () => ({ width: 93 }),
  };
  env.testCounter(el);
  const samples = [el.textContent];
  for (let t = 0; pending.length && t <= 1700; t += 100) {
    pending.shift()(t);
    samples.push(el.textContent);
  }
  assert.equal(pending.length, 0, 'counter must stop scheduling frames');
  env.testCounter(el);
  assert.equal(el.textContent, samples.at(-1), 'counter must run only once');
  return { el, samples };
}

for (const [attr, to, suffix, final] of [
  ['data-count', 2400, '', '2 400'],
  ['data-count', 99.98, '%', '99,98%'],
  ['data-live', 34, ' чел.', '34 чел.'],
  ['data-live', 8, ' из 24', '8 из 24'],
]) {
  const { el, samples } = runCounter(attr, to, suffix);
  assert.equal(samples.at(-1).replace(/\u202f/g, '\u00a0'), final);
  const values = samples.map(s => Number(s.replace(/[^\d,]/g, '').replace(',', '.')));
  assert.ok(values.every((n, i) => i === 0 || n >= values[i - 1]), `${attr}: count must never decrease: ${samples}`);
  assert.equal(el.style.minWidth, '93px', 'final width reserved before counting');
  assert.ok(!Object.hasOwn(el.dataset, 'liveRun'), 'no repeating random counter');
}
const still = runCounter('data-live', 34, ' чел.', true);
assert.deepEqual(still.samples, ['34 чел.'], 'reduced motion shows final number immediately');
const block = runCounter('data-count', 2400, '', false, 'block');
assert.equal(block.el.style.minWidth, undefined, 'block counters must not lock their container width on rotation');

const ctx = { CFG: { sponsorship: { stats: [['2 400', 'гостей'], ['8 000', 'подписчиков'], ['46', 'мероприятий']] } } };
vm.runInNewContext(sponsorCode + '\nthis.testStats = sponsorStats;', ctx);
assert.match(ctx.testStats(), /data-count="2400"/);
assert.match(ctx.testStats(), /data-count="8000"/);

for (const skin of ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'live']) {
  const html = fs.readFileSync(path.join(site, `coffeeit-${skin}.html`), 'utf8');
  assert.ok(html.includes(sponsorCode), `${skin}: published sponsor totals are stale`);
  assert.ok(html.includes(between(engine, '  function counter(el)', '  function marquees()')), `${skin}: published counter is stale`);
  assert.ok(html.includes(between(engine, '  var io;', '  if (motionQuery) {')), `${skin}: published observer is stale`);
  assert.ok(html.includes(between(css, '/* Ширина итогового числа', '/* печатная машинка')), `${skin}: counter width styles are stale`);
  assert.ok(!html.includes('ciBump'), `${skin}: old jumping animation remains`);
}
console.log('Counter animation: monotonic, stable width, reduced motion, 8 published variants verified');
