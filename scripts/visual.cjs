require('fs').mkdirSync('tmp', { recursive: true });
const { chromium } = require('playwright'),
  assert = require('assert/strict');
(async () => {
  const b = await chromium.launch({
    channel: process.env.BROWSER || 'msedge',
    headless: true,
  });
  try {
    let p = await b.newPage({ reducedMotion: 'reduce' }),
      errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    p.setDefaultTimeout(25000);
    for (let lang of ['', 'en/']) {
      await p.goto((process.env.TEST_URL || 'http://127.0.0.1:4387/') + lang, {
        waitUntil: 'networkidle',
      });
      for (const width of [1440, 1024, 768, 390, 320]) {
        await p.setViewportSize({ width, height: width > 700 ? 930 : 844 });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          'overflow ' + width + lang,
        );
        if ([390, 1440].includes(width))
          await p.screenshot({
            path: 'tmp/' + (lang ? 'en' : 'cn') + width + '.png',
          });
      }
      await p.setViewportSize({ width: 1366, height: 900 });
      assert.equal(await p.locator('.entry').count(), 19);
      await p.locator('.book').click();
      await p.keyboard.press('Escape');
      await p.keyboard.press('Control+k');
      await p.locator('input').fill('Neo4j');
      await p.keyboard.press('Enter');
      assert(await p.locator('#ch14 .detail').isVisible());
      if (!lang) await p.locator('.detail button').click();
      assert.equal(await p.locator('progress').getAttribute('value'), '1');
      await p.locator('.routes a').nth(1).click();
      assert.equal(await p.locator('.entry').count(), 5);
      await p.locator('.tools button').nth(1).click();
      await p.setViewportSize({ width: 390, height: 844 });
      await p.locator('.hamb').click();
      await p.locator('nav a').last().click();
      assert.equal(await p.locator('nav').isVisible(), false);
      await p.locator('summary').first().click();
      assert.equal(
        await p.locator('footer .contact a').getAttribute('href'),
        'mailto:guotao3s@163.com',
      );
      await p.locator('footer a[href="#top"]').click();
      await p.waitForFunction(() => window.scrollY === 0);
    }
    assert.deepEqual(errors, []);
    console.log('PASS');
  } finally {
    await b.close();
  }
})();
