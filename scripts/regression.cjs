const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = process.env.TEST_URL || 'http://127.0.0.1:4396/Agentic-RAG/';
const click = (p, s) => p.locator(s).first().click();
const wait = (p) =>
  p.waitForSelector('astro-island:not([ssr])', { state: 'attached' });
async function go(p, path) {
  await p.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await wait(p);
}
async function backup(p) {
  const [file] = await Promise.all([
    p.waitForEvent('download'),
    click(p, '.desk button,aside .accent,.failure button:last-child'),
  ]);
  return JSON.parse(fs.readFileSync(await file.path(), 'utf8'));
}
const importFile = (p, s) =>
  p.locator('input[type=file]').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(s),
  });
async function run(b) {
  const errors = [],
    requests = [];
  const context = async () => {
    const c = await b.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 },
    });
    c.setDefaultTimeout(18000);
    c.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
    c.on('request', (r) => {
      if (/\/cover[-.]/.test(r.url())) requests.push(r.url());
    });
    return c;
  };
  const c = await context(),
    a = await c.newPage(),
    z = await c.newPage();
  await go(a, 'reader/');
  const legacy = { notes: { 4: 'original' }, stars: [4], size: 20, last: 4 };
  await a.evaluate((data) => {
    localStorage.setItem('rag-desk', JSON.stringify(data));
    localStorage.setItem('rag-read', '[4]');
    localStorage.setItem('rag-watch', '["2005.11401"]');
  }, legacy);
  await Promise.all([go(a, 'reader/2/'), go(z, 'reader/18/')]);
  for (const [p, text] of [
    [a, 'chapter two'],
    [z, 'chapter eighteen'],
  ]) {
    await p.fill('#note', text);
    await p.locator('.reading-bar button').nth(0).click();
    await p.locator('.reading-bar button').nth(1).click();
  }
  await Promise.all([go(a, 'reader/2/'), go(z, 'reader/18/')]);
  assert.equal(await a.inputValue('#note'), 'chapter two');
  assert.equal(await z.inputValue('#note'), 'chapter eighteen');
  assert.deepEqual(
    await a.evaluate(() => JSON.parse(localStorage.getItem('rag-desk'))),
    legacy,
  );
  const data = await backup(a);
  assert.deepEqual(data.stars, [2, 4, 18]);
  assert.deepEqual(data.read, [2, 4, 18]);
  assert.equal(data.notes[4], 'original');
  assert.equal(data.watched.length, 1);
  await go(z, 'reader/2/');
  await a.focus('#note');
  await z.focus('#note');
  await a.fill('#note', 'draft A');
  await z.fill('#note', 'draft B');
  await a.waitForSelector('.conflict');
  assert.deepEqual((await backup(a)).variants[2].sort(), [
    'draft A',
    'draft B',
  ]);
  await click(a, '.conflict .primary');
  await a.reload();
  await wait(a);
  assert.equal(await a.locator('.conflict').count(), 0);
  assert.deepEqual((await a.inputValue('#note')).split('\n\n').sort(), [
    'draft A',
    'draft B',
  ]);
  await Promise.all([go(a, 'frontier/'), go(z, 'frontier/')]);
  await a.locator('.papers .row button').nth(1).click();
  await z.locator('.papers .row button').nth(2).click();
  await a.waitForFunction(
    () =>
      document.querySelectorAll('.papers button[aria-pressed=true]').length ===
      3,
  );
  await z.reload();
  await wait(z);
  assert.equal(await z.locator('.papers button[aria-pressed=true]').count(), 3);
  console.log(
    'Migration, concurrent edits, conflict resolution, bookmarks and follows passed',
  );
  const fresh = await context(),
    p = await fresh.newPage();
  await go(p, 'reader/');
  await importFile(p, JSON.stringify(data));
  await p.waitForSelector('.merge');
  assert.equal((await backup(p)).read.length, 0);
  await click(p, '.merge');
  assert.deepEqual(await backup(p), data);
  for (const s of [
    '{',
    JSON.stringify({ ...data, read: [0] }),
    JSON.stringify({ ...data, notes: { 1: 42 } }),
  ]) {
    await importFile(p, s);
    await p.waitForFunction(() =>
      document
        .querySelector('.importer [role=status]')
        .textContent.includes('错误'),
    );
    assert.deepEqual(await backup(p), data);
  }
  await importFile(
    p,
    JSON.stringify({
      version: 1,
      notes: { 2: 'older backup' },
      last: 2,
      stars: [],
      read: [],
    }),
  );
  await click(p, '.merge');
  assert.deepEqual((await backup(p)).variants[2].sort(), [
    'chapter two',
    'older backup',
  ]);
  const blocked = await context();
  await blocked.addInitScript(() => {
    window.storeOriginal = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error('quota');
    };
  });
  const denied = await blocked.newPage();
  await go(denied, 'reader/3/');
  await denied.fill('#note', 'temporary');
  await denied.waitForSelector('.failure');
  assert(!(await denied.innerText('body')).includes('自动保存在'));
  assert.equal((await backup(denied)).notes[3], 'temporary');
  await denied.evaluate(
    () => (Storage.prototype.setItem = window.storeOriginal),
  );
  await click(denied, '.failure button');
  await denied.reload();
  await wait(denied);
  assert.equal(await denied.inputValue('#note'), 'temporary');
  console.log(
    'Backup round trip, corrupt and legacy imports, failed writes and retry passed',
  );
  await go(p, 'labs/#lab13');
  const nums = ['2', '02', '第2章', '第 2 章', 'Chapter 2'];
  for (const q of nums) {
    await p.fill('.find', q);
    assert.equal(await p.locator('.lab:visible').getAttribute('id'), 'lab2');
  }
  await p.fill('.find', 'Jupyter');
  assert.equal(await p.locator('.lab:visible').count(), 16);
  await click(p, '.tools a');
  await wait(p);
  assert(p.url().endsWith('en/labs/#lab13'));
  await go(p, 'map/#5-3');
  for (let i = 0; i < 2; i++) {
    await click(p, '.tools a');
    await wait(p);
    assert.equal(
      await p.getAttribute('.diagram [aria-current=true]', 'href'),
      '#5-3',
    );
  }
  assert.equal(await p.locator('.diagram a').count(), 6);
  assert.equal(await p.locator('.diagram line').count(), 6);
  assert.equal(await p.locator('.cache a').count(), 3);
  for (const link of ['#5-6', '#5-4', '#5-5']) {
    await click(p, '.cache [href="' + link + '"]');
    await p.waitForSelector(
      '.diagram [aria-current=true][href="' + link + '"]',
    );
  }
  assert.deepEqual(requests, []);
  await go(p, '');
  assert(!requests.some((x) => x.endsWith('cover.png')));
  assert(
    (
      await p.locator('.book img').evaluate(async (img) => {
        await img.decode();
        return img.currentSrc;
      })
    ).includes('.webp'),
  );
  await p.keyboard.press('Control+k');
  for (const q of nums) {
    await p.fill('.search input', q);
    assert.equal(await p.locator('.results button').count(), 1);
    assert.match(await p.innerText('.results button'), /^2/);
  }
  for (const q of ['MemDelta', 'FinancialOntology.ttl', '8.8']) {
    await p.fill('.search input', q);
    assert(
      (await p.locator('.results button').first().innerText()).includes(q),
    );
  }
  assert.match(
    await p.locator('.results button').first().innerText(),
    /P\.130/,
  );
  await p.keyboard.press('Enter');
  for (let i = 0; i < 2; i++) {
    await p.waitForFunction(() => {
      const r = document
        .querySelector('li[aria-current=location]')
        ?.getBoundingClientRect();
      return (
        document.activeElement.id === 'sec-8.8' &&
        r &&
        r.top > 60 &&
        r.bottom <= innerHeight
      );
    });
    assert(p.url().endsWith('#sec-8.8'));
    if (!i) {
      await p.reload();
      await wait(p);
    }
  }
  for (const [index, n] of [
    [0, 2],
    [1, 8],
  ]) {
    await go(p, '');
    await p.locator('.routes a').nth(index).click();
    if (n === 8) await click(p, '#ch8 .entry');
    await click(p, '#ch' + n + ' .connections a');
    await wait(p);
    assert(p.url().endsWith('reader/' + n + '/?track=' + index));
    await click(p, '.next-stop');
    await wait(p);
    assert(p.url().endsWith('reader/9/?track=' + index));
    await p.goBack();
    await wait(p);
    assert(p.url().endsWith('reader/' + n + '/?track=' + index));
    await p.reload();
    await wait(p);
    await click(p, '.tools a');
    await wait(p);
    assert(p.url().endsWith('en/reader/' + n + '/?track=' + index));
    await click(p, '.reading-bar a');
    await wait(p);
    assert(
      (await p.getAttribute('.desk .primary', 'href')).endsWith(
        'reader/' + n + '/?track=' + index,
      ),
    );
  }
  console.log(
    'Search, mobile deep links, routes, cache paths, languages and cover requests passed',
  );
  assert.deepEqual(errors, []);
}
(async () => {
  const b = await chromium.launch({ channel: process.env.BROWSER || 'msedge' });
  try {
    await run(b);
  } finally {
    await b.close();
  }
})();
