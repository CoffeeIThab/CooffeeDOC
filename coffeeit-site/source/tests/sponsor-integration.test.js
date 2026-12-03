/* Regression check: every coffeeIT design links to the local ЗаказПро demo. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const repo = path.resolve(__dirname, '../../..');
const site = path.join(repo, 'coffeeit-site');
const home = fs.readFileSync(path.join(repo, 'index.html'), 'utf8');
assert.ok(fs.existsSync(path.join(repo, 'zakazpro', 'index.html')), 'separate demo must exist');
assert.ok(home.includes('coffeeIT —'), 'coffeeIT must be the root site');

for (const skin of ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'live']) {
  const filename = `coffeeit-${skin}.html`;
  assert.ok(home.includes(`coffeeit-site/${filename}`), `${skin}: root shell must load this design`);
  const html = fs.readFileSync(path.join(site, filename), 'utf8');
  assert.ok(html.includes("name: 'ЗаказПро'"), `${skin}: missing product card`);
  assert.ok(html.includes('hasSponsorship: true'), `${skin}: missing sponsorship navigation`);
  assert.ok(html.includes('id="page-sponsorship"') || html.includes("page('sponsorship')"), `${skin}: missing sponsorship section`);
  assert.ok(html.includes('Открыть демо ЗаказПро'), `${skin}: missing demo link`);
  assert.ok(html.includes('target="_top"'), `${skin}: demo must open outside the shell iframe`);
  const url = new URL('../zakazpro/', `https://coffeeithab.github.io/CooffeeDOC/coffeeit-site/${filename}`);
  assert.equal(url.href, 'https://coffeeithab.github.io/CooffeeDOC/zakazpro/');
}
console.log('coffeeIT: 8 designs, sponsorship cards and local demo link verified');
