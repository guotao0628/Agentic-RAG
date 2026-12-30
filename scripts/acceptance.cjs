const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.TEST_URL || 'http://127.0.0.1:4396/Agentic-RAG/';
const root = process.env.BUILD_DIR || 'dist';
const rows = require('../src/data/toc.json'),
  files = require('../src/data/files.json');
assert.equal(rows.length, 344);
// Independent fingerprint of the checked print TOC, including every page.
const verifyToc = (rows) =>
  assert.equal(
    require('node:crypto')
      .createHash('sha256')
      .update(JSON.stringify(rows))
      .digest('hex'),
    '81a1d9fed2822c3f7b1c5ad7f8df6138c2fce43867646af2e7dc590936ebc860',
    'Print contents changed. Verify against the book before updating the fixture.',
  );
verifyToc(rows);
assert.throws(
  () => verifyToc(rows.map(([k, t, p]) => [k, t, k === '8.8' ? p + 1 : p])),
  /Print contents changed/,
);

assert.equal(files.flat().length, 28);
const nums = new Map();
for (const [k, title, page] of rows) {
  const a = k.split('.'),
    v = Number(a.pop()),
    parent = a.join('.');
  assert.equal(v, (nums.get(parent) || 0) + 1);
  if (a.length > 1) assert(nums.has(a[0]));
  nums.set(parent, v);
  assert(title && page > 0);
}
if (!process.env.LIVE) {
  const xml = fs.readFileSync(root + '/sitemap.xml', 'utf8');
  const links = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(links).size, 48);
  for (const link of links) {
    const path = link.split('/Agentic-RAG/')[1];
    const html = fs.readFileSync(root + '/' + path + 'index.html', 'utf8');
    assert(html.includes('href="' + link + '"'), link);
    assert(html.includes('hreflang="en"') && html.includes('og:image'));
    assert(html.includes('mailto:guotao3s@163.com'));
    assert(
      html.includes(
        path.startsWith('en/') ? 'Maintainer · Guo Tao' : '维护者：郭涛',
      ),
    );
    assert(!/D:\\Workbook|C:\\Users|github_pat_/.test(html));
    for (const [, href] of html.matchAll(
      /(?:href|src)="\/Agentic-RAG\/([^"#?]*)/g,
    )) {
      assert(
        fs.existsSync(
          root + '/' + href + (href.endsWith('/') ? 'index.html' : ''),
        ),
        path + ' -> ' + href,
      );
    }
  }
  console.log('48 routes, 344 sections, 28 resources OK');
}
(async () => {
  const b = await chromium.launch({
    channel: process.env.BROWSER || 'msedge',
    headless: true,
  });
  try {
    const p = await b.newPage({ reducedMotion: 'reduce' }),
      errors = [];
    p.setDefaultTimeout(20000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.url());
    });
    async function go(path) {
      const r = await p.goto(base + path, {
        waitUntil: 'domcontentloaded',
        timeout: 45000,
      });
      assert.equal(r.status(), 200);
      assert.equal(
        await p.locator('footer .contact a').getAttribute('href'),
        'mailto:guotao3s@163.com',
      );
      await p.waitForSelector('astro-island:not([ssr])', { state: 'attached' });
    }
    async function width(w) {
      await p.setViewportSize({ width: w, height: 900 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        p.url() + ' width ' + w,
      );
    }
    fs.mkdirSync('tmp', { recursive: true });
    for (const lang of ['', 'en/']) {
      for (const path of [
        '',
        'map/',
        'labs/',
        'frontier/',
        'reader/',
        'reader/18/',
      ]) {
        await go(lang + path);
        for (const w of [1440, 1024, 900, 768, 390, 320]) await width(w);
        await width(lang ? 390 : 1366);
        await p.screenshot({
          path:
            'tmp/v9-' +
            (lang ? 'en' : 'zh') +
            (path.replaceAll('/', '') || 'home') +
            '.png',
        });
        if (path === '') {
          assert.equal(await p.locator('#buy a').count(), 3);
          await p.locator('#ch2 .entry').click();
          assert.equal(await p.locator('.outline li').count(), 16);
          assert.equal(await p.locator('.outline .sub').count(), 12);
        }
        if (path === 'map/') {
          assert.equal(await p.locator('.flow').count(), 4);
          for (let i = 0; i < 6; i++) {
            await p.locator('.tabs a').nth(i).click();
            for (let j = 0; j < (i === 4 ? 6 : 5); j++) {
              const a = p.locator('.diagram a').nth(j);
              await a.click();
              await p.waitForFunction(
                ([i, j]) =>
                  location.hash === '#' + i + '-' + j &&
                  document
                    .querySelector('.diagram [aria-current=true]')
                    .getAttribute('href') === location.hash,
                [i + 1, j + 1],
              );
            }
          }
        }
        if (path === 'labs/') {
          assert.equal(await p.locator('.lab').count(), 19);
          assert.equal(await p.locator('a[href$=".ipynb"]').count(), 27);
          await p.locator('.find').fill('FinancialOntology.ttl');
          assert.equal(await p.locator('.lab:visible').count(), 1);
          await p.locator('.find').fill('');
          await p.locator('.tabs button').last().click();
          assert(
            (await p.locator('.setup pre').innerText()).includes('source'),
          );
        }
        if (path === 'frontier/') {
          assert.equal(await p.locator('.papers article').count(), 6);
          assert.equal(await p.locator('.literature').count(), 4);
          if (!lang) await p.locator('.papers .row button').first().click();
          await p.locator('.tabs button').last().click();
          assert.equal(await p.locator('.papers article:visible').count(), 1);
          await p.route('https://api.github.com/**', (r) =>
            r.fulfill({
              status: 503,
              headers: { 'Access-Control-Allow-Origin': '*' },
            }),
          );
          await p.locator('.project button').first().click();
          await p.waitForFunction(
            () => document.querySelector('[role=status]').innerText.length > 2,
          );
        }
        if (path === 'reader/18/') {
          if (!lang) {
            await p.locator('#note').fill('local note <sample>');
            await p.locator('.reading-bar button').nth(0).click();
            await p.locator('.reading-bar button').nth(1).click();
          }
          assert.equal(
            await p.locator('#note').inputValue(),
            'local note <sample>',
          );
          if (await p.locator('.reading-more').isVisible())
            await p.locator('.reading-more').click();
          await p.locator('.reading-bar button').last().click();
          assert(!(await p.locator('#note').isVisible()));
          await p.locator('.reading-bar button').last().click();
          await p.locator('.reading-bar a').click();
          await p.waitForSelector('astro-island:not([ssr]) .desk');
          await p.waitForFunction(() =>
            document
              .querySelector('.desk .primary')
              ?.textContent.includes('18'),
          );
          await p.locator('.tabs button').nth(1).click();
          assert.equal(await p.locator('.shelf').count(), 1);
          const [dl] = await Promise.all([
            p.waitForEvent('download'),
            p.locator('.desk button').click(),
          ]);
          const data = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
          assert(
            data.read.includes(18) && data.notes[18] === 'local note <sample>',
          );
        }
      }
      console.log(lang || 'zh', 'interactive tests passed');
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
