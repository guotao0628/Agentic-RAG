const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = process.env.TEST_URL || 'http://127.0.0.1:4396/Agentic-RAG/';
const ready = async (p) =>
  p.waitForSelector('astro-island:not([ssr])', { state: 'attached' });
async function go(p, path) {
  await p.goto(root + path, { waitUntil: 'domcontentloaded' });
  await ready(p);
}
async function backup(p, button) {
  const [file] = await Promise.all([
    p.waitForEvent('download'),
    p.locator(button).click(),
  ]);
  return JSON.parse(fs.readFileSync(await file.path(), 'utf8'));
}
async function preview(p, data) {
  await p
    .locator('.importer input')
    .setInputFiles({
      name: 'test.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    });
  await p.waitForSelector('.merge, .importer [role=status]:not(:empty)');
}
async function release(browser) {
  const errors = [];
  const context = async (opts = {}) => {
    const c = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
      ...opts,
    });
    c.setDefaultTimeout(25000);
    c.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
    return c;
  };
  const c = await context(),
    p = await c.newPage();
  await go(p, 'reader/2/');
  await p.evaluate(() => {
    window.saveOriginal = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw Error('quota');
    };
  });
  await p.fill('#note', 'uncommitted');
  await p.click('.reading-bar a');
  await p.waitForSelector('.leave[open]');
  const exported = await backup(p, '.leave button:has-text("导出")');
  assert.equal(exported.notes[2], 'uncommitted');
  await p.click('.leave button[autofocus]');
  assert.equal(await p.inputValue('#note'), 'uncommitted');
  await p.click('.tools a');
  await p.click('.retry-leave');
  assert(await p.isVisible('.leave'));
  await p.evaluate(() => {
    Storage.prototype.setItem = window.saveOriginal;
  });
  await p.click('.retry-leave');
  await p.waitForURL('**/en/reader/2/');
  await ready(p);
  assert.equal(await p.inputValue('#note'), 'uncommitted');
  const z = await c.newPage();
  await go(z, 'reader/2/');
  await p.focus('#note');
  await z.focus('#note');
  await p.fill('#note', 'left');
  await z.fill('#note', 'right');
  await p.click('.conflict .primary');
  await z.waitForSelector('.stale');
  assert.equal(await z.inputValue('#note'), 'right');
  await z.click('.stale .latest');
  assert.equal(await z.inputValue('#note'), await p.inputValue('#note'));
  console.log('Draft guard, retry, and cross-tab merge notification OK');
  const d = await (await context()).newPage();
  await go(d, 'reader/');
  const base = {
    version: 2,
    read: [],
    stars: [],
    watched: [],
    last: 0,
    notes: { 2: 'keep', 3: 'x'.repeat(999999), 4: 'y'.repeat(1000000) },
    variants: { 2: ['keep', ''], 6: ['a'.repeat(500000), 'b'.repeat(500000)] },
  };
  await preview(d, base);
  await d.click('.merge');
  const saved = await backup(d, '.desk button');
  assert.deepEqual(saved.variants[2].sort(), ['', 'keep']);
  assert.equal(saved.notes[3].length, 999999);
  assert.equal(saved.notes[4].length, 1000000);
  await go(d, 'reader/6/');
  assert(await d.locator('.conflict .primary').isDisabled());
  const safe = await backup(d, 'aside .accent');
  assert.equal(safe.variants[6].length, 2);
  const other = await (await context()).newPage();
  await go(other, 'reader/');
  await preview(other, safe);
  await other.click('.merge');
  const roundtrip = await backup(other, '.desk button');
  assert.deepEqual(roundtrip.variants[6].sort(), safe.variants[6].sort());
  assert.deepEqual(roundtrip.variants[2].sort(), ['', 'keep']);
  await preview(other, { ...base, notes: { 6: 'o'.repeat(1000002) } });
  assert((await other.innerText('.importer [role=status]')).includes('100 万'));
  assert.deepEqual(
    (await backup(other, '.desk button')).notes,
    roundtrip.notes,
  );
  const old = await (await context()).newPage();
  await go(old, 'reader/');
  await preview(old, {
    ...base,
    notes: { 6: 'a'.repeat(500000) + '\n\n' + 'b'.repeat(500000) },
    variants: {},
  });
  assert((await old.innerText('.importer')).includes('旧版超长'));
  await old.click('.merge');
  assert.deepEqual(
    (await backup(old, '.desk button')).variants[6].sort(),
    safe.variants[6].sort(),
  );
  console.log('Empty revisions, backup round trip and length boundaries OK');
  await go(p, '');
  await p.keyboard.press('Control+k');
  for (const q of [
    '08.08',
    '第8章第8节',
    'P.130',
    '130',
    '检索增强生成',
    '切分时留下结构',
    'X17',
  ]) {
    await p.fill('.search input', q);
    const item = await p.locator('.results button').first().innerText();
    assert(
      item.includes(
        q === '检索增强生成'
          ? 'RAG'
          : q === 'X17' || q === '切分时留下结构'
            ? q
            : '8.8',
      ),
      q,
    );
  }
  await p.keyboard.press('Enter');
  await p.waitForURL('**/reader/8/#example');
  await ready(p);
  await p.locator('.correction summary').click();
  const mail = decodeURIComponent(
    await p.getAttribute('.correction a[href^=mailto]', 'href'),
  );
  assert(
    mail.includes('第 8 章') && mail.includes('113') && !mail.includes('left'),
  );
  for (const [i, n, next] of [
    [0, 2, 9],
    [1, 8, 9],
    [2, 1, 2],
  ]) {
    const path = 'reader/' + n + '/?track=' + i;
    await go(p, path);
    await p.click('.prose a[href*="labs/"]');
    await ready(p);
    await p.click('#lab' + n + ' .compact a[href*="reader/"]');
    await ready(p);
    assert(
      (await p.getAttribute('.next-stop', 'href')).endsWith(
        '/' + next + '/?track=' + i,
      ),
    );
    await p.locator('.prose a[href*="map/"]').first().click();
    await ready(p);
    assert(await p.isVisible('.text-flow'));
    await p.click('.return-trip a:first-child');
    await ready(p);
    assert(p.url().endsWith(path));
    await p.click('.reading-bar a');
    await ready(p);
    assert((await p.getAttribute('.desk .primary', 'href')).endsWith(path));
  }
  console.log('Search, correction template, all three path round trips OK');
  await go(p, 'labs/');
  assert.equal(await p.locator('.recipe').count(), 5);
  assert.equal(await p.locator('.lab-meta').count(), 19);
  await p.fill('.find', 'FinancialOntology.ttl');
  for (const w of [320, 390, 430]) {
    await p.setViewportSize({ width: w, height: 844 });
    const r = await p.locator('#lab13 .compact a').first().boundingBox();
    assert(r && r.y + r.height <= 844 && r.y > 0);
  }
  const off = await (await context({ javaScriptEnabled: false })).newPage();
  for (const locale of ['', 'en/']) {
    await off.goto(root + locale);
    assert(await off.isVisible('.fallback-index'));
    assert.equal(await off.locator('#static-contents details').count(), 19);
    assert.equal(await off.locator('#static-contents li').count(), 344);
    await off.locator('#static-contents summary').nth(7).click();
    assert(
      (await off.innerText('#static-contents [id="sec-8.8"]')).includes('130'),
    );
    await off.locator('#static-contents details[open] a').click();
    assert(off.url().endsWith('reader/8/'));
  }
  assert.deepEqual(errors, []);
  console.log(
    'Mobile results, offline example index and bilingual no-JS contents OK',
  );
}
(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER || 'msedge',
  });
  try {
    await release(browser);
  } finally {
    await browser.close();
  }
})();
