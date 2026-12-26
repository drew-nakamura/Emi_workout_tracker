// Emi's mascot: a chibi common myna in a sweatband and sneakers, cheering when happy and napping when not.
// Colours are set here because the drawing is also used for the app icon.
const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`;
const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flower = (x, y, r, c) => `<g fill="${c}" stroke="#c99a3c" stroke-width="2">${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${x + a * r * .62}" cy="${y + b * r * .62}" r="${r * .72}"/>`).join('')}<circle cx="${x}" cy="${y}" r="${r * .26}" fill="#e2b64f"/></g>`;
const star = (x, y, r) => fill(`M${x} ${y - r}Q${x + r * .2} ${y - r * .2} ${x + r} ${y}Q${x + r * .2} ${y + r * .2} ${x} ${y + r}Q${x - r * .2} ${y + r * .2} ${x - r} ${y}Q${x - r * .2} ${y - r * .2} ${x} ${y - r}z`, '#e2b64f');

const HEAD = '#33272b', BROWN = '#8a6049', CREAM = '#f3e2cf', GOLD = '#f7be3b', ROSE = '#d9476f', BLUSH = '#f0839f', EDGE = '#c99a3c';

export function mascot(happy, extra = '') {
  // Body shapes, drawn twice: first slightly fatter in gold as an outline, which Emi asked for, then in colour.
  const wing = happy ? ['M68 146Q42 140 34 112', 'M132 146Q158 140 166 112'] : ['M68 142Q54 154 60 168', 'M132 142Q146 154 140 168'];
  const body = [
    ['fill', 'M120 164L156 182Q142 192 112 180z', HEAD],
    ['line', 'M84 176v12M116 176v12', GOLD, 7],
    ['fill', 'M68 197Q66 185 80 184H94V198H72Q68 198 68 197zM132 197Q134 185 120 184H106V198H128Q132 198 132 197z', ROSE],
    ['line', wing[0], BROWN, 21], ['line', wing[1], BROWN, 21],
    ['fill', oval(100, 150, 39, 34), BROWN],
    ['fill', 'M80 50Q80 24 106 19Q122 17 130 27Q114 27 118 48z', HEAD],
    ['fill', oval(100, 88, 56, 49), HEAD],
  ];
  const paint = ([kind, d, c, w]) => (kind === 'fill' ? fill(d, c) : line(d, c, w));
  const edge = ([kind, d, , w]) => (kind === 'fill' ? `<path d="${d}" fill="${EDGE}" stroke="${EDGE}" stroke-width="7" stroke-linejoin="round"/>` : line(d, EDGE, w + 7));

  const eyes = happy
    ? fill(oval(76, 93, 13, 15) + oval(124, 93, 13, 15), '#1a1417') + fill(oval(80, 87, 5) + oval(128, 87, 5) + oval(72, 100, 2.5) + oval(120, 100, 2.5), '#fff')
    : line('M65 95q11 9 22 0M113 95q11 9 22 0', '#5c3b10', 5);
  const beak = happy ? fill('M89 106Q100 98 111 106Q108 122 100 124Q92 122 89 106z', '#c9601c') + fill('M88 106Q100 95 112 106Q106 112 100 113Q94 112 88 106z', GOLD)
    : fill('M90 106Q100 97 110 106Q105 115 100 116Q95 115 90 106z', GOLD);
  const face = fill(oval(69, 98, 17, 13) + oval(131, 98, 17, 13), GOLD) + eyes + fill(oval(61, 116, 8, 5) + oval(139, 116, 8, 5), BLUSH) + beak
    + line('M50 72Q100 50 150 72', ROSE, 13) + line('M51 72Q100 50 149 72', '#fbd0db', 3) + flower(140, 60, 13, '#f9bccb');
  const wrist = happy ? line('M29 125L46 121M171 125L154 121', ROSE, 8) + fill(oval(35, 109, 5, 6) + oval(165, 109, 5, 6), '#fff')
    : line('M52 158L67 162M148 158L133 162', ROSE, 8);
  const shoes = line('M70 197H93M107 197H130', '#fff', 4) + line('M78 189l6 2M122 189l-6 2', '#fff', 2.5);
  const mood = happy ? star(22, 66, 10) + star(180, 74, 8) + star(36, 44, 5) + star(172, 40, 6) : line('M160 44h13l-13 14h13M180 20h10l-10 11h10', ROSE, 4);
  return `<svg class="buddy" xmlns="http://www.w3.org/2000/svg" viewBox="4 6 192 202" aria-hidden="true"${extra}>
<ellipse cx="100" cy="201" rx="${happy ? 46 : 56}" ry="6" fill="#1f3d2e" opacity=".2"/><g${happy ? ' transform="translate(0 -5)"' : ''}>${body.map(edge).join('')}${body.map(paint).join('')}${fill(oval(100, 156, 24, 24), CREAM)}${face}${wrist}${shoes}</g>${mood}</svg>`;
}
