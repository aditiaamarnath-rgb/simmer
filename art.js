/* simmer — hand-drawn art kit (all original SVG) */
window.Simmer = (() => {
  const K = 'class="k"';
  const INK = '#5b4031';
  const hexToRgb = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const rgbToHex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A.map((v, i) => v + (B[i] - v) * t)); };
  const shade = (c, t = 0.18) => mix(c, INK, t);
  const hl = (x, y, rx, ry, r = 0, o = 0.55) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(${r} ${x} ${y})"/>`;
  const dots = (pts, c, r = 1.4) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');

  /* ---------- primitives ---------- */
  function plate(cx = 60, cy = 82, rx = 50, ry = 18) {
    return `<ellipse cx="${cx}" cy="${cy + 4}" rx="${rx}" ry="${ry}" fill="#e7d8bf" ${K}/>` +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fffaf0" ${K}/>` +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.7}" ry="${ry * 0.62}" fill="none" stroke="#eadcc3" stroke-width="2"/>`;
  }
  function bowl(cx, cy, w, d, outer, inner) {
    return `<ellipse cx="${cx}" cy="${cy + d - 3}" rx="${w * 0.42}" ry="${w * 0.11}" fill="${shade(outer)}" ${K}/>` +
      `<path ${K} fill="${outer}" d="M${cx - w} ${cy} C${cx - w} ${cy + d * 1.25} ${cx + w} ${cy + d * 1.25} ${cx + w} ${cy}Z"/>` +
      `<path d="M${cx - w * 0.78} ${cy + d * 0.3} C${cx - w * 0.62} ${cy + d * 0.66} ${cx - w * 0.34} ${cy + d * 0.8} ${cx - w * 0.12} ${cy + d * 0.86}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>` +
      `<ellipse cx="${cx}" cy="${cy}" rx="${w}" ry="${w * 0.3}" fill="${outer}" ${K}/>` +
      `<ellipse cx="${cx}" cy="${cy + 1}" rx="${w * 0.86}" ry="${w * 0.23}" fill="${inner}" ${K}/>`;
  }
  function leaf(x, y, s = 1, r = 0, c = '#8cbf62') {
    return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path ${K} fill="${c}" d="M-8 0 C-4 -7 6 -7 9 0 C6 6 -4 6 -8 0Z"/><path d="M-6 0 L7 0" stroke="${shade(c, 0.35)}" stroke-width="1.2" fill="none"/></g>`;
  }
  function strawberry(x, y, s = 1, r = 0) {
    return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">` +
      `<path ${K} fill="#e8665a" d="M0 14 C-13 6 -12 -8 0 -7 C12 -8 13 6 0 14Z"/>` +
      `<g fill="#fde9b8"><ellipse cx="-4" cy="0" rx="1" ry="1.5"/><ellipse cx="4" cy="1" rx="1" ry="1.5"/><ellipse cx="0" cy="5" rx="1" ry="1.5"/><ellipse cx="-4" cy="7" rx="1" ry="1.3"/><ellipse cx="4" cy="7" rx="1" ry="1.3"/></g>` +
      hl(-5, -2, 2.6, 1.6, -30) +
      `<path ${K} fill="#8fbf6a" d="M-8 -7 L-2 -9 L0 -14 L2 -9 L8 -7 L2 -5 L0 -3 L-2 -5Z"/></g>`;
  }
  function staticSteam(x, y) {
    return `<g fill="none" stroke="#cdb9a5" stroke-width="2.4" stroke-linecap="round" opacity=".8">` +
      `<path d="M${x - 8} ${y} c-4 -5 4 -9 0 -15"/><path d="M${x + 2} ${y - 2} c-4 -5 4 -9 0 -15"/><path d="M${x + 12} ${y} c-4 -5 4 -9 0 -15"/></g>`;
  }
  function handle(d, w = 8) {
    return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fffaf0" stroke-width="${w}" stroke-linecap="round"/>`;
  }

  /* ---------- dishes (viewBox 0 0 120 120) ---------- */
  const art = {
    /* Sunny Side Diner */
    berries: () => bowl(60, 64, 42, 40, '#a9cfd8', '#f7efe2') +
      strawberry(44, 60, 1, -18) + strawberry(76, 59, 1, 14) + strawberry(60, 53, 1.08, 0) + strawberry(58, 68, 0.9, 6) +
      leaf(88, 66, 0.8, 24, '#9cc27a'),
    eggtoast: () => plate(60, 86, 50, 17) +
      `<path ${K} fill="#dfa062" d="M30 88 L30 50 C30 36 40 32 48 36 C52 28 68 28 72 36 C80 32 90 36 90 50 L90 88 Z"/>` +
      `<path fill="#f7dfa8" d="M35 84 L35 52 C35 42 42 40 49 42 C53 35 67 35 71 42 C78 40 85 42 85 52 L85 84Z"/>` +
      `<path ${K} fill="#fffdf6" d="M42 64 C38 52 52 46 60 50 C70 44 82 54 78 64 C82 74 66 80 58 76 C48 80 40 74 42 64Z"/>` +
      `<circle cx="60" cy="62" r="9" fill="#f6b93b" ${K}/>` + hl(57, 59, 3, 2, -30, 0.7) +
      dots([[48, 70], [70, 72], [52, 56]], '#5b4031', 0.9),
    pancakes: () => plate(60, 90, 52, 16) +
      [0, 1, 2, 3].map(i => { const y = 82 - i * 10; return `<rect x="22" y="${y - 8}" width="76" height="12" rx="6" fill="#dfa062" ${K}/>`; }).join('') +
      `<ellipse cx="60" cy="46" rx="38" ry="8" fill="#f0c27f" ${K}/>` +
      `<path fill="#c9772f" opacity=".9" d="M36 46 C40 40 80 40 84 46 C86 50 81 51 81 56 C81 62 77 62 77 56 C77 52 66 53 60 52 C54 53 47 52 45 54 C45 61 40 61 40 55 C40 51 34 50 36 46Z"/>` +
      `<rect x="52" y="36" width="16" height="10" rx="2" fill="#fbe6a0" ${K} transform="rotate(-6 60 41)"/>` + hl(56, 39, 3, 1.4, -6, 0.8) +
      `<circle cx="28" cy="94" r="4" fill="#4f5b8f" ${K}/><circle cx="92" cy="92" r="4" fill="#4f5b8f" ${K}/><circle cx="86" cy="97" r="3.5" fill="#4f5b8f" ${K}/>`,
    cinnamon: () => plate(60, 84, 50, 18) +
      `<ellipse cx="60" cy="66" rx="32" ry="22" fill="#d9955a" ${K}/>` +
      `<path d="M60 66 C64 62 68 68 63 71 C56 75 50 66 56 60 C63 53 76 61 73 71 C70 81 52 82 46 72 C40 62 48 50 60 48" fill="none" stroke="#9a5a33" stroke-width="2.6" stroke-linecap="round"/>` +
      `<path d="M36 60 C46 66 50 52 58 60 C66 68 70 52 84 62" fill="none" stroke="#fffaf0" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M40 72 C48 76 56 66 64 74 C70 80 76 70 82 72" fill="none" stroke="#fffaf0" stroke-width="3" stroke-linecap="round"/>`,
    coffee: () => `<ellipse cx="58" cy="92" rx="36" ry="9" fill="#fffaf0" ${K}/>` +
      handle('M80 56 C98 54 98 80 80 78', 6) +
      `<rect x="36" y="42" width="44" height="50" rx="11" fill="#e98c7a" ${K}/>` +
      `<path d="M40 50 L40 82" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/>` +
      `<ellipse cx="58" cy="44" rx="22" ry="6" fill="#6b4531" ${K}/>` +
      `<circle cx="51" cy="64" r="2.2" fill="#fff4e4"/><circle cx="65" cy="64" r="2.2" fill="#fff4e4"/>` +
      `<path d="M50 70 C54 76 62 76 66 70" fill="none" stroke="#fff4e4" stroke-width="2.4" stroke-linecap="round"/>` +
      staticSteam(58, 34),

    /* Nonna's Trattoria */
    garlicbread: () => `<rect x="14" y="60" width="92" height="36" rx="10" fill="#c98f5c" ${K}/>` +
      `<path d="M22 72 C40 70 60 74 98 70 M24 86 C50 84 70 88 96 85" fill="none" stroke="#a8713f" stroke-width="1.4"/>` +
      [0, 1, 2].map(i => { const x = 22 + i * 26; return `<path ${K} fill="#e2a866" d="M${x} 90 L${x + 3} 50 C${x + 4} 42 ${x + 21} 42 ${x + 22} 50 L${x + 21} 90Z"/><path fill="#f8e0a0" d="M${x + 4} 86 L${x + 6} 52 C${x + 7} 47 ${x + 18} 47 ${x + 19} 52 L${x + 18} 86Z"/>` + dots([[x + 9, 60], [x + 14, 68], [x + 10, 76], [x + 15, 56]], '#6f9e4c', 1.3); }).join(''),
    tomatosoup: () => bowl(60, 60, 44, 44, '#fffaf0', '#e0573f') +
      `<path d="M42 60 C48 54 66 55 64 61 C62 66 50 64 55 59" fill="none" stroke="#fff4e4" stroke-width="3" stroke-linecap="round"/>` +
      leaf(74, 56, 1.1, -20, '#7fb35a') + leaf(80, 62, 0.8, 30, '#8cbf62') +
      `<rect x="30" y="56" width="7" height="7" rx="1.5" fill="#e8b46c" ${K}/><rect x="86" y="60" width="6" height="6" rx="1.5" fill="#e8b46c" ${K}/>`,
    spaghetti: () => plate(60, 82, 50, 18) +
      `<ellipse cx="60" cy="72" rx="34" ry="15" fill="#f3d58b" ${K}/>` +
      `<g fill="none" stroke="#d9b260" stroke-width="1.8" stroke-linecap="round"><path d="M32 72 C44 62 70 62 86 72"/><path d="M36 78 C50 68 72 70 84 78"/><path d="M38 66 C52 76 70 74 82 66"/><path d="M44 82 C56 74 68 76 76 83"/></g>` +
      `<path ${K} fill="#d9533f" d="M46 64 C44 56 58 52 64 56 C74 54 78 64 70 68 C64 72 50 72 46 64Z"/>` +
      `<circle cx="56" cy="62" r="5" fill="#9a4a32" ${K}/><circle cx="67" cy="61" r="4.5" fill="#9a4a32" ${K}/>` +
      leaf(62, 54, 0.9, -10, '#7fb35a') + dots([[50, 58], [72, 65], [58, 68]], '#fff6dc', 1.4),
    tiramisu: () => plate(60, 86, 48, 16) +
      `<path ${K} fill="#efe0c2" d="M84 52 L96 42 L96 76 L84 86Z"/>` +
      `<rect x="32" y="52" width="52" height="34" fill="#f6ead2"/>` +
      `<rect x="32" y="62" width="52" height="7" fill="#b07a52"/><rect x="32" y="76" width="52" height="6" fill="#b07a52"/>` +
      `<path d="M84 62 L96 52 M84 69 L96 59 M84 76 L96 66" stroke="#b07a52" stroke-width="2"/>` +
      `<rect x="32" y="52" width="52" height="34" fill="none" ${K}/>` +
      `<path ${K} fill="#8a5a3c" d="M32 52 L44 42 L96 42 L84 52Z"/>` +
      dots([[48, 47], [60, 45], [72, 48], [82, 45], [56, 50]], '#6b4531', 1.1) + leaf(70, 40, 0.8, -10, '#7fb35a'),
    espresso: () => `<ellipse cx="60" cy="90" rx="38" ry="9" fill="#fffaf0" ${K}/>` +
      handle('M78 64 C92 62 92 80 76 78', 5) +
      `<path ${K} fill="#fffaf0" d="M40 58 L44 84 C46 90 74 90 76 84 L80 58Z"/>` +
      `<ellipse cx="60" cy="58" rx="20" ry="6" fill="#5b3a26" ${K}/><ellipse cx="60" cy="58" rx="13" ry="3.4" fill="#c48a55"/>` +
      `<rect x="80" y="84" width="22" height="7" rx="3" fill="#e3b46c" ${K} transform="rotate(-8 91 87)"/>` + staticSteam(60, 50),

    /* Hanami Bento */
    edamame: () => bowl(60, 62, 42, 38, '#f3ede0', '#efe6d2') +
      [[44, 58, -20], [62, 54, 10], [76, 61, 30], [52, 66, 5], [70, 68, -12]].map(([x, y, r]) =>
        `<g transform="translate(${x} ${y}) rotate(${r})"><path ${K} fill="#8cc26a" d="M-15 0 C-15 -7 -6 -8 -2 -5 C2 -9 8 -9 10 -5 C14 -8 17 -4 15 2 C11 7 -11 7 -15 0Z"/><ellipse cx="-7" cy="-1" rx="2.6" ry="2" fill="#b4dc94"/><ellipse cx="4" cy="-1" rx="2.6" ry="2" fill="#b4dc94"/></g>`).join('') +
      dots([[40, 64], [58, 60], [74, 54], [66, 72]], '#fff', 1.1),
    miso: () => bowl(60, 60, 40, 42, '#b5463a', '#d9b27c') +
      `<rect x="44" y="56" width="8" height="7" rx="1.5" fill="#fffaf0" ${K}/><rect x="62" y="60" width="8" height="7" rx="1.5" fill="#fffaf0" ${K}/><rect x="70" y="54" width="7" height="6" rx="1.5" fill="#fffaf0" ${K}/>` +
      `<path d="M52 66 C56 62 60 66 58 68" fill="none" stroke="#4f6b3a" stroke-width="3" stroke-linecap="round"/>` +
      [[58, 55], [40, 61], [78, 64], [66, 67]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#c8e3a6" stroke="#6f9e4c" stroke-width="1.4"/>`).join(''),
    ramen: () => `<rect x="76" y="26" width="12" height="26" rx="2" fill="#3f5a3a" ${K} transform="rotate(12 82 39)"/>` +
      bowl(60, 56, 48, 46, '#f5f0e6', '#f0c98a') +
      `<path d="M18 74 C40 82 80 82 102 74" fill="none" stroke="#e8735a" stroke-width="3" opacity=".8"/>` +
      `<g fill="none" stroke="#f8e2a4" stroke-width="2.2" stroke-linecap="round"><path d="M30 58 C38 52 46 62 54 56"/><path d="M60 62 C68 56 74 64 84 58"/></g>` +
      `<ellipse cx="42" cy="54" rx="11" ry="7" fill="#fffdf6" ${K}/><ellipse cx="42" cy="54" rx="5.5" ry="3.6" fill="#f39a3b"/>` +
      `<ellipse cx="62" cy="50" rx="10" ry="6" fill="#e9a088" ${K}/><path d="M56 50 C60 47 66 50 62 52" fill="none" stroke="#c9735e" stroke-width="1.4"/>` +
      `<circle cx="78" cy="56" r="7" fill="#fffaf0" ${K}/><path d="M78 56 C80 53 83 57 79 59 C75 60 74 54 78 52" fill="none" stroke="#e88aa0" stroke-width="1.6"/>` +
      dots([[52, 60], [56, 63], [70, 61], [36, 61]], '#7fb35a', 1.8) +
      `<path d="M14 40 L106 58 M16 46 L106 62" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M14 40 L106 58 M16 46 L106 62" stroke="#d9a56a" stroke-width="2.4" stroke-linecap="round"/>`,
    dango: () => plate(60, 82, 50, 16) +
      `<path d="M24 94 L98 40" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M24 94 L98 40" stroke="#d9a56a" stroke-width="3" stroke-linecap="round"/>` +
      [[46, 78, '#f4b6be'], [61, 67, '#fbf1dc'], [76, 56, '#a9cf8a']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="12" fill="${c}" ${K}/>` + hl(x - 4, y - 5, 3.5, 2, -30, 0.7)).join(''),
    matcha: () => bowl(60, 60, 38, 42, '#d9cbb0', '#8fb85f') +
      `<path d="M44 60 C50 56 70 56 76 61 C70 65 50 65 44 60Z" fill="#b7d68a"/>` +
      dots([[52, 59], [60, 62], [68, 58], [58, 57]], '#d6ebb4', 1.4) +
      `<path d="M30 74 C38 80 46 82 54 82" fill="none" stroke="#c4b393" stroke-width="2" stroke-linecap="round"/>`,

    /* Masala House */
    samosas: () => plate(60, 84, 50, 18) +
      [[46, 70, -10], [72, 68, 12]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path ${K} fill="#dca054" d="M-17 11 L0 -17 L17 11 Q0 15 -17 11Z"/><path d="M-10 4 L0 -12" stroke="#f3cf8a" stroke-width="3" stroke-linecap="round" opacity=".8"/><path d="M-12 12 l2 -3 M-6 13 l2 -3 M0 13.5 l2 -3 M6 13 l2 -3" stroke="#a9692f" stroke-width="1.3"/></g>`).join('') +
      `<ellipse cx="92" cy="88" rx="11" ry="5" fill="#fffaf0" ${K}/><ellipse cx="92" cy="87" rx="7.5" ry="3" fill="#6faa4f"/>` + leaf(30, 86, 0.7, -20, '#7fb35a'),
    dal: () => bowl(60, 60, 42, 42, '#d7d2c8', '#f2b93b') +
      `<path d="M44 60 C52 56 70 56 76 60" fill="none" stroke="#fff3c4" stroke-width="3" stroke-linecap="round" opacity=".9"/>` +
      `<path ${K} fill="#c9472f" d="M56 54 C60 52 68 54 70 57 C66 58 60 57 56 54Z"/>` +
      dots([[46, 62], [50, 58], [66, 63], [72, 60], [60, 64]], '#4a3628', 1.2) + leaf(48, 56, 0.6, 10, '#6f9e4c') + leaf(74, 64, 0.55, -20, '#6f9e4c'),
    butterchicken: () => plate(60, 84, 52, 18) +
      `<path ${K} fill="#ecc787" d="M20 88 C12 72 28 58 46 64 C60 68 60 86 46 92 C36 96 24 94 20 88Z"/>` +
      dots([[30, 74], [42, 70], [36, 84], [48, 80], [26, 82]], '#b9773f', 1.8) +
      `<g transform="translate(14 8)">` + bowl(60, 64, 26, 24, '#d7d2c8', '#e0763a') + `</g>` +
      `<path d="M66 72 C72 68 82 70 80 74" fill="none" stroke="#fff4e4" stroke-width="2.4" stroke-linecap="round"/>` +
      `<circle cx="70" cy="70" r="3" fill="#f2a46a" ${K}/><circle cx="84" cy="73" r="3" fill="#f2a46a" ${K}/>` + leaf(78, 68, 0.5, 15, '#6f9e4c'),
    gulab: () => bowl(60, 60, 40, 40, '#fffaf0', '#e5a54a') +
      [[48, 58], [70, 57], [59, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#8a4a2a" ${K}/>` + hl(x - 3, y - 4, 3, 1.8, -30, 0.6)).join('') +
      `<path d="M52 52 l4 -2 M66 50 l3 2 M60 58 l4 -1" stroke="#8cbf62" stroke-width="2" stroke-linecap="round"/>`,
    chai: () => `<ellipse cx="60" cy="94" rx="30" ry="6" fill="#e7d8bf" opacity=".7"/>` +
      `<path ${K} fill="#f5ead8" d="M42 44 L46 90 C47 93 73 93 74 90 L78 44Z"/>` +
      `<path fill="#d29a64" d="M43.6 56 L46.8 88 C48 90 72 90 73.2 88 L76.4 56Z"/>` +
      `<ellipse cx="60" cy="56" rx="16.4" ry="3.6" fill="#e9c497"/>` +
      `<path d="M50 60 L52 86 M60 60 L60 88 M70 60 L68 86" stroke="#fff" stroke-width="1.6" opacity=".35"/>` +
      `<ellipse cx="60" cy="44" rx="18" ry="4" fill="none" ${K}/>` +
      `<rect x="80" y="82" width="24" height="9" rx="3" fill="#e3b46c" ${K} transform="rotate(-10 92 86)"/>` + staticSteam(60, 36),
  };

  const course = (i, id, name, vessel, raw, done, note, extra = {}) => ({ id, name, course: i, vessel, raw, done, note, art: art[id], ...extra });

  const restaurants = [
    { id: 'diner', name: 'Sunny Side Diner', cuisine: 'brunch & diner classics', awning: '#f2c14e', door: '#e8735a', tint: '#fff1c9',
      dishes: [
        course(0, 'berries', 'Sunny strawberries', 'board', '#f6d2c8', '#e8665a', 'a little something sweet while the agent reads your files.'),
        course(1, 'eggtoast', 'Egg-in-a-hug toast', 'pan', '#dcd6c6', '#fffdf6', 'sunny side up, like your test suite (hopefully).', { pan: 'egg' }),
        course(2, 'pancakes', 'Fluffy pancake stack', 'pan', '#f6e3b4', '#d99a5b', 'stacked high, one commit at a time.', { pan: 'pancake' }),
        course(3, 'cinnamon', 'Cinnamon swirl', 'oven', '#f3dfb8', '#d9955a', 'swirly like a recursive function, but warmer.'),
        course(4, 'coffee', 'Smiley diner coffee', 'kettle', '#c9a684', '#6b4531', 'for the long debugging nights.'),
      ] },
    { id: 'italian', name: "Nonna's Trattoria", cuisine: 'italian comfort food', awning: '#e8735a', door: '#7aa85a', tint: '#fde1d8',
      dishes: [
        course(0, 'garlicbread', 'Garlic bread', 'oven', '#f6e6c0', '#e2a866', "everyone's favorite starter. no notes."),
        course(1, 'tomatosoup', "Nonna's tomato soup", 'pot', '#f2a08a', '#e0573f', 'simmered slowly, stirred with care.'),
        course(2, 'spaghetti', 'Spaghetti pomodoro', 'pot', '#f6e9c4', '#f0cf7a', "tangled? that's just the dependency graph."),
        course(3, 'tiramisu', 'Tiramisu', 'board', '#f6ead2', '#8a5a3c', 'layered, like a good architecture.'),
        course(4, 'espresso', 'Little espresso', 'kettle', '#b98b62', '#5b3a26', 'small, strong, gets things shipped.'),
      ] },
    { id: 'japanese', name: 'Hanami Bento', cuisine: 'japanese home cooking', awning: '#f2a7b5', door: '#b5463a', tint: '#fde4ea',
      dishes: [
        course(0, 'edamame', 'Salted edamame', 'pot', '#c9e3a8', '#7fb85a', 'pop, pop, pop. small wins add up.'),
        course(1, 'miso', 'Miso soup', 'pot', '#efdcb4', '#d9b27c', 'warm and quiet while the build runs.'),
        course(2, 'ramen', 'Shoyu ramen', 'pot', '#f6e3bd', '#e9b56a', 'a big bowl for a big diff.'),
        course(3, 'dango', 'Hanami dango', 'board', '#fbf1dc', '#f4b6be', 'three tiny wins on a stick.'),
        course(4, 'matcha', 'Matcha', 'kettle', '#cfe3a8', '#8fb85f', 'calm, focused, whisked to perfection.'),
      ] },
    { id: 'indian', name: 'Masala House', cuisine: 'indian home cooking', awning: '#e59a3c', door: '#2f7f86', tint: '#fde8cc',
      dishes: [
        course(0, 'samosas', 'Crispy samosas', 'pan', '#f6e2b6', '#dca054', 'crispy outside, clever logic inside.', { pan: 'samosa' }),
        course(1, 'dal', 'Tadka dal', 'pot', '#f8e3a0', '#f2b93b', 'comfort food for a cold stack trace.'),
        course(2, 'butterchicken', 'Butter chicken & naan', 'pot', '#f4b98a', '#e0763a', 'rich, generous, worth every token.'),
        course(3, 'gulab', 'Gulab jamun', 'pan', '#ecd2a6', '#8a4a2a', 'sweet syrup for a passing test.', { pan: 'balls' }),
        course(4, 'chai', 'Cutting chai', 'kettle', '#e9d3b4', '#c98a54', 'cutting chai for cutting a release.'),
      ] },
  ];

  const dishSVG = (d, cls = '') => `<svg class="dish ${cls}" viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#wob)">${d.art()}</g></svg>`;

  function storefront(r) {
    const scallops = [...Array(6)].map((_, i) => { const x = 8 + i * 20.67; return `<path ${K} fill="${i % 2 ? '#fffaf0' : r.awning}" d="M${x} 50 a10.33 10.33 0 0 0 20.67 0Z"/>`; }).join('');
    const stripes = [...Array(6)].map((_, i) => i % 2 ? `<rect x="${8 + i * 20.67}" y="35" width="20.67" height="15" fill="#fffaf0"/>` : '').join('');
    const d = r.dishes[2];
    return `<svg class="store" viewBox="0 0 140 112" aria-hidden="true"><g filter="url(#wob)">` +
      `<ellipse cx="70" cy="104" rx="62" ry="6" fill="#5b4031" opacity=".1"/>` +
      `<rect x="14" y="30" width="112" height="72" rx="4" fill="#fff3df" ${K}/>` +
      `<rect x="10" y="20" width="120" height="12" rx="3" fill="${shade(r.awning, 0.12)}" ${K}/>` +
      `<rect x="8" y="34" width="124" height="16" fill="${r.awning}"/>${stripes}<rect x="8" y="34" width="124" height="16" fill="none" ${K}/>${scallops}` +
      `<rect x="22" y="62" width="48" height="34" rx="4" fill="#d7ebe8" ${K}/>` +
      `<svg x="26" y="58" width="40" height="40" viewBox="0 0 120 120">${d.art()}</svg>` +
      `<path d="M28 68 L36 64 M30 74 L42 66" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>` +
      `<rect x="84" y="58" width="28" height="44" rx="4" fill="${r.door}" ${K}/><rect x="88" y="63" width="20" height="14" rx="2" fill="#d7ebe8" ${K}/><circle cx="106" cy="82" r="2" fill="#f2c14e"/>` +
      `<path ${K} fill="#c98f5c" d="M116 102 L118 90 L128 90 L130 102Z"/><circle cx="123" cy="84" r="7" fill="#8cbf62" ${K}/>` +
      `</g></svg>`;
  }

  /* ---------- cooking stages (viewBox 0 0 320 180) ---------- */
  const flames = (cx, n = 5) => `<g class="flames">${[...Array(n)].map((_, i) => { const x = cx - (n - 1) * 9 + i * 18; return `<g class="flame" style="animation-delay:${(i * 0.13).toFixed(2)}s"><path ${K} fill="#f39a4a" d="M${x} 138 C${x - 8} 130 ${x - 2} 123 ${x} 114 C${x + 2} 123 ${x + 8} 130 ${x} 138Z"/><path fill="#f8d36a" d="M${x} 136 C${x - 4} 131 ${x - 1} 127 ${x} 122 C${x + 1} 127 ${x + 4} 131 ${x} 136Z"/></g>`; }).join('')}</g>`;
  const steam = (cx, y) => `<g class="steam" fill="none" stroke="#cdb9a5" stroke-width="3" stroke-linecap="round">${[-16, 0, 16].map((dx, i) => `<path style="animation-delay:${i * 0.7}s" d="M${cx + dx} ${y} c-6 -8 6 -12 0 -20 c-6 -8 6 -12 0 -20"/>`).join('')}</g>`;
  const counter = `<rect x="-4" y="140" width="328" height="44" fill="#e7c9a0" ${K}/><path d="M0 150 L320 150" stroke="#d4b285" stroke-width="2"/>` +
    `<g stroke="#ecdcc4" stroke-width="1.5">${[40, 80, 120, 160, 200, 240, 280].map(x => `<path d="M${x} 0 L${x} 140"/>`).join('')}${[35, 70, 105].map(y => `<path d="M0 ${y} L320 ${y}"/>`).join('')}</g>` +
    `<g filter="url(#wob)"><path d="M30 18 L30 46" ${K}/><ellipse cx="30" cy="54" rx="7" ry="9" fill="#d9a56a" ${K}/><path d="M290 16 L290 40" ${K}/><path ${K} fill="#fffaf0" d="M290 40 C280 48 282 70 290 72 C298 70 300 48 290 40Z"/><path d="M290 44 L290 70 M285 50 C286 60 287 66 290 70 M295 50 C294 60 293 66 290 70" stroke="#5b4031" stroke-width="1.2" fill="none"/><path d="M14 14 L46 14 M274 12 L306 12" ${K}/></g>`;

  function panContents(d) {
    const f = 'style="fill:var(--dn)"';
    switch (d.pan) {
      case 'egg': return `<path ${K} ${f} d="M132 98 C128 88 146 84 156 88 C170 82 186 92 182 100 C186 108 166 112 156 108 C142 112 128 108 132 98Z"/><circle cx="158" cy="97" r="8" fill="#f6b93b" ${K}/>`;
      case 'samosa': return `<path ${K} ${f} d="M128 104 L144 82 L160 104 Q144 107 128 104Z"/><path ${K} ${f} d="M164 104 L180 82 L196 104 Q180 107 164 104Z"/>`;
      case 'balls': return [[138, 98], [158, 94], [178, 99], [160, 104]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" ${K} ${f}/>`).join('');
      default: return `<ellipse cx="160" cy="99" rx="40" ry="11" ${K} ${f}/>` + [[148, 97], [166, 101], [176, 96], [156, 102]].map(([x, y], i) => `<circle class="bub" style="animation-delay:${i * 0.35}s" cx="${x}" cy="${y}" r="2" fill="none" stroke="#b07a52" stroke-width="1.2"/>`).join('');
    }
  }
  const sparks = `<g class="sparks">${[[118, 88], [204, 86], [128, 80], [196, 92], [160, 78]].map(([x, y], i) => `<circle class="spark" style="animation-delay:${i * 0.18}s" cx="${x}" cy="${y}" r="2" fill="#f8d36a" stroke="#5b4031" stroke-width="1"/>`).join('')}</g>`;

  function stage(d, mode) {
    // mode: 'idle' | 'cook' | 'done'
    const on = mode === 'cook';
    let body = '';
    const v = d ? d.vessel : 'pan';
    if (v === 'pan') {
      body = `<ellipse cx="160" cy="140" rx="66" ry="9" fill="#5d5a62" ${K}/>` + (on ? flames(160) : '') + `<g transform="translate(0 -12)">` +
        `<rect x="218" y="96" width="78" height="11" rx="5.5" fill="#6b5a4e" ${K}/>` +
        `<path ${K} fill="#57535c" d="M84 98 C88 128 232 128 236 98Z"/>` +
        `<ellipse cx="160" cy="98" rx="76" ry="20" fill="#6f6a74" ${K}/><ellipse cx="160" cy="99" rx="66" ry="15" fill="#3f3c44"/>` +
        (d && mode !== 'idle' ? `<g class="${on ? 'sizzle' : ''}">${panContents(d)}</g>` + (on ? sparks : '') : '') +
        (on ? steam(160, 76) : '') + `</g>`;
    } else if (v === 'pot') {
      body = `<ellipse cx="160" cy="140" rx="66" ry="9" fill="#5d5a62" ${K}/>` + (on ? flames(160) : '') + `<g transform="translate(0 -12)">` +
        `<rect x="82" y="72" width="16" height="9" rx="4" fill="#a94e45" ${K}/><rect x="222" y="72" width="16" height="9" rx="4" fill="#a94e45" ${K}/>` +
        `<path ${K} fill="#c8645a" d="M96 66 L96 126 C96 136 224 136 224 126 L224 66Z"/>` +
        `<path d="M106 80 L106 120" stroke="#fff" stroke-width="5" opacity=".35" stroke-linecap="round"/>` +
        `<ellipse cx="160" cy="66" rx="64" ry="13" fill="#b5554c" ${K}/>` +
        (d && mode !== 'idle' ? `<ellipse cx="160" cy="68" rx="57" ry="10" ${K} style="fill:var(--dn)"/>` +
          (on ? [[132, 68], [150, 71], [170, 66], [186, 70], [160, 69]].map(([x, y], i) => `<circle class="bub" style="animation-delay:${i * 0.28}s" cx="${x}" cy="${y}" r="3" fill="#fffaf0" stroke="#5b4031" stroke-width="1"/>`).join('') : '') : '') +
        (on ? steam(160, 50) : '') + `</g>`;
    } else if (v === 'oven') {
      body = `<rect x="86" y="38" width="148" height="104" rx="12" fill="#f1e3c8" ${K}/>` +
        `<rect x="86" y="38" width="148" height="20" rx="10" fill="#e3cfab" ${K}/>` +
        [112, 132, 152].map(x => `<circle cx="${x}" cy="48" r="5" fill="#fffaf0" ${K}/>`).join('') +
        `<rect x="196" y="44" width="28" height="9" rx="3" fill="#3d3238" ${K}/>` + (on ? `<text x="210" y="51.5" text-anchor="middle" font-size="7" fill="#f8d36a" font-family="Courier Prime, monospace">350°</text>` : '') +
        `<rect x="102" y="68" width="116" height="62" rx="8" fill="#3d3238" ${K}/>` +
        (on ? `<rect class="glow" x="106" y="72" width="108" height="54" rx="6" fill="#f39a4a"/>` : '') +
        `<path d="M108 120 L212 120" stroke="#8a7a70" stroke-width="2"/>` +
        (d && mode !== 'idle' ? `<ellipse cx="160" cy="114" rx="26" ry="8" ${K} style="fill:var(--dn);opacity:calc(1 - var(--p) * .9)"/>` +
          `<svg x="125" y="62" width="70" height="70" viewBox="0 0 120 120" style="opacity:var(--p)">${d.art()}</svg>` : '') +
        `<path d="M112 78 L124 72 M112 88 L134 74" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".35"/>` +
        `<rect x="120" y="132" width="80" height="6" rx="3" fill="#c9b08a" ${K}/>` + (on ? steam(160, 34) : '');
    } else if (v === 'kettle') {
      body = `<ellipse cx="112" cy="140" rx="46" ry="8" fill="#5d5a62" ${K}/>` + (on ? flames(112, 3) : '') + `<g transform="translate(0 -10)">` +
        `<path ${K} fill="#9cc6d6" d="M150 92 C162 88 170 80 176 72 L180 76 C174 88 166 100 152 104Z"/>` +
        `<path ${K} fill="#9cc6d6" d="M78 128 C70 100 84 70 112 70 C140 70 154 100 146 128Z"/>` +
        `<path d="M86 116 C82 100 90 84 102 80" fill="none" stroke="#fff" stroke-width="4" opacity=".45" stroke-linecap="round"/>` +
        `<ellipse cx="112" cy="70" rx="18" ry="5" fill="#86b3c4" ${K}/><circle cx="112" cy="62" r="5" fill="#f2c14e" ${K}/>` +
        `<path d="M92 72 C92 48 132 48 132 72" fill="none" stroke="#5b4031" stroke-width="5" stroke-linecap="round"/>` +
        (d && mode !== 'idle' ? (on ? `<path class="pour" d="M180 74 C196 74 214 86 222 104" fill="none" style="stroke:var(--dn)" stroke-width="4" stroke-linecap="round"/>` : '') +
          `<svg x="186" y="50" width="96" height="96" viewBox="0 0 120 120">${d.art().replace(/<g fill="none" stroke="#cdb9a5"[\s\S]*?<\/g>/, '')}</svg>` : '') +
        (on ? steam(178, 60) : '');
      body += `</g>`;
      if (d && mode !== 'idle') body = body.replace(`<svg x="186"`, `<svg style="opacity:calc(.25 + var(--p) * .75)" x="186"`);
    } else { // board
      body = `<rect x="66" y="110" width="188" height="28" rx="12" fill="#d9a56a" ${K}/>` +
        `<rect x="254" y="118" width="26" height="12" rx="6" fill="#d9a56a" ${K}/>` +
        `<path d="M80 122 C120 120 180 124 240 121" stroke="#c48d52" stroke-width="1.6" fill="none"/>` +
        (d && mode !== 'idle' ? [[96, 112], [110, 108], [104, 116], [122, 113], [214, 112], [226, 108]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" ${K} style="fill:var(--dn);opacity:calc(1 - var(--p))"/>`).join('') +
          `<svg x="104" y="34" width="112" height="112" viewBox="0 0 120 120" style="opacity:var(--p)">${d.art()}</svg>` : '') +
        `<g class="${on ? 'chop' : ''}"><path ${K} fill="#e9e6e1" d="M196 104 L246 92 L250 100 C236 108 214 110 196 108Z"/><rect x="248" y="91" width="34" height="10" rx="4" fill="#8a5a3c" ${K} transform="rotate(-12 265 96)"/></g>`;
    }
    return `<svg class="stg" viewBox="0 0 320 180" role="img" aria-label="${d ? 'cooking ' + d.name : 'the kitchen'}">${counter}<g class="wobg" filter="url(#wobA)">${body}</g></svg>`;
  }

  const dial = () => `<svg class="dial" viewBox="0 0 44 44" aria-hidden="true"><g filter="url(#wob)"><circle cx="22" cy="24" r="18" fill="#e8735a" ${K}/><path ${K} fill="#8cbf62" d="M22 6 C18 2 14 4 16 7 C19 6 21 6 22 6Z M22 6 C26 2 30 4 28 7 C25 6 23 6 22 6Z"/><circle cx="22" cy="24" r="12.5" fill="#fffaf0" ${K}/>${[0, 90, 180, 270].map(a => `<path d="M22 13 L22 15.5" stroke="#5b4031" stroke-width="1.6" transform="rotate(${a} 22 24)"/>`).join('')}<path id="needle" d="M22 24 L22 15" stroke="#5b4031" stroke-width="2.4" stroke-linecap="round"/><circle cx="22" cy="24" r="2" fill="#5b4031"/></g></svg>`;

  const logo = () => `<svg class="logo-svg" viewBox="0 0 48 40" aria-hidden="true"><g filter="url(#wob)"><g transform="translate(-36 -38) scale(1)">${bowl(60, 62, 18, 16, '#f2a7b5', '#f2c14e')}</g><path d="M18 18 c-3 -4 3 -6 0 -10 M26 17 c-3 -4 3 -6 0 -10" fill="none" stroke="#cdb9a5" stroke-width="2.2" stroke-linecap="round"/></g></svg>`;

  return { restaurants, dishSVG, storefront, stage, dial, logo, mix };
})();
