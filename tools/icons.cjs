// Redraws the app icons. Needs Playwright (already in Claude's cloud sessions).
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const { mascot } = await import('../public/js/mascot.js');
  const art = mascot(true, ' style="width:88vw;display:block"');
  const b = await chromium.launch(), p = await b.newPage();
  for (const s of [180, 192, 512]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0;height:100vh;background:#f9ccd7;display:grid;place-items:center">${art}`);
    await p.screenshot({ path: path.join(__dirname, `../public/icons/icon-${s}.png`) });
  }
  await b.close();
})();
