// Redraws the app icons. Needs Playwright (already in Claude's cloud sessions).
const { chromium } = require('playwright'), path = require('path');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-25 -10 270 270" style="display:block;width:100vw;height:100vh"><rect x="-25" y="-10" width="270" height="270" fill="#f9ccd7"/><path d="M70 92C48 20 172 20 150 92" fill="none" stroke="#c99a3c" stroke-width="30"/><path d="M70 92C48 20 172 20 150 92" fill="none" stroke="#2f6b4a" stroke-width="22"/><path d="M110 74c50 0 78 32 78 72 0 30-18 58-36 58H68c-18 0-36-28-36-58 0-40 28-72 78-72z" fill="#2f6b4a" stroke="#c99a3c" stroke-width="5"/><circle cx="110" cy="148" r="43" fill="#ffe9ee" stroke="#c99a3c" stroke-width="3"/><circle cx="95" cy="142" r="6" fill="#1f3d2e"/><circle cx="125" cy="142" r="6" fill="#1f3d2e"/><path d="M95 156q15 18 30 0z" fill="#1f3d2e"/><g fill="#f29ab3" stroke="#c99a3c" stroke-width="2"><circle cx="139.3" cy="47.3" r="19.4"/><circle cx="172.7" cy="47.3" r="19.4"/><circle cx="139.3" cy="80.7" r="19.4"/><circle cx="172.7" cy="80.7" r="19.4"/><circle cx="156" cy="64" r="7.0" fill="#e2b64f"/></g><g fill="#fbe0e7" stroke="#c99a3c" stroke-width="2"><circle cx="177.5" cy="87.5" r="12.2"/><circle cx="198.5" cy="87.5" r="12.2"/><circle cx="177.5" cy="108.5" r="12.2"/><circle cx="198.5" cy="108.5" r="12.2"/><circle cx="188" cy="98" r="4.4" fill="#e2b64f"/></g></svg>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const s of [180, 192, 512]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0">${svg}`);
    await p.screenshot({ path: path.join(__dirname, `../public/icons/icon-${s}.png`) });
  }
  await b.close();
})();
