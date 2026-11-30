// Renders the results slides to 1920×1080 PNGs
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const n of ['slide-results', 'slide-findings']) {
    await p.goto('file://' + path.join(__dirname, 'out', `${n}.html`));
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(__dirname, 'out', `${n}.png`) });
  }
  await b.close();
})();
