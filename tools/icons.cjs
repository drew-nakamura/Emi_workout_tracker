// Redraws the app icons. Needs Playwright (already in Claude's cloud sessions).
const { chromium } = require('playwright'), path = require('path');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-25 -20 270 270" style="display:block;width:100vw;height:100vh"><rect x="-25" y="-20" width="270" height="270" fill="#ff6b3d"/><path d="M70 92C48 20 172 20 150 92" fill="none" stroke="#2b1230" stroke-width="24"/><path d="M110 74c50 0 78 32 78 72 0 30-18 58-36 58H68c-18 0-36-28-36-58 0-40 28-72 78-72z" fill="#2b1230"/><circle cx="110" cy="148" r="43" fill="#ffd9e2"/><circle cx="95" cy="142" r="6" fill="#2b1230"/><circle cx="125" cy="142" r="6" fill="#2b1230"/><path d="M95 156q15 18 30 0z" fill="#2b1230"/></svg>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const s of [180, 192, 512]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0">${svg}`);
    await p.screenshot({ path: path.join(__dirname, `../public/icons/icon-${s}.png`) });
  }
  await b.close();
})();
