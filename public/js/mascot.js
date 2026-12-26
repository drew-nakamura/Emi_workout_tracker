// Emi's mascots: a chibi black cat and a common myna, lifting when happy and napping when not.
// Colours are set here because the drawing is also used for the app icon.
const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`;
const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flower = (x, y, r, c = '#f29ab3') => `<g fill="${c}" stroke="#c99a3c" stroke-width="2">${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${x + a * r * .62}" cy="${y + b * r * .62}" r="${r * .72}"/>`).join('')}<circle cx="${x}" cy="${y}" r="${r * .26}" fill="#e2b64f"/></g>`;
const dumbbell = (x, y) => line(`M${x - 13} ${y}h26`, '#c99a3c', 6)
  + [-1, 1].map(s => line(`M${x + s * 13} ${y - 8}v16`, '#b8325f', 9) + line(`M${x + s * 20} ${y - 4}v8`, '#d9537f', 6)).join('');

const CAT = '#2d2a35', HEAD = '#2b2226', BROWN = '#7d5641', GOLD = '#f5b82e', PINK = '#f29ab3', PALE = '#fffdf9';

export function mascot(happy, extra = '') {
  // Body shapes, drawn twice: first fat and pale as a sticker edge, then in colour.
  const cat = [
    ['line', 'M66 186C34 196 18 176 30 160', CAT, 11],
    ['line', happy ? 'M66 160Q34 156 27 116' : 'M66 164Q52 176 56 190', CAT, 17],
    ['line', happy ? 'M104 162Q118 170 112 180' : 'M106 164Q118 176 114 190', CAT, 16],
    ['fill', oval(86, 172, 31, 30), CAT],
    ['fill', oval(70, 200, 14, 9) + oval(102, 200, 14, 9), CAT],
    ['fill', 'M45 98L46 52Q47 45 54 50L82 74zM131 98L130 52Q129 45 122 50L94 74z', CAT],
    ['fill', oval(88, 110, 47, 39), CAT],
  ];
  const bird = [
    ['line', 'M180 202v6M196 202v6', GOLD, 6],
    ['fill', 'M206 178L232 200Q222 206 200 196z', HEAD],
    ['line', happy ? 'M208 162Q244 160 252 124' : 'M212 158Q220 172 212 186', BROWN, 18],
    ['line', 'M160 160Q148 172 154 186', BROWN, 16],
    ['fill', oval(187, 170, 31, 32), BROWN],
    ['fill', 'M168 92Q172 76 188 77Q198 76 212 82Q204 86 206 96z', HEAD],
    ['fill', oval(186, 118, 37, 34), HEAD],
  ];
  const paint = ([kind, d, c, w]) => (kind === 'fill' ? fill(d, c) : line(d, c, w));
  const edge = ([kind, d, , w]) => (kind === 'fill' ? `<path d="${d}" fill="${PALE}" stroke="${PALE}" stroke-width="9" stroke-linejoin="round"/>` : line(d, PALE, w + 9));

  const catFace = fill('M52 80L53 61L68 74zM124 80L123 61L108 74z', PINK)
    + (happy
      ? fill(oval(69, 111, 11, 12) + oval(107, 111, 11, 12), '#c6de7c') + fill(oval(70, 112, 6.5, 9) + oval(106, 112, 6.5, 9), '#17151c') + fill(oval(73, 108, 3) + oval(109, 108, 3), '#fff')
      : line('M59 113q10 8 20 0M97 113q10 8 20 0', '#e9dfe8', 4))
    + fill(oval(54, 127, 7, 5) + oval(122, 127, 7, 5), '#c9607f') + fill('M83 123h10l-5 6z', PINK)
    + line(happy ? 'M79 131q4.5 5 9 0q4.5 5 9 0' : 'M84 134q4 3 8 0', '#e9dfe8', 3)
    + fill(oval(86, 176, 17, 18), '#4a4555') + flower(126, 82, 13);
  const birdFace = fill(oval(186, 176, 19, 22), '#e8d3bd') + fill('M158 162q-9 8-7 19q9-3 12-13z', '#fff')
    + fill(oval(167, 117, 12, 9) + oval(207, 117, 12, 9), GOLD)
    + (happy ? fill(oval(170, 113, 7, 8.5) + oval(204, 113, 7, 8.5), '#17151c') + fill(oval(173, 110, 2.8) + oval(207, 110, 2.8), '#fff')
      : line('M163 115q7 6 14 0M197 115q7 6 14 0', '#5c3b10', 4))
    + (happy ? fill('M176 124Q187 116 198 124Q194 140 187 143Q180 140 176 124z', '#d98a16') + fill('M176 124Q187 114 198 124Q192 131 187 132Q182 131 176 124z', GOLD)
      : fill('M177 124Q187 116 197 124L187 136z', GOLD));
  const gear = happy ? dumbbell(27, 106) + dumbbell(253, 108) + fill(oval(27, 113, 9, 7), CAT) + fill(oval(253, 116, 9, 7), BROWN)
    : dumbbell(40, 203) + dumbbell(240, 203) + line('M222 74h12l-12 13h12M242 48h9l-9 10h9', '#b8325f', 4);
  return `<svg class="buddy" xmlns="http://www.w3.org/2000/svg" viewBox="2 38 280 180" aria-hidden="true"${extra}>
<ellipse cx="134" cy="209" rx="112" ry="7" fill="#1f3d2e" opacity=".2"/>${[...cat, ...bird].map(edge).join('')}${cat.map(paint).join('')}${catFace}${bird.map(paint).join('')}${birdFace}${gear}</svg>`;
}
