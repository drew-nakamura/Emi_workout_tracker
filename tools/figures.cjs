// Draws every exercise picture on one sheet, figures.png (not committed). Usage: npm run figures [-- output.png]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const { FIGURES, problems } = await import('../public/js/figures.js');
  problems.forEach(p => console.log('Check', p));
  const css = fs.readFileSync(path.join(__dirname, '../public/app.css'), 'utf8');
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 900 } });
  await p.setContent(`<style>${css} body{padding:8px;background:var(--tint);display:grid;grid-template-columns:repeat(5,1fr);gap:8px}h3{font-size:14px;margin:0}.fig{height:140px!important;flex:none!important}.pics{display:flex;gap:4px}</style>`
    + Object.entries(FIGURES).map(([n, f]) => `<div><h3>${n}</h3><div class="pics">${f.map(x => `<figure>${x.svg}<figcaption>${x.caption}</figcaption></figure>`).join('')}</div></div>`).join(''));
  await p.screenshot({ path: process.argv[2] || 'figures.png', fullPage: true });
  await b.close();
})();
