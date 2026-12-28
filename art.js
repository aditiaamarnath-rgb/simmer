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

  const dish = (wall, id, name, note) => ({ id, name, wall, note, art: art[id] });

  // Every prompt gets one of these, dealt at random. Add a dish: draw it in `art`, list it here, give it steps in `RECIPES`.
  const dishes = [
    dish('#fff1c9', 'berries', 'Sunny strawberries', 'a little something sweet while the agent reads your files.'),
    dish('#fff1c9', 'eggtoast', 'Egg-in-a-hug toast', 'sunny side up, like your test suite (hopefully).'),
    dish('#fff1c9', 'pancakes', 'Fluffy pancake stack', 'stacked high, one commit at a time.'),
    dish('#fff1c9', 'cinnamon', 'Cinnamon swirl', 'swirly like a recursive function, but warmer.'),
    dish('#fff1c9', 'coffee', 'Smiley diner coffee', 'for the long debugging nights.'),
    dish('#fde1d8', 'garlicbread', 'Garlic bread', "everyone's favorite. no notes."),
    dish('#fde1d8', 'tomatosoup', "Nonna's tomato soup", 'simmered slowly, stirred with care.'),
    dish('#fde1d8', 'spaghetti', 'Spaghetti pomodoro', "tangled? that's just the dependency graph."),
    dish('#fde1d8', 'tiramisu', 'Tiramisu', 'layered, like a good architecture.'),
    dish('#fde1d8', 'espresso', 'Little espresso', 'small, strong, gets things shipped.'),
    dish('#fde4ea', 'edamame', 'Salted edamame', 'pop, pop, pop. small wins add up.'),
    dish('#fde4ea', 'miso', 'Miso soup', 'warm and quiet while the build runs.'),
    dish('#fde4ea', 'ramen', 'Shoyu ramen', 'a big bowl for a big diff.'),
    dish('#fde4ea', 'dango', 'Hanami dango', 'three tiny wins on a stick.'),
    dish('#fde4ea', 'matcha', 'Matcha', 'calm, focused, whisked to perfection.'),
    dish('#fde8cc', 'samosas', 'Crispy samosas', 'crispy outside, clever logic inside.'),
    dish('#fde8cc', 'dal', 'Tadka dal', 'comfort food for a cold stack trace.'),
    dish('#fde8cc', 'butterchicken', 'Butter chicken & naan', 'rich, generous, worth every token.'),
    dish('#fde8cc', 'gulab', 'Gulab jamun', 'sweet syrup for a passing test.'),
    dish('#fde8cc', 'chai', 'Cutting chai', 'cutting chai for cutting a release.'),
  ];

  const dishSVG = (d, cls = '') => `<svg class="dish ${cls}" viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#wob)">${d.art()}</g></svg>`;

  /* ---------- shared bits ---------- */
  const flames = (cx, n = 5) => `<g class="flames">${[...Array(n)].map((_, i) => { const x = cx - (n - 1) * 9 + i * 18; return `<g class="flame" style="animation-delay:${(i * 0.13).toFixed(2)}s"><path ${K} fill="#f39a4a" d="M${x} 138 C${x - 8} 130 ${x - 2} 123 ${x} 114 C${x + 2} 123 ${x + 8} 130 ${x} 138Z"/><path fill="#f8d36a" d="M${x} 136 C${x - 4} 131 ${x - 1} 127 ${x} 122 C${x + 1} 127 ${x + 4} 131 ${x} 136Z"/></g>`; }).join('')}</g>`;
  const logo = () => `<svg class="logo-svg" viewBox="0 0 48 40" aria-hidden="true"><g filter="url(#wob)"><g transform="translate(-36 -38) scale(1)">${bowl(60, 62, 18, 16, '#f2a7b5', '#f2c14e')}</g><path d="M18 18 c-3 -4 3 -6 0 -10 M26 17 c-3 -4 3 -6 0 -10" fill="none" stroke="#cdb9a5" stroke-width="2.2" stroke-linecap="round"/></g></svg>`;

  /* ---------- cooking: every frame is a pure function of the clock ---------- */
  const ACT = 4200; // ms per cooking step
  const TAU = Math.PI * 2;
  const n1 = v => Math.round(v * 10) / 10;
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const inOut = (k, e = 0.15) => ease(k / e) * ease((1 - k) / e); // 0 -> 1 -> 0 over a step
  const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const at = (x, y, inner, r = 0, s = 1, o = 1) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(r)}) scale(${Math.round(s * 100) / 100})"${o < 1 ? ` opacity="${Math.round(clamp(o) * 100) / 100}"` : ''}>${inner}</g>`;
  const oval = (x, y, rx, ry, fill, more = K) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(Math.max(0, rx))}" ry="${n1(Math.max(0, ry))}" fill="${fill}" ${more}/>`;
  const line = (pts, c, w, o = 1) => `<path d="M${pts.map(p => p.map(n1).join(' ')).join(' L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${Math.round(clamp(o) * 100) / 100}"/>`;
  const stick = (pts, c, w) => line(pts, INK, w + 3.6) + line(pts, c, w);

  function steamAt(x, y, now, amount = 1) {
    return [-22, 0, 22].map((dx, i) => {
      const k = (now / 2300 + i * 0.37) % 1, top = y - k * 34;
      return line([...Array(7)].map((_, j) => [x + dx + Math.sin(j * 1.1 + now / 420 + i) * 4, top - j * 5]), '#cdb9a5', 3.2, Math.sin(k * Math.PI) * 0.8 * amount);
    }).join('');
  }
  function crackle(x, y, w, now, n = 7) {
    return [...Array(n)].map((_, i) => {
      const c = now / 480 + rnd(i), k = c % 1, s = Math.floor(c) * 13 + i, dir = rnd(s) - 0.5;
      return `<circle cx="${n1(x + dir * w * (0.7 + k * 0.6))}" cy="${n1(y - Math.sin(k * Math.PI) * (14 + rnd(s + 5) * 22))}" r="2" fill="#f8d36a" stroke="${INK}" stroke-width=".9" opacity="${k < 0.85 ? 1 : 0}"/>`;
    }).join('');
  }
  function shaker(x, y, k, now, grain, floor) {
    const on = inOut(k), go = k > 0.14 && k < 0.86;
    return (go ? [...Array(16)].map((_, i) => {
      const f = (now / 620 + rnd(i)) % 1;
      return `<circle cx="${n1(x + (rnd(i + 40) - 0.5) * (10 + f * 46))}" cy="${n1(y + 16 + f * f * (floor - y - 16))}" r="1.9" fill="${grain}" stroke="${INK}" stroke-width=".5"/>`;
    }).join('') : '') +
      at(x, y - 60 * (1 - on) + Math.sin(now / 55) * 4 * on, `<rect x="-11" y="-18" width="22" height="25" rx="4" fill="#fffaf0" ${K}/><rect x="-8" y="-11" width="16" height="13" fill="${grain}" opacity=".85"/><path ${K} fill="#c9b08a" d="M-12 7 H12 L9 15 H-9Z"/>`, -14 + Math.sin(now / 80) * 9, 1, on);
  }
  // A tilting jug with a stream that lands at (x, floor)
  function jug(x, y, k, now, liquid, floor, body = '#9cc6d6') {
    const on = inOut(k, 0.18), go = k > 0.2 && k < 0.8;
    return (go ? line([[x, y + 2], [x - 1, (y + floor) / 2], [x + Math.sin(now / 90), floor]], INK, 9) + line([[x, y + 2], [x - 1, (y + floor) / 2], [x + Math.sin(now / 90), floor]], liquid, 5.5) : '') +
      at(x + 26, y - 8 - 50 * (1 - on), `<path d="M18 -12 C34 -12 34 14 16 14" fill="none" stroke="${INK}" stroke-width="5"/><path ${K} fill="${body}" d="M-24 -21 L18 -21 L20 21 L-14 21 L-15 -8Z"/><path d="M-8 -12 V12" stroke="#fff" stroke-width="4" opacity=".5" stroke-linecap="round"/>`, -52 * on, 1, on);
  }

  // The chick stands on a crate; `hand` is where its wing reaches.
  function cookChick(now, hand, look = 1, ask = false) {
    const hop = ask ? -Math.abs(Math.sin(now / 170)) * 10 : Math.sin(now / 320) * 1.2;
    const blink = now % 3100 < 130, x = 62, y = 209 + hop;
    const eye = ex => blink ? `<path d="M${ex - 3} -31 h6" ${K}/>` : `<circle cx="${ex + look * 1.4}" cy="-31" r="2.5" fill="${INK}"/>`;
    const arm = hand ? stick([[x + 15, y - 19], [(x + 15 + hand[0]) / 2 + 2, (y - 19 + hand[1]) / 2 + 6], hand], '#f2c14e', 6.5) : '';
    return at(x, y, chickBody(eye(-6) + eye(8)) + (hand ? '' : `<path ${K} fill="#f2c14e" d="M10 -19 C15 -25 23 -22 22 -16 C19 -11 12 -12 10 -19Z"/>`)) + arm +
      (ask ? at(92, 128 + hop, `<path ${K} fill="#fff" d="M-15 -20 H15 Q20 -20 20 -14 V8 Q20 14 14 14 H-2 L-14 25 L-11 14 Q-20 14 -20 8 V-14 Q-20 -20 -15 -20Z"/><path d="M0 -13 V2" stroke="#e8735a" stroke-width="5" stroke-linecap="round"/><circle cy="9" r="2.8" fill="#e8735a"/>`) : '');
  }

  /* Things that float in a pot: drawn around 0,0 (c = how cooked, 0..1) */
  const BIT = {
    lentil: () => oval(0, 0, 3.6, 2.8, '#f6d264', `stroke="${INK}" stroke-width="1.1"`),
    herb: () => leaf(0, 0, 0.62, 0, '#7fb35a'),
    basil: () => leaf(0, 0, 0.95, 0, '#7fb35a'),
    tomato: c => at(0, 0, `<circle r="9" fill="#e8665a" ${K}/><path d="M-4 -7 L0 -4 L4 -7 L1 -9Z" fill="#7fb35a"/>` + hl(-3, -3, 2.4, 1.6, -30), 0, 1 - c * 0.35),
    noodle: () => `<path d="M-15 0 C-9 -7 -5 6 1 -1 S11 -5 15 2" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/><path d="M-15 0 C-9 -7 -5 6 1 -1 S11 -5 15 2" fill="none" stroke="#f8dc92" stroke-width="3" stroke-linecap="round"/>`,
    pod: () => `<path ${K} fill="#8cc26a" d="M-14 0 C-14 -7 -6 -8 -2 -5 C2 -9 8 -9 10 -5 C14 -8 16 -3 14 2 C10 7 -10 7 -14 0Z"/>`,
    tofu: () => `<path ${K} fill="#fffaf0" d="M-7 -4 L0 -8 L8 -5 L8 3 L1 7 L-7 4Z"/><path d="M-7 -4 L1 -1 L8 -5 M1 -1 V7" stroke="#d9c7a8" stroke-width="1.3" fill="none"/>`,
    scallion: () => `<circle r="4" fill="#c8e3a6" stroke="#6f9e4c" stroke-width="2"/>`,
    egg: () => oval(0, 0, 11, 7.5, '#fffdf6') + oval(0, 0, 5.4, 3.8, '#f39a3b', ''),
    swirl: () => `<circle r="8" fill="#fffaf0" ${K}/><path d="M0 0 C2 -4 6 0 1 3 C-4 4 -5 -3 0 -5" fill="none" stroke="#e88aa0" stroke-width="2"/>`,
    chicken: c => `<path ${K} fill="${mix('#f6cfae', '#d9783f', c)}" d="M-11 1 C-12 -7 -3 -9 3 -7 C11 -7 13 1 8 5 C2 8 -9 8 -11 1Z"/>` + hl(-3, -3, 3, 1.6, -15, 0.4),
    butter: c => at(0, 0, `<rect x="-7" y="-5" width="14" height="10" rx="2" fill="#fbe6a0" ${K}/>`, 0, 1 - c * 0.4),
    samosa: c => `<path ${K} fill="${mix('#f6e2b6', '#d18f42', c)}" d="M-18 9 L0 -15 L18 9 Q0 14 -18 9Z"/><path d="M-10 3 L0 -10" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>`,
    ball: c => `<circle r="11" fill="${mix('#f3dfba', '#8a4a2a', c)}" ${K}/>` + hl(-4, -4, 3.4, 2, -30, 0.55),
    ginger: () => `<path ${K} fill="#e3bd7a" d="M-7 0 C-7 -6 0 -4 2 -6 C7 -7 8 0 4 3 C0 6 -7 5 -7 0Z"/>`,
    tea: () => `<path d="M-3 1 L3 -1" stroke="#4a2e1e" stroke-width="3" stroke-linecap="round"/>`,
    chili: () => `<path ${K} fill="#d1442f" d="M-10 -1 C-4 -6 6 -5 11 2 C4 3 -5 4 -10 -1Z"/><path d="M-10 -1 l-4 -3" stroke="#6f9e4c" stroke-width="2.4" stroke-linecap="round"/>`,
  };

  /* ---------- pots, kadhais, saucepans and the whisking bowl ---------- */
  const POT = { x: 222, y: 152, rx: 82, ry: 25 };
  const potStatic = {
    pot: () => `<rect x="126" y="160" width="20" height="10" rx="5" fill="#a94e45" ${K}/><rect x="298" y="160" width="20" height="10" rx="5" fill="#a94e45" ${K}/><path ${K} fill="#c8645a" d="M138 152 V212 C138 230 306 230 306 212 V152Z"/><path d="M151 178 V208" stroke="#fff" stroke-width="6" opacity=".35" stroke-linecap="round"/>` + oval(222, 152, 84, 27, '#b5554c'),
    kadhai: () => `<path d="M140 158 C116 146 116 176 146 172 M304 158 C328 146 328 176 298 172" fill="none" stroke="${INK}" stroke-width="6"/><path ${K} fill="#5f5b66" d="M138 152 C142 212 180 226 222 226 C264 226 302 212 306 152Z"/><path d="M156 184 C164 202 178 211 192 215" fill="none" stroke="#fff" stroke-width="5" opacity=".25" stroke-linecap="round"/>` + oval(222, 152, 84, 27, '#76717d'),
    saucepan: () => `<rect x="300" y="164" width="56" height="12" rx="6" fill="#6b5a4e" ${K}/><path ${K} fill="#b9c4c9" d="M138 152 V214 C138 228 306 228 306 214 V152Z"/><path d="M152 178 V208" stroke="#fff" stroke-width="7" opacity=".6" stroke-linecap="round"/>` + oval(222, 152, 84, 27, '#d5dde0'),
    bowl: () => oval(222, 240, 40, 8, '#b9aa8e') + `<path ${K} fill="#d9cbb0" d="M138 152 C140 226 178 242 222 242 C266 242 304 226 306 152Z"/><path d="M156 186 C166 210 184 222 200 226" fill="none" stroke="#fff" stroke-width="5" opacity=".45" stroke-linecap="round"/>` + oval(222, 152, 84, 27, '#e7dcc4'),
  };

  function potFrame(r, c, now) {
    const { x, y, rx, ry } = POT, a = r.acts[c.i], k = c.k, act = a.do;
    const p = c.p, deep = r.kind === 'bowl' ? 0.9 : 1;
    let color = mix(r.raw, r.done, p), out = '', over = '', hand = null;
    // Stirring turns everything in the pot, and it keeps the angle it ended on.
    const stirred = r.acts.slice(0, c.i).filter(s => s.do === 'stir').length + c.pass * r.acts.slice(r.loop).filter(s => s.do === 'stir').length;
    const turn = (stirred + (act === 'stir' ? ease(k) : 0)) * TAU * 2.5 + now / 9000;
    const stirring = act === 'stir' ? inOut(k) : 0;
    const rise = act === 'rise' ? inOut(k, 0.35) * 17 : 0;
    const pos = (ang, rad, dy = 0) => [x + Math.cos(ang) * rad * rx * 0.8 * deep, y + 3 - rise + Math.sin(ang) * rad * ry * 0.72 + dy];

    out += oval(x, y + 2 - rise, rx * 0.93, ry * 0.87, color);
    if (rise) out += `<path d="M${x - 76} ${y + 2} V${n1(y + 2 - rise)} H${x + 76} V${y + 2} A76 22 0 0 1 ${x - 76} ${y + 2}" fill="${color}" ${K}/>` + oval(x, y + 2 - rise, rx * 0.93, ry * 0.87, mix(color, '#fffaf0', 0.35));
    // swirl trails
    [[0.82, 0, 1.5], [0.55, 2.2, 1.7], [0.3, 4, 1.9]].forEach(([rad, off, len]) => {
      out += line([...Array(10)].map((_, j) => pos(turn + off - j * len / 9, rad)), mix(color, '#fffaf0', 0.55), 3, 0.35 + stirring * 0.6);
    });
    if (act === 'pour' || act === 'temper') {
      const w = ease((k - 0.25) * 1.6), fade = 1 - ease((k - 0.85) / 0.15), tint = act === 'temper' ? '#d1552a' : a.color;
      out += line([...Array(26)].map((_, j) => pos(j * 0.5 + now / 900, j / 26 * w)), tint, 5, w * fade);
    }
    // bubbles swell, then pop into a ring
    const heat = r.kind === 'bowl' ? 0 : { boil: 1, lid: 1, rise: 1 }[act] || 0.45, count = Math.round(20 * heat);
    for (let i = 0; i < count; i++) {
      const cyc = now / (620 + rnd(i) * 700) + rnd(i + 9), b = cyc % 1, seed = Math.floor(cyc) * 31 + i;
      const [bx, by] = pos(rnd(seed) * TAU, Math.sqrt(rnd(seed + 3)) * 0.98), size = (3 + rnd(seed + 7) * 4.5) * (heat > 0.9 ? 1.25 : 0.9);
      out += b < 0.78 ? oval(bx, by - b * 3, size * ease(b / 0.6), size * 0.85 * ease(b / 0.6), mix(color, '#fffaf0', 0.45), `stroke="${INK}" stroke-width="1.3"`) + (b > 0.35 ? hl(bx - size * 0.3, by - b * 3 - size * 0.3, size * 0.25, size * 0.2, 0, 0.9) : '')
        : oval(bx, by, size * (1 + (b - 0.78) * 4), size * 0.5 * (1 + (b - 0.78) * 4), 'none', `stroke="${mix(color, INK, 0.35)}" stroke-width="1.5" opacity="${n1((1 - b) * 4)}"`);
    }
    // ingredients: fall in during their step, then bob and drift
    const floats = []; let serial = 0;
    r.acts.forEach((s, si) => {
      if (s.do !== 'add') return;
      const adding = !c.pass && si === c.i;
      for (let j = 0; j < s.n; j++) {
        const q = serial++, ang = q * 2.399 + turn * (0.8 + rnd(q) * 0.25), rad = s.n === 1 ? 0.3 : 0.28 + rnd(q + 20) * 0.62;
        if (!c.pass && si > c.i) continue;
        const [fx, fy] = pos(ang, rad), start = 0.08 + 0.55 * j / s.n, f = adding ? (k - start) / 0.17 : 9;
        if (f < 0) continue;
        const art = BIT[s.bit](p), spin = rnd(q) * 360;
        if (f < 1) { over += at(fx, -20 + (fy + 20) * f * f, art, spin + f * 260); continue; }
        const plop = (f - 1) / 0.9;
        if (plop < 1) out += oval(fx, fy, 6 + plop * 18, 3 + plop * 7, 'none', `stroke="#fffaf0" stroke-width="2.4" opacity="${n1(1 - plop)}"`) +
          [-1, 0, 1].map(d => `<circle cx="${n1(fx + d * (6 + plop * 13))}" cy="${n1(fy - Math.sin(plop * Math.PI) * (d ? 13 : 20))}" r="2.6" fill="${color}" stroke="${INK}" stroke-width="1"/>`).join('');
        const flat = s.bit === 'lentil' || s.bit === 'tea' || s.bit === 'scallion' ? 0 : 1;
        floats.push([fy, at(fx, fy - 2 * flat + Math.sin(now / 300 + q) * 1.6 * (0.5 + heat), art, flat ? Math.sin(now / 520 + q * 2) * 9 + (s.bit === 'samosa' ? 0 : (q * 47) % 60 - 30) : spin) + (flat ? oval(fx, fy + 7, 10, 2.6, color, 'opacity=".75"') : '')]);
      }
    });
    out += floats.sort((m, n) => m[0] - n[0]).map(f => f[1]).join('');

    if (act === 'stir') {
      const whisk = r.tool === 'whisk', zig = now / 75;
      const [sx, sy] = whisk ? [x + Math.sin(zig) * 38, y + 6 + Math.sin(zig / 5) * 7] : pos(turn, 0.62), up = 26 * (1 - stirring);
      hand = [104 + (sx - x) * 0.16, 146 + (sy - y) * 0.4 - up * 0.4];
      if (whisk) out += at(sx, sy - up, [-9, -5, 0, 5, 9].map(d => line([[d * 0.4, -22], [d, -8], [d * 0.8, 3]], '#d9b36a', 2.6)).join('') + oval(0, -22, 5, 3, '#e3bd7a')) + stick([hand, [sx, sy - 24 - up]], '#e3bd7a', 6);
      else out += stick([hand, [sx, sy - 4 - up]], '#d9a56a', 5) + oval(sx, sy - 1 - up, 10, 6.5, '#d9a56a') + (up < 5 ? oval(sx + 1, sy + 3, 12, 4.2, color, 'opacity=".85"') : '');
    }
    if (act === 'shake') over += shaker(x, 84, k, now, a.color, y);
    if (act === 'pour') over += jug(x, 88, k, now, a.color, y, a.jug);
    if (act === 'temper') {
      const on = inOut(k, 0.18), go = k > 0.24 && k < 0.8;
      over += at(x + 44, 84 - 50 * (1 - on), `<rect x="26" y="-8" width="74" height="9" rx="4.5" fill="#6b5a4e" ${K}/><path ${K} fill="#57535c" d="M-32 -8 C-30 16 24 16 28 -8Z"/>` + oval(-2, -8, 30, 7, '#d1702a') + dots([[-14, -8], [-4, -10], [8, -7], [16, -9]], '#3f2a1c', 1.8), -34 * on, 1, on);
      if (go) {
        over += line([[x + 17, 99], [x + 10, 122], [x + 8, y]], INK, 9) + line([[x + 17, 99], [x + 10, 122], [x + 8, y]], '#e58a34', 5.5) +
          [0, 1, 2, 3].map(i => { const f = (now / 500 + i / 4) % 1; return `<circle cx="${n1(x + 15 - f * 7)}" cy="${n1(100 + f * 50)}" r="2" fill="#3f2a1c"/>`; }).join('') + crackle(x + 8, y, 120, now, 14);
      }
      if (k > 0.35) [0, 1].forEach(i => { const [cx, cy] = pos(i * 2.6 + now / 2500, 0.55); out += at(cx, cy, BIT.chili(), 20 + i * 70, 1, ease((k - 0.35) * 8)); });
    }
    if (act === 'lift') {
      const up = inOut(k, 0.12) * (46 + Math.sin(now / 330) * 14), tx = x + 6, ty = y - up;
      over += [...Array(8)].map((_, i) => { const dx = (i - 3.5) * 5; const pts = [...Array(8)].map((_, j) => [tx + dx * (1 + j * 0.09) + Math.sin(now / 190 + j * 0.9 + i) * 2.4, ty + (y + 5 - ty) * j / 7]); return line(pts, INK, 5) + line(pts, '#f8dc92', 2.9); }).join('') +
        stick([[tx + 24, ty - 3], [106, 118 + (ty - 100) * 0.2]], '#d9a56a', 3) + stick([[tx + 24, ty + 6], [108, 128 + (ty - 100) * 0.2]], '#d9a56a', 3);
      hand = [108, 124 + (ty - 100) * 0.2];
    }
    if (act === 'lid') {
      const down = inOut(k, 0.18), jig = down > 0.98 ? 1 : 0, ly = y - 90 * (1 - down) - jig * Math.abs(Math.sin(now / 70)) * 4;
      over += (jig ? [-1, 1].map(s => [0, 1, 2].map(i => { const f = (now / 700 + i / 3) % 1; return oval(x + s * (84 + f * 30), y - 6 - f * 20, 4 + f * 9, 4 + f * 7, '#fffaf0', `opacity="${n1(0.9 - f * 0.9)}"`); }).join('')).join('') : '') +
        at(x, ly, `<path ${K} fill="#b5554c" d="M-86 0 C-80 -34 80 -34 86 0 C60 12 -60 12 -86 0Z"/><path d="M-60 -10 C-44 -20 -28 -23 -14 -24" fill="none" stroke="#fff" stroke-width="4" opacity=".4" stroke-linecap="round"/><circle cy="-31" r="7" fill="#f2c14e" ${K}/>`, jig * Math.sin(now / 60) * 1.8, 1, down * 3);
    }
    if (r.oil && act !== 'add') over += crackle(x, y - 4, 130, now, act === 'boil' ? 12 : 5);
    return { svg: out + steamAt(x, y - 24, now, act === 'lid' ? 0 : 1) + over, hand };
  }

  /* ---------- frying pan (the chick holds the handle) ---------- */
  function panFrame(r, c, now) {
    const a = r.acts[c.i], act = a.do, k = c.k, x = 206, sizz = Math.sin(now / 45) * 0.7;
    const toss = act === 'flip' ? Math.sin(clamp((k - 0.25) / 0.5) * Math.PI) : 0;
    const jerk = act === 'flip' ? -14 * Math.sin(clamp((k - 0.12) / 0.2) * Math.PI) : act === 'swirl' ? Math.sin(now / 160) * 5 : 0;
    const y = 204 + jerk, px = x + (act === 'swirl' ? Math.cos(now / 160) * 8 : 0), hand = [103, y - 4];
    let out = `<path d="M${n1(px - 60)} ${n1(y)} L100 ${n1(y - 4)}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M${n1(px - 60)} ${n1(y)} L100 ${n1(y - 4)}" stroke="#6b5a4e" stroke-width="9" stroke-linecap="round"/>` +
      `<path ${K} fill="#57535c" d="M${n1(px - 72)} ${n1(y)} C${n1(px - 66)} ${n1(y + 28)} ${n1(px + 66)} ${n1(y + 28)} ${n1(px + 72)} ${n1(y)}Z"/>` + oval(px, y, 72, 19, '#76717d') + oval(px, y + 1, 63, 14.5, '#3f3c44'), over = '';
    const i = c.i;
    if (r.kind === 'pancake') {
      const batter = '#f8e6b8', brown = '#d9954f', stacked = Math.min(4, c.pass);
      over += oval(318, 243, 34, 7, '#fffaf0') + [...Array(stacked)].map((_, j) => `<rect x="292" y="${231 - j * 9}" width="52" height="10" rx="5" fill="#dfa062" ${K}/>`).join('');
      const cake = (cx, cy, sq, top, w = 47) => oval(cx, cy + 4, w, Math.abs(sq) * 11 + 2, mix(top, INK, 0.2)) + oval(cx, cy, w, Math.abs(sq) * 11 + 1, top);
      if (act === 'batter') {
        out += at(px, y, cake(0, 0, ease((k - 0.2) / 0.5), batter, 47 * ease((k - 0.2) / 0.55)), 0, 1, k > 0.2 ? 1 : 0); over += jug(px, 128, k, now, batter, y, '#cfe3ea');
      } else if (act === 'dots') {
        out += cake(px, y + sizz * 0.4, 1, mix(batter, '#f0cf8c', k));
        for (let j = 0; j < 12; j++) { const b = clamp((k - rnd(j) * 0.7) * 4), g = rnd(j + 5) * TAU, rad = Math.sqrt(rnd(j + 8)); out += oval(px + Math.cos(g) * rad * 38, y + Math.sin(g) * rad * 8, 3 * b, 2 * b, '#e3bd7a', `stroke="#a8713f" stroke-width="1"`); }
      } else if (act === 'flip') {
        const f = clamp((k - 0.25) / 0.5), sq = Math.cos(f * Math.PI * 3);
        const s = cake(px, y - toss * 118, f > 0 && f < 1 ? sq : 1, f < 0.5 ? (sq > 0 ? '#f0cf8c' : brown) : (sq > 0 ? '#f0cf8c' : brown)); if (f >= 1) out += cake(px, y, 1 + 0.25 * Math.sin((k - 0.75) * 40) * (1 - k) * 4, brown); else over += s;
      } else if (act === 'gold') {
        out += cake(px, y + sizz * 0.5, 1, mix(brown, '#c97f3a', k * 0.5)); over += crackle(px, y, 110, now, 6);
        const m = clamp(k * 2); over += at(px, y - 90 + 84 * Math.min(1, m * m), `<rect x="-9" y="-6" width="18" height="10" rx="2" fill="#fbe6a0" ${K}/>`, (1 - m) * 90, 1 - 0.3 * k);
        if (m >= 1) out += oval(px, y, 12 + k * 14, 3 + k * 3, '#fbe6a0', 'opacity=".8"');
      } else {
        const f = ease((k - 0.15) / 0.5), top = 231 - Math.min(3, stacked) * 9; over += cake(px + (318 - px) * f, y + (top + 2 - y) * f - Math.sin(f * Math.PI) * 70, 1 - f * 0.45, brown, 47 - f * 21);
      }
      return { svg: out + (act === 'batter' ? '' : steamAt(px, y - 24, now, 0.8)) + over, hand };
    }
    // egg in a hole
    const melt = act === 'butter' ? k : 1, bread = i >= 1 || c.pass, eggIn = i > 2 || c.pass, set = c.pass ? 1 : clamp((i - 3 + k) / 2);
    if (act === 'butter') { const f = clamp(k * 4); out += oval(px, y + 1, 46 * ease((k - 0.25) * 1.5), 10 * ease((k - 0.25) * 1.5), '#f7dc85', 'opacity=".85"') + at(px + Math.sin(now / 200) * 8, y - 3 - 120 * (1 - f * f), `<rect x="-9" y="-8" width="18" height="13" rx="3" fill="#fbe6a0" ${K}/>`, 0, 1 - k * 0.75); }
    else out += oval(px, y + 1, 56, 12, '#f7dc85', 'opacity=".6"');
    if (bread) {
      const f = act === 'toast' ? clamp((k - 0.1) * 3.4) : 1, by = y - 5 - 130 * (1 - f * f) + (f === 1 ? sizz * 0.6 : 0), crust = mix('#ecc58a', '#c98645', c.p);
      const slab = (dy, fill) => `<path ${K} fill="${fill}" transform="translate(${n1(px)} ${n1(by + dy)})" d="M-38 9 L-30 -10 C-26 -15 -14 -14 0 -14 C14 -14 26 -15 30 -10 L38 9 C24 13 -24 13 -38 9Z"/>`;
      const b = slab(5, mix(crust, INK, 0.15)) + slab(0, mix('#fbe7bd', '#eec27c', c.p)) + oval(px, by - 1, 19, 7.5, eggIn ? '#fffdf6' : '#3f3c44'); f < 1 ? over += b : out += b;
      if (eggIn) out += `<g transform="translate(${n1(px)} ${n1(by - 1)})"><path ${K} fill="${mix('#f4efe0', '#fffdf6', set)}" d="M-21 0 C-24 -7 -10 -9 -3 -8 C8 -11 24 -7 21 1 C24 8 8 9 1 8 C-9 11 -22 8 -21 0Z"/></g>` + oval(px + sizz, by - 4, 9, 6.5 + Math.sin(now / 110) * 0.6, '#f6b93b') + hl(px - 3, by - 7, 3, 1.5, -20, 0.8);
      if (act === 'crack') {
        const open = ease((k - 0.35) / 0.15), tap = k < 0.35 ? Math.abs(Math.sin(k * 27)) * 8 : 0, fall = clamp((k - 0.45) / 0.2), sy = 122 + tap;
        const half = s => at(px + s * open * 20, sy, `<path ${K} fill="#f3dcc0" d="M${s * -1} 15 L${s * 3} 8 L${s * -2} 2 L${s * 3} -4 L0 -17 C${s * 18} -15 ${s * 18} 13 ${s * -1} 15Z"/>`, s * open * 38, 1, (1 - k) * 8);
        over += half(-1) + half(1);
        if (k > 0.45) { const ey = sy + (by - 4 - sy) * fall * fall; const e = oval(px, ey + 2, 9 + ease((k - 0.62) * 6) * 12, fall < 1 ? 13 : 8, '#f8f4e8') + oval(px, ey, 8.5, 7.5, '#f6b93b'); fall < 1 ? over += e : out += e; }
      }
    }
    if (act === 'shake') over += shaker(px, 104, k, now, a.color, y - 6);
    if (act !== 'crack' && melt > 0.3) over += crackle(px, y, 130, now, act === 'sizzle' ? 11 : 5);
    return { svg: out + steamAt(px, y - 26, now, act === 'crack' || act === 'shake' ? 0 : 0.8) + over, hand };
  }

  /* ---------- chopping board ---------- */
  function boardFrame(r, c, now) {
    const a = r.acts[c.i], act = a.do, k = c.k, i = c.i; let out = '', hand = null;
    if (r.kind === 'berries') {
      const xs = [152, 192, 232], sweep = act === 'chop' ? k * 1.08 : 1, kx = 134 + sweep * 116, hit = Math.abs(Math.sin(now / 105));
      const slice = (sx, sy, rot = 0) => at(sx, sy, `<path ${K} fill="#ee7a6c" d="M0 13 C-9 6 -9 -8 0 -8 C9 -8 9 6 0 13Z"/><path d="M0 8 C-4 3 -4 -4 0 -4 C4 -4 4 3 0 8Z" fill="#fbd3c4"/>`, rot);
      const bowlAt = bowl(312, 206, 34, 34, '#a9cfd8', '#f7efe2'); let hop = '', kept = '';
      xs.forEach((bx, b) => {
        if (act === 'roll') { const f = clamp((k - b * 0.18) / 0.5), e = 1 - (1 - f) * (1 - f); out += at(330 + (bx - 330) * e, 208 - Math.abs(Math.sin(f * 9)) * 26 * (1 - f), strawberry(0, 0, 1.25), (1 - e) * 400, 1, f * 8); return; }
        [-1, 0, 1].forEach(s => {
          const cut = act !== 'chop' || kx > bx + s * 9 + 4, sx = bx + s * 12, sy = 210;
          if (act === 'chop') { if (cut) out += slice(sx, sy, s * 14); return; }
          const f = act === 'toss' ? clamp((k - (b * 3 + s + 1) * 0.07) / 0.28) : 1, tx = 312 + (b - 1) * 15 + s * 4, ty = 203 + s * 2;
          const g = slice(sx + (tx - sx) * f, sy + (ty - sy) * f - Math.sin(f * Math.PI) * 78, s * 14 + f * 360); f >= 1 ? kept += g : f > 0 ? hop += g : out += g;
        });
        if (act === 'chop' && kx <= bx + 14) out += `<svg x="${n1(Math.max(kx, bx - 20))}" y="180" width="60" height="50" viewBox="${n1(Math.max(kx, bx - 20))} 180 60 50">${strawberry(bx, 208, 1.25)}</svg>`;
      });
      out += bowlAt + kept + hop;
      if (act === 'chop') { const ky = 212 - hit * 24 * inOut(k, 0.1); out += at(kx, ky, `<path ${K} fill="#eceae6" d="M-2 -34 L16 -30 C17 -14 12 2 2 8 L-2 8Z"/><path d="M2 -28 V2" stroke="#fff" stroke-width="3"/><rect x="-4" y="-62" width="12" height="30" rx="5" fill="#8a5a3c" ${K}/>`, 4); }
      if (act === 'shake') out += shaker(310, 128, k, now, a.color, 202);
      if (act === 'mint') { const f = clamp(k * 2.5); out += at(312 + Math.sin(f * 9) * 14 * (1 - f), 80 + 116 * f, leaf(-6, 0, 1.1, -25) + leaf(7, -1, 1, 25), (1 - f) * 90); }
    } else if (r.kind === 'tiramisu') {
      const full = c.pass ? 5 : 0, done = j => i > j, L = 150, W = 146, H = 16, base = 228;
      const layer = (j, type, f) => { const ly = base - (j + 1) * H;
        if (type === 'cream') return f ? `<path fill="#fbf0d8" d="M${L} ${ly + H} V${ly} q9 -4 18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 L${L + W} ${ly + H}Z" style="clip-path:inset(-6px ${n1((1 - f) * 100)}% 0 0)"/>` : '';
        return [0, 1, 2, 3].map(q => { const g = clamp((f - q * 0.18) / 0.4); return g > 0 ? at(L + 19 + q * 36, ly + 8 - 150 * (1 - g * g), `<rect x="-17" y="-7" width="34" height="14" rx="7" fill="#b07a52" ${K}/><path d="M-9 -2 h5 M3 -2 h6" stroke="#8a5a3c" stroke-width="2" stroke-linecap="round"/>`, (1 - g) * 50) : ''; }).join(''); };
      ['fingers', 'cream', 'fingers', 'cream'].forEach((ty, j) => { const f = done(j) ? 1 : i === j ? k : 0; out += layer(j, ty, f);
        if (i === j && ty === 'cream') { const sx = L + W * f; hand = [122, 158]; out += at(sx, base - (j + 1) * H, `<path ${K} fill="#dfe3e4" d="M-26 -4 L4 -6 L6 1 L-24 3Z"/>`, -12 + Math.sin(now / 130) * 7) + stick([[sx - 22, base - (j + 1) * H], hand], '#8a5a3c', 5); } });
      const dust = act === 'cocoa' ? k : i > 4 ? 1 : 0;
      for (let q = 0; q < 70 * dust; q++) out += `<circle cx="${n1(L + 3 + rnd(q) * (W - 6))}" cy="${n1(base - 4 * H - 3 + rnd(q + 90) * 5)}" r="1.9" fill="#6b4531"/>`;
      if (act === 'cocoa') { const sx = 222 + Math.sin(now / 260) * 44; out += [...Array(20)].map((_, q) => { const f = (now / 700 + rnd(q)) % 1; return `<circle cx="${n1(sx + (rnd(q + 7) - 0.5) * 44)}" cy="${n1(112 + f * 48)}" r="1.7" fill="#6b4531"/>`; }).join('') + at(sx, 104, `<path ${K} fill="#dfe3e4" d="M-26 -8 C-24 12 24 12 26 -8Z"/><path d="M-26 -8 H26" ${K}/><path d="M-18 -4 L-8 6 M-6 -5 L4 8 M8 -5 L15 3" stroke="#9a9690" stroke-width="1.5"/><rect x="26" y="-13" width="34" height="8" rx="4" fill="#8a5a3c" ${K}/>`, Math.sin(now / 60) * 4); }
      if (act === 'chill') out += [...Array(9)].map((_, q) => { const f = (now / 2600 + rnd(q)) % 1; return at(146 + rnd(q + 4) * 156, 80 + f * 90, `<path d="M-5 0 H5 M0 -5 V5 M-3.5 -3.5 L3.5 3.5 M3.5 -3.5 L-3.5 3.5" stroke="#8fb9c9" stroke-width="1.8" stroke-linecap="round"/>`, f * 180, 1, Math.sin(f * Math.PI)); }).join('');
      out += `<path d="M144 144 V226 Q144 234 152 234 H294 Q302 234 302 226 V144" fill="#cfe6ec" fill-opacity=".1" ${K}/><path d="M153 160 V206" stroke="#fff" stroke-width="5" opacity=".6" stroke-linecap="round"/>`;
    } else { // dango
      const cols = ['#f4b6be', '#fbf1dc', '#a9cf8a'], xs = [182, 218, 254], fire = act === 'toast' || act === 'glaze', y0 = fire ? 180 : 208;
      const threaded = act === 'skewer' ? ease((k - 0.1) / 0.75) : act === 'roll' ? 0 : 1, turnY = fire ? Math.sin(now / 420) : 0;
      if (fire) out += `<path ${K} fill="#57535c" d="M144 218 H292 L282 244 H154Z"/><path d="M160 228 H276" stroke="#e8735a" stroke-width="4" stroke-linecap="round" stroke-dasharray="10 9"/><g transform="translate(58 82)">${flames(160, 5)}</g>` + steamAt(218, 156, now, 0.8);
      const tip = 120 + threaded * 178;
      if (threaded) { hand = [106, y0 - 4]; out += stick([[104, y0], [tip, y0]], '#d9a56a', 4); }
      xs.forEach((bx, b) => { const shove = act === 'skewer' && Math.abs(tip - bx + 14) < 16 ? Math.sin(now / 40) * 2 : 0, rx = act === 'roll' ? Math.sin(now / 380 + b * 0.5) * 17 : shove, f = act === 'roll' ? clamp((k - b * 0.12) * 5) : 1;
        out += at(bx + rx, y0 - 130 * (1 - f * f), `<circle r="17" fill="${mix(cols[b], '#c98645', fire ? (act === 'toast' ? k * 0.35 : 0.35) : 0)}" ${K}/>` + (fire ? `<path d="M-9 ${n1(turnY * 9)} q9 5 18 0" fill="none" stroke="#a8713f" stroke-width="3" stroke-linecap="round" opacity="${act === 'toast' ? n1(k) : 1}"/>` : '') + (act === 'glaze' && k > 0.2 + b * 0.2 ? `<path d="M-15 -5 C-12 -20 12 -20 15 -5 C11 2 8 -4 4 3 C0 8 -3 -3 -7 2 C-10 5 -13 0 -15 -5Z" fill="#b5652a" opacity=".85"/>` : '') + hl(-6, -8, 4.5, 2.6, -30, 0.75), rx * 3.4); });
      if (act === 'roll') { const px = 218 + Math.sin(now / 380) * 17; out += stick([[110, 184], [px - 40, 184]], '#c98f5c', 6) + at(px, 186, `<path ${K} fill="#d9a56a" d="M-62 -6 C-40 -14 40 -14 62 -6 C66 2 54 5 40 4 H-44 C-60 5 -66 0 -62 -6Z"/>`, 0, 0.9); hand = [110, 184]; }
      if (act === 'glaze') { const bx = 176 + k * 86; out += at(bx, 158 + Math.sin(now / 110) * 5, `<path ${K} fill="#e8c48a" d="M-7 -6 H7 L5 12 Q0 16 -5 12Z"/><path fill="#b5652a" d="M-6 5 H6 L5 12 Q0 16 -5 12Z"/><rect x="-5" y="-42" width="10" height="36" rx="5" fill="#d9a56a" ${K}/>`, 12); }
    }
    return { svg: out, hand };
  }

  /* ---------- oven ---------- */
  function ovenFrame(r, c, now) {
    const a = r.acts[c.i], act = a.do, k = c.k, p = c.p, open = act === 'brush' ? inOut(k, 0.18) : act === 'in' ? 1 - ease((k - 0.75) / 0.2) : 0;
    const glow = 0.32 + Math.sin(now / 420) * 0.14 + Math.sin(now / 130) * 0.04, slide = act === 'in' ? ease(k / 0.6) : 1, puff = c.pass ? 1 : clamp((c.i - 1 + k) / 2);
    let food = '';
    const breath = 1 + Math.sin(now / 380) * 0.015;
    if (r.kind === 'swirl') [-34, 0, 34].forEach((dx, q) => { const s = (0.72 + puff * 0.34) * breath, col = mix('#f6e6c4', '#d08a4c', p);
      food += at(dx, -14 * s, oval(0, 2, 17, 14, col) + `<path d="M0 2 C3 -1 6 4 2 6 C-4 9 -8 2 -3 -3 C3 -8 12 -2 10 6 C7 14 -8 14 -11 5" fill="none" stroke="#9a5a33" stroke-width="2.2" stroke-linecap="round"/>` + (c.pass || c.i > 3 || (act === 'brush' && k > 0.25 + q * 0.17) ? `<path d="M-13 -5 C-8 2 -5 -8 0 -3 C4 3 8 -7 13 -2" fill="none" stroke="#fffaf0" stroke-width="4.4" stroke-linecap="round"/>` : ''), 0, s); });
    else [-36, 0, 36].forEach((dx, q) => { const col = mix('#fbecc4', '#e9b45f', p); food += at(dx, -2, `<path ${K} fill="${mix('#ecc794', '#b8743a', p)}" d="M-16 0 V-18 C-16 -31 16 -31 16 -18 V0Z"/><path fill="${col}" d="M-11 -2 V-17 C-11 -25 11 -25 11 -17 V-2Z"/>` + (c.pass || c.i > 2 || (act === 'brush' && k > 0.25 + q * 0.17) ? dots([[-5, -16], [4, -12], [-3, -7], [6, -18]], '#6f9e4c', 1.7) : '') + (act === 'bake' ? [0, 1, 2].map(j => { const b = (now / 700 + rnd(q * 3 + j)) % 1; return oval(-6 + j * 6, -9 - j * 4, 3 * b, 2.4 * b, '#fff3c4', `stroke="#d9a04a" stroke-width="1" opacity="${n1(1 - b)}"`); }).join('') : ''), 0, breath); });
    let out = `<rect x="152" y="146" width="150" height="76" rx="8" fill="#3d3238" ${K}/><rect x="157" y="151" width="140" height="66" rx="5" fill="#f39a4a" opacity="${n1(glow)}"/>` +
      [0, 1, 2, 3, 4].map(i => line([[170 + i * 28, 154], [184 + i * 28, 154]], '#f8d36a', 3, 0.5 + Math.sin(now / 160 + i) * 0.4)).join('') +
      `<path d="M160 208 H294" stroke="#a89a90" stroke-width="2.4"/>`;
    const tray = at(227 - (1 - slide) * 6, 206 + (1 - slide) * 34, `<rect x="-60" y="-2" width="120" height="7" rx="3" fill="#8f8a92" ${K}/>` + food, 0, 1 + (1 - slide) * 0.18);
    const door = open > 0.02 ? `<path ${K} fill="#e3cfab" d="M150 224 H304 L${n1(304 + 12 * open)} ${n1(224 + 26 * open)} H${n1(150 - 12 * open)}Z"/>` : '';
    out += door + tray;
    if (open < 0.98) out += `<g opacity="${n1(1 - open)}"><path d="M166 166 L184 154 M166 180 L200 156" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".4"/><rect x="180" y="226" width="94" height="7" rx="3.5" fill="#c9b08a" ${K}/></g>`;
    let hand = null;
    if (act === 'brush') { const bx = 186 + clamp((k - 0.2) / 0.6) * 80, by = 178 + Math.sin(now / 110) * 5; hand = [112, 168]; out += open > 0.6 ? stick([hand, [bx - 8, by - 6]], '#d9a56a', 5) + at(bx, by, `<path ${K} fill="${a.color}" d="M-9 -7 L3 -7 L7 8 L-6 8Z"/>`, -30) : ''; }
    const lamp = Math.floor(now / 600) % 2 ? '#f8d36a' : '#e8735a';
    out += `<circle cx="284" cy="127" r="4.5" fill="${lamp}" ${K}/>` + [172, 196, 220].map((dx, q) => at(dx, 127, `<circle r="7" fill="#fffaf0" ${K}/><path d="M0 0 V-5" ${K}/>`, act === 'heat' ? ease(k * 1.4) * 200 * (q === 1 ? 1 : 0.4) : 200 * (q === 1 ? 1 : 0.4))).join('');
    return { svg: out + steamAt(227, 112, now, 0.5 + open * 0.5), hand };
  }

  /* ---------- kettle and moka pot ---------- */
  function brewFrame(r, c, now) {
    const a = r.acts[c.i], act = a.do, k = c.k, moka = r.kind === 'moka';
    const pi = r.acts.findIndex(s => s.do === 'pour'), fill = c.pass || c.i > pi ? 1 : c.i === pi ? ease((k - 0.24) / 0.55) : 0;
    const lift = act === 'pour' ? inOut(k, 0.2) : 0, boil = act === 'heat' ? ease(k) : act === 'whistle' ? 1 : 0.2;
    const kx = 172 + lift * (moka ? 38 : 26), ky = 232 - lift * 76 - Math.abs(Math.sin(now / 65)) * boil * 3, tilt = lift * 38 + Math.sin(now / 55) * boil * 1.6, gx = 294;
    let out = `<g transform="translate(12 108)">${flames(160, 3)}</g>`;
    const cupW = moka ? 21 : 27, cupH = moka ? 36 : 54, liquid = r.done;
    const level = cupH * 0.8 * fill, slosh = Math.sin(now / 170) * (act === 'pour' || act === 'spoon' ? 2 : 0.5);
    const cup = `<path d="M${cupW - 1} ${-cupH * 0.75} C${cupW + 19} ${-cupH * 0.8} ${cupW + 17} ${-cupH * 0.2} ${cupW - 3} ${-cupH * 0.24}" fill="none" stroke="${INK}" stroke-width="5"/>` +
      `<path fill="#e6f1f3" fill-opacity=".8" d="M${-cupW} ${-cupH} L${-cupW + 4} 0 H${cupW - 4} L${cupW} ${-cupH}Z"/>` +
      (level > 1 ? `<path fill="${liquid}" d="M${n1(-cupW + 4 - level / cupH * 4)} ${n1(-level - slosh)} Q0 ${n1(-level + slosh * 2)} ${n1(cupW - 4 + level / cupH * 4)} ${n1(-level + slosh)} L${cupW - 5} -2 H${-cupW + 5}Z"/>` + `<path d="M${n1(-cupW + 5)} ${n1(-level - slosh)} Q0 ${n1(-level + slosh * 2)} ${n1(cupW - 5)} ${n1(-level + slosh)}" fill="none" stroke="#d9a56a" stroke-width="4" stroke-linecap="round"/>` : '') +
      `<path d="M${-cupW} ${-cupH} L${-cupW + 4} 0 H${cupW - 4} L${cupW} ${-cupH}" fill="none" ${K}/><path d="M${-cupW + 7} ${-cupH + 8} L${-cupW + 9} -9" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/>`;
    out += oval(gx, 243, cupW + 13, 6, '#fffaf0') + at(gx, 241, cup);
    // spoon and sugar
    const cupTop = 241 - cupH;
    if (act === 'sugar') out += [0, 1].map(q => { const f = clamp((k - 0.1 - q * 0.3) / 0.22), y = 90 + (241 - level - 90) * f * f; return f <= 0 ? '' : f < 1 ? at(gx + (q ? 6 : -5), y, `<rect x="-5" y="-5" width="10" height="10" rx="1.5" fill="#fff" ${K}/>`, f * 200) : [-1, 0, 1].map(d => { const s = clamp((k - 0.32 - q * 0.3) / 0.16); return s < 1 ? `<circle cx="${n1(gx + d * (4 + s * 16))}" cy="${n1(cupTop - Math.sin(s * Math.PI) * 18)}" r="2.6" fill="${liquid}" stroke="${INK}" stroke-width="1"/>` : ''; }).join(''); }).join('');
    if (act === 'spoon') { const on = inOut(k), s = Math.sin(now / 150) * cupW * 0.45; out += at(gx + s, 0, stick([[0, 230 - 90 * (1 - on)], [-s * 0.6 + 5, cupTop - 34 - 90 * (1 - on)]], '#dfe3e4', 3.4)); }
    const pot = moka
      ? `<path ${K} fill="#aab6bc" d="M-25 0 L-19 -34 H19 L25 0Z"/><rect x="-21" y="-39" width="42" height="7" rx="3" fill="#8d9aa1" ${K}/><path ${K} fill="#c3ced3" d="M-18 -39 L-26 -78 H20 L33 -80 L18 -56 V-39Z"/><path d="M-12 -45 L-17 -70" stroke="#fff" stroke-width="4" opacity=".6" stroke-linecap="round"/><path ${K} fill="#8d9aa1" d="M-26 -78 C-16 -90 10 -90 20 -78Z"/><circle cx="-3" cy="-90" r="4.5" fill="#3d3238" ${K}/><path d="M-25 -72 C-46 -72 -42 -48 -34 -40" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`
      : `<path ${K} fill="#8fbccd" d="M28 -34 C42 -38 50 -52 56 -62 L63 -58 C58 -40 46 -20 30 -18Z"/><path ${K} fill="#9cc6d6" d="M-36 0 C-46 -30 -30 -62 0 -62 C30 -62 46 -30 36 0Z"/><path d="M-27 -14 C-31 -32 -22 -46 -11 -51" fill="none" stroke="#fff" stroke-width="5" opacity=".55" stroke-linecap="round"/>${oval(0, -61, 18, 5, '#86b3c4')}<circle cy="${n1(-69 - boil * Math.abs(Math.sin(now / 90)) * 4)}" r="5" fill="#f2c14e" ${K}/><path d="M-22 -56 C-24 -92 24 -92 22 -56" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
    if (act === 'pour' && k > 0.22 && k < 0.82) { const [sx, sy] = moka ? [294, 118] : [294, 128]; const ey = 241 - Math.max(4, level); const pts = [[sx - 6, sy + 6], [sx - 1, sy + 18], [gx + Math.sin(now / 80), ey]]; out += line(pts, INK, 7.5) + line(pts, liquid, 4.4); }
    out += at(kx, ky, pot, tilt);
    if (!lift) { // spout steam jets harder as it boils
      const [sx, sy] = moka ? [205, 152] : [232, 170];
      out += [...Array(6)].map((_, i) => { const f = (now / (1300 - boil * 700) + i / 6) % 1; return oval(sx + f * 34 * (0.4 + boil), sy - f * 46, 3 + f * 9, 3 + f * 8, '#fffaf0', `stroke="#cdb9a5" stroke-width="1.6" opacity="${n1((1 - f) * (0.35 + boil * 0.65))}"`); }).join('');
      if (act === 'whistle') out += [0, 1].map(i => { const f = (now / 1500 + i / 2) % 1; return at(sx + 26 + f * 26, sy - 34 - f * 34, `<path d="M0 0 V-15 L9 -18 V-3" fill="none" ${K}/><ellipse cx="-3" cy="0" rx="4" ry="3" fill="${INK}"/><ellipse cx="6" cy="-3" rx="4" ry="3" fill="${INK}"/>`, Math.sin(f * 9) * 12, 1, Math.sin(f * Math.PI)); }).join('');
    }
    if (fill === 1 && act !== 'sugar') out += `<g>${steamAt(gx, cupTop - 6, now, 0.75)}</g>`;
    return { svg: out, hand: null };
  }

  /* ---------- the recipes: steps run in order, then repeat from `loop` ---------- */
  const add = (bit, n, say) => ({ do: 'add', bit, n, say });
  const RECIPES = {
    dal: { on: 'pot', raw: '#f7ecca', done: '#f0b233', loop: 2, acts: [add('lentil', 26, 'In go the lentils'), { do: 'shake', color: '#eaa21f', say: 'A pinch of turmeric' }, { do: 'boil', say: 'Bubbling until soft' }, { do: 'stir', say: 'Stir, stir, stir' }, { do: 'temper', say: 'Here comes the tadka!' }, { do: 'stir', say: 'Swirling it through' }, add('herb', 7, 'Cilantro on top')] },
    tomatosoup: { on: 'pot', raw: '#f4b7a0', done: '#e0573f', loop: 1, acts: [add('tomato', 7, 'In go the tomatoes'), { do: 'stir', say: 'Squashing them down' }, { do: 'boil', say: 'A gentle bubble' }, { do: 'shake', color: '#5b4031', say: 'Cracked pepper' }, { do: 'pour', color: '#fff4e4', jug: '#fffaf0', say: 'A swirl of cream' }, { do: 'stir', say: 'Round and round' }, add('basil', 5, 'Fresh basil')] },
    spaghetti: { on: 'pot', raw: '#d5e9ec', done: '#eee3bd', loop: 2, acts: [{ do: 'shake', color: '#ffffff', say: 'Salting the water' }, add('noodle', 15, 'In goes the spaghetti'), { do: 'boil', say: 'Rolling boil' }, { do: 'stir', say: "So it doesn't stick" }, { do: 'lift', say: 'Al dente yet?' }] },
    edamame: { on: 'pot', raw: '#d5e9ec', done: '#cfe2b8', loop: 2, acts: [{ do: 'shake', color: '#ffffff', say: 'Salting the water' }, add('pod', 9, 'Pods in!'), { do: 'boil', say: 'Pop, pop, pop' }, { do: 'stir', say: 'A quick stir' }, { do: 'lid', say: 'Lid on, rattling away' }] },
    miso: { on: 'pot', raw: '#ecdcb6', done: '#d3a567', loop: 1, acts: [{ do: 'boil', say: 'Warming the dashi' }, add('tofu', 8, 'Tofu cubes'), { do: 'pour', color: '#a9672f', jug: '#b5463a', say: 'Melting in the miso' }, { do: 'stir', say: 'Stirring gently' }, add('scallion', 12, 'Scallions') , { do: 'lid', say: 'Keeping it cozy' }] },
    ramen: { on: 'pot', raw: '#f3dfb6', done: '#dfa257', loop: 2, acts: [{ do: 'pour', color: '#8a4a2a', jug: '#5b3a26', say: 'Shoyu into the broth' }, add('noodle', 13, 'Noodles in'), { do: 'boil', say: 'Bubble, bubble' }, { do: 'lift', say: 'Loosening the noodles' }, add('egg', 2, 'Jammy eggs'), { do: 'stir', say: 'Stirring the broth' }, add('swirl', 3, 'Narutomaki!'), add('scallion', 9, 'Scallions')] },
    butterchicken: { on: 'pot', kind: 'kadhai', raw: '#e98f5a', done: '#df6f33', loop: 1, acts: [add('chicken', 8, 'Chicken goes in'), { do: 'stir', say: 'Coating every piece' }, { do: 'shake', color: '#c9472f', say: 'Garam masala' }, { do: 'boil', say: 'Simmering in the gravy' }, add('butter', 3, 'Butter. More butter.'), { do: 'pour', color: '#fff4e4', jug: '#fffaf0', say: 'A ribbon of cream' }, { do: 'stir', say: 'Folding it in' }] },
    samosas: { on: 'pot', kind: 'kadhai', oil: 1, raw: '#f3cf6a', done: '#e9b64c', loop: 1, acts: [add('samosa', 4, 'Into the hot oil'), { do: 'boil', say: 'Listen to that sizzle' }, { do: 'stir', say: 'Turning them over' }, { do: 'boil', say: 'Going golden' }, { do: 'stir', say: 'One more turn' }] },
    gulab: { on: 'pot', kind: 'kadhai', oil: 1, raw: '#f3cf6a', done: '#e3a640', loop: 1, acts: [add('ball', 7, 'Dough balls, in!'), { do: 'stir', say: 'Keep them rolling' }, { do: 'boil', say: 'Browning slowly' }, { do: 'stir', say: 'Even on every side' }, { do: 'boil', say: 'Nearly caramel' }] },
    chai: { on: 'pot', kind: 'saucepan', raw: '#e6e2d0', done: '#c98a54', loop: 3, acts: [add('ginger', 5, 'Crushed ginger'), add('tea', 18, 'Tea leaves'), { do: 'pour', color: '#fffaf0', jug: '#cfe3ea', say: 'Pouring in the milk' }, { do: 'rise', say: "Careful, it's rising!" }, { do: 'stir', say: 'Stir it back down' }, { do: 'boil', say: 'Brewing it strong' }] },
    matcha: { on: 'pot', kind: 'bowl', tool: 'whisk', raw: '#cfdca8', done: '#8fb85f', loop: 2, acts: [{ do: 'shake', color: '#7fa84a', say: 'Sifting the matcha' }, { do: 'pour', color: '#cfe6ec', jug: '#9cc6d6', say: 'Hot water, not boiling' }, { do: 'stir', say: 'Whisk, whisk, whisk' }, { do: 'rest', say: 'Letting the foam settle' }] },
    eggtoast: { on: 'pan', kind: 'egg', loop: 3, acts: [{ do: 'butter', say: 'Butter in the pan' }, { do: 'toast', say: 'Toast with a hole' }, { do: 'crack', say: 'Crack!' }, { do: 'sizzle', say: 'Sizzling away' }, { do: 'shake', color: '#5b4031', say: 'A little pepper' }, { do: 'swirl', say: 'Swirling the butter' }] },
    pancakes: { on: 'pan', kind: 'pancake', loop: 0, acts: [{ do: 'batter', say: 'Pouring the batter' }, { do: 'dots', say: 'Wait for the bubbles' }, { do: 'flip', say: 'Aaand flip!' }, { do: 'gold', say: 'Butter on top' }, { do: 'stack', say: 'Onto the stack' }] },
    berries: { on: 'board', kind: 'berries', loop: 0, acts: [{ do: 'roll', say: 'Freshly washed' }, { do: 'chop', say: 'Chop chop chop' }, { do: 'toss', say: 'Into the bowl' }, { do: 'shake', color: '#ffffff', say: 'A dusting of sugar' }, { do: 'mint', say: 'And a little mint' }] },
    tiramisu: { on: 'board', kind: 'tiramisu', loop: 5, acts: [{ do: 'layer', say: 'Coffee-soaked ladyfingers' }, { do: 'layer', say: 'Mascarpone cream' }, { do: 'layer', say: 'More ladyfingers' }, { do: 'layer', say: 'More cream' }, { do: 'cocoa', say: 'Dusting with cocoa' }, { do: 'chill', say: 'Chilling until set' }] },
    dango: { on: 'board', kind: 'dango', loop: 2, acts: [{ do: 'roll', say: 'Rolling the dough' }, { do: 'skewer', say: 'Three on a stick' }, { do: 'toast', say: 'Toasting over the fire' }, { do: 'glaze', say: 'Brushing on the glaze' }] },
    cinnamon: { on: 'oven', kind: 'swirl', loop: 4, acts: [{ do: 'in', say: 'Into the oven' }, { do: 'heat', say: 'Turning up the heat' }, { do: 'bake', say: 'Look at them rise' }, { do: 'brush', color: '#fffaf0', say: 'Icing while warm' }, { do: 'bake', say: 'Smells like cinnamon' }, { do: 'heat', say: 'Just a bit longer' }] },
    garlicbread: { on: 'oven', kind: 'bread', loop: 3, acts: [{ do: 'in', say: 'Into the oven' }, { do: 'heat', say: 'Turning up the heat' }, { do: 'brush', color: '#cfe08a', say: 'Garlic butter, lots of it' }, { do: 'bake', say: 'Edges going crispy' }, { do: 'heat', say: 'One more minute' }] },
    coffee: { on: 'brew', kind: 'kettle', done: '#6b4531', loop: 3, acts: [{ do: 'heat', say: 'Kettle on' }, { do: 'whistle', say: 'It’s whistling!' }, { do: 'pour', say: 'A nice slow pour' }, { do: 'sugar', say: 'Two sugars' }, { do: 'spoon', say: 'Clink, clink, clink' }, { do: 'heat', say: 'Keeping the pot warm' }] },
    espresso: { on: 'brew', kind: 'moka', done: '#4a2e1e', loop: 3, acts: [{ do: 'heat', say: 'Moka pot on the flame' }, { do: 'whistle', say: 'Gurgle, gurgle' }, { do: 'pour', say: 'Small and strong' }, { do: 'sugar', say: 'A cube or two' }, { do: 'spoon', say: 'A tiny stir' }, { do: 'heat', say: 'Keeping the pot warm' }] },
  };
  const FRAMES = { pot: potFrame, pan: panFrame, board: boardFrame, oven: ovenFrame, brew: brewFrame };

  // Which step is showing after `ms` of cooking, and how far through it we are
  function clock(r, ms) {
    const total = r.acts.length, step = Math.max(0, ms) / ACT, whole = Math.floor(step), span = total - r.loop;
    const pass = whole < total ? 0 : 1 + Math.floor((whole - total) / span);
    return { i: whole < total ? whole : r.loop + (whole - total) % span, k: step - whole, pass, p: clamp(step / total) };
  }

  // ms = time spent cooking (stops while the agent waits), now = free-running clock for bubbles and flames
  function frame(d, ms, now, ask) {
    const r = RECIPES[d.id], c = clock(r, ms), f = FRAMES[r.on](r, c, now);
    return f.svg + cookChick(now, ask ? null : f.hand, 1, ask) + `<text x="180" y="34" class="say">${ask ? 'Hello? Order question!' : r.acts[c.i].say}</text>`;
  }

  const burner = x => `<ellipse cx="${x}" cy="247" rx="58" ry="7" fill="#5d5a62" ${K}/>`;
  function stove(d) {
    const r = RECIPES[d.id], fire = (x, n) => `<g transform="translate(${x - 160} 108)">${flames(160, n)}</g>`;
    if (r.on === 'pot') return r.kind === 'bowl' ? potStatic.bowl() : burner(222) + fire(222, 6) + potStatic[r.kind || 'pot']();
    if (r.on === 'pan') return burner(206) + fire(206, 5);
    if (r.on === 'brew') return burner(172);
    if (r.on === 'oven') return `<rect x="138" y="112" width="178" height="134" rx="12" fill="#f1e3c8" ${K}/><path d="M139 141 H315" ${K}/>`;
    return `<rect x="122" y="230" width="${r.kind === 'berries' ? 158 : 200}" height="15" rx="7" fill="#d9a56a" ${K}/><path d="M136 236 H260" stroke="#c48d52" stroke-width="1.6"/>`;
  }

  /* ---------- the kitchen (viewBox 0 0 360 300, counter at y=246) ---------- */
  function chickBody(eyes) {
    return `<path d="M-7 -4 l-2 5 M7 -4 l2 5" ${K} fill="none"/><path ${K} fill="#f8d36a" d="M-21 -20 C-23 -44 -11 -51 1 -51 C15 -51 24 -42 22 -20 C21 -5 11 -2 0 -2 C-12 -2 -20 -6 -21 -20Z"/>` +
      eyes + `<path ${K} fill="#f39a4a" d="M-3 -27 L1 -22 L5 -27Z"/><ellipse cx="-13" cy="-25" rx="3.4" ry="2" fill="#f2a7b5"/><ellipse cx="15" cy="-25" rx="3.4" ry="2" fill="#f2a7b5"/>` +
      `<path ${K} fill="#fffaf0" d="M-11 -49 L-12 -59 C-21 -61 -18 -73 -9 -71 C-6 -79 8 -79 10 -71 C19 -73 22 -61 13 -59 L12 -49 Q1 -45 -11 -49Z"/>`;
  }
  function chick(mood) {
    const eyes = mood === 'done' ? `<path d="M-9 -30 q3 -5 6 0 M5 -30 q3 -5 6 0" fill="none" ${K}/>` : `<path d="M-9 -31 q3 4 6 0 M5 -31 q3 4 6 0" fill="none" ${K}/>`;
    return `<g transform="translate(62 209)"><g class="chick ${mood}">${chickBody(eyes)}` +
      `<path d="M17 -17 L33 -38" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/><path d="M17 -17 L33 -38" stroke="#d9a56a" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="35" cy="-42" rx="4.6" ry="6.4" fill="#d9a56a" ${K} transform="rotate(35 35 -42)"/><path ${K} fill="#f2c14e" d="M10 -19 C15 -25 23 -22 22 -16 C19 -11 12 -12 10 -19Z"/></g></g>`;
  }
  const crate = `<g filter="url(#wob)"><rect x="34" y="210" width="56" height="42" rx="3" fill="#c98f5c" ${K}/><path d="M34 224 H90 M34 238 H90" ${K}/></g>`;
  const cloche = (cls = '', q = '?') => `<g transform="translate(222 250)">${cls ? '' : oval(0, -5, 92, 12, '#fffaf0')}<g class="${cls}">` +
    `<path ${K} fill="#c9dde2" d="M-76 -10 C-76 -112 76 -112 76 -10 Q0 3 -76 -10Z"/><path d="M-56 -26 C-54 -56 -38 -72 -20 -78" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>` +
    `<circle cx="0" cy="-94" r="7.5" fill="#f2c14e" ${K}/><text x="4" y="-26" text-anchor="middle" class="q">${q}</text></g></g>`;
  const sparkle = `<g class="sparkles">${[[136, 120], [160, 78], [222, 58], [286, 80], [312, 124]].map(([x, y], i) => `<path style="animation-delay:${0.5 + i * 0.12}s" d="M${x} ${y - 11} L${x + 3} ${y - 3} L${x + 11} ${y} L${x + 3} ${y + 3} L${x} ${y + 11} L${x - 3} ${y + 3} L${x - 11} ${y} L${x - 3} ${y - 3}Z" fill="#f2c14e" ${K}/>`).join('')}</g>`;

  // mood: 'idle' | 'cook' | 'done'. While cooking, panel.js fills #live with frame() output.
  function scene(d, mood) {
    let food = cloche();
    if (mood === 'cook') food = `<g class="wobg" filter="url(#wobA)">${stove(d)}</g><g id="live"></g>`;
    else if (mood === 'done') food = d ? `<g transform="translate(222 256) scale(1.55)"><g class="ta-da"><g transform="translate(-60 -104)" filter="url(#wob)">${d.art()}</g></g></g>${cloche('unveil', '')}${sparkle}`
      : `<g transform="translate(162 156)">${plate(60, 86, 50, 15)}</g>`;
    return `<svg class="scene" id="scene" viewBox="0 0 360 300" role="img" aria-label="${d ? (mood === 'done' ? d.name : 'cooking ' + d.name) : 'a quiet kitchen'}">` +
      `<rect x="-300" y="246" width="960" height="64" fill="#e2b883"/><path d="M-300 246 H660" ${K}/><path d="M-300 262 H660" stroke="#cf9f66" stroke-width="2"/>` +
      `${crate}${food}${mood === 'cook' ? '' : chick(mood)}</svg>`;
  }

  return { dishes, dishSVG, scene, frame, step: (d, ms) => clock(RECIPES[d.id], ms), recipes: RECIPES, ACT, logo };
})();
