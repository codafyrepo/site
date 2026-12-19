/*
 * CodaFy — wordmark 3D com gravidade sutil
 * ------------------------------------------------------------
 * - As letras são paths SVG (geometria medida do logo.png).
 * - O volume é feito empilhando cópias da letra (extrusão) que
 *   encolhem rumo a um ponto de fuga no centro do logo: câmera
 *   de frente, como na imagem de referência.
 * - Cada letra é um corpo com mola + amortecimento: o cursor
 *   exerce uma "gravidade" fraca que puxa e inclina as letras;
 *   as peças rosa são mais leves e respondem com mais atraso.
 * - Ao carregar, as letras caem e quicam no chão (gravidade real).
 * - Clique numa letra para ela dar um pulinho.
 * - Respeita prefers-reduced-motion e dorme quando está parado.
 * - GRAVITY = false desliga a física das letras (atração, queda,
 *   pulinho); FOLLOW = false deixa também a luz/volume fixos.
 * - SHINE = true: o reflexo de uma luz fixa à frente do logo. Ele depende
 *   só do ângulo do logo (WHOLE_GRAVITY): de frente não há reflexo; ao virar,
 *   o reflexo acende e desliza para o lado oposto ao giro, como num objeto
 *   brilhante girando sob uma lâmpada (rosa-claro sobre o rosa, com um fio
 *   de luz nas bordas).
 * - WHOLE_GRAVITY = true: o logo inteiro gira de leve em 3D para "apontar"
 *   para o cursor (vira para o lado e para cima/baixo, sem sair do lugar),
 *   com um pouco de inércia; as laterais do volume acompanham o giro.
 * - TILT = true: no celular (tela de toque), quem guia o giro é a inclinação
 *   do aparelho, como se o cursor "rolasse" para o lado que desce (borda
 *   direita desce → o logo vira para a direita; topo desce → vira para cima).
 *   O repouso acompanha devagar o jeito de segurar, então parado o logo volta
 *   a ficar de frente. No iPhone o Safari pede permissão de movimento no
 *   primeiro toque na página (fora de links e botões).
 */
(() => {
  const root = document.querySelector('[data-logo3d]');
  if (!root) return;

  const NS = 'http://www.w3.org/2000/svg';
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Geometria (unidades = px do logo.png original; cap height 39 → 75.5)
  // foot = trechos da base que projetam sombra no chão
  const GLYPHS = [
    { id: 'C', box: [18, 27.5, 65, 82.5], foot: [[30, 59]],
      d: 'M51.22 28.1A27.5 27.5 0 0 1 63.9 34.56L58.55 40.51A19.5 19.5 0 0 0 49.55 35.93ZM63.18 76.07A27.5 27.5 0 0 1 25.06 73.4L31.01 68.05A19.5 19.5 0 0 0 58.03 69.94Z',
      p: 'M21.68 68.75A27.5 27.5 0 0 1 45.5 27.5L45.5 35.5A19.5 19.5 0 0 0 28.61 64.75Z' },
    { id: 'O', box: [71.5, 39, 107, 75.5], foot: [[78, 100.5]],
      d: 'M71.78 54A17.75 18.25 0 0 1 106.72 54L99.61 54A10.75 12.25 0 0 0 78.89 54ZM71.61 59.25A17.75 18.25 0 0 0 106.89 59.25L99.86 59.25A10.75 12.25 0 0 1 78.64 59.25Z',
      p: '' },
    { id: 'D', box: [114.8, 39, 146.5, 75.5], foot: [[118, 139]],
      d: 'M118 39L128.25 39A18.25 18.25 0 0 1 128.25 75.5L118 75.5L118 69.5L128.25 69.5A11.25 12.25 0 0 0 128.25 45L118 45Z',
      p: 'M114.8 54L126.2 54L126.2 60L114.8 60Z' },
    { id: 'A', box: [153.5, 38.5, 192.6, 75.5], foot: [[153.5, 161], [185.1, 192.6]],
      d: 'M153.5 75.5L169.6 38.5L176.1 38.5L192.6 75.5L185.1 75.5L172.85 47.6L161 75.5Z',
      // traço rosa: nasce no vão e atravessa a perna direita até a borda de fora;
      // as pontas seguem a inclinação das pernas (como na imagem de referência)
      p: 'M171.4 60L185.69 60L188.36 66L168.85 66Z' },
    { id: 'F', box: [202, 39, 229.5, 75.5], foot: [[202, 209]],
      d: 'M202 39L229.5 39L229.5 45L209 45L209 75.5L202 75.5Z',
      p: 'M213.4 54L224.8 54L224.8 60L213.4 60Z' },
    { id: 'Y', box: [239.5, 39, 275.2, 75.5], foot: [[254.1, 261.25]],
      d: 'M239.5 39L247.5 39L257.75 54.6L267.6 39L275.2 39L261.25 61L261.25 75.5L254.1 75.5L254.1 61Z',
      p: '' },
  ];

  // ---- Chaves de teste ----------------------------------------------------
  const GRAVITY = false;  // atração do cursor, queda inicial e "pulinho" no clique
  const FOLLOW = false;   // luz e ponto de fuga do 3D acompanham o mouse
  const SHINE = true;     // reflexo que depende do ângulo do logo (precisa de WHOLE_GRAVITY)
  const WHOLE_GRAVITY = true; // o logo inteiro é atraído de leve pelo cursor
  const TILT = true;          // no celular, o giro do logo inteiro segue a inclinação do aparelho
  const FLOOR_SHADOW = false; // sombra das letras no chão

  // ---- Parâmetros de aparência / física ----------------------------------
  const LAYERS = 14;                       // camadas da extrusão
  const PERSP = 0.013;                    // profundidade: quanto o fundo encolhe rumo ao ponto de fuga
  const MAX_OFF = 2.4;                     // limite do deslocamento quando o ponto de fuga segue o mouse
  const VP_REST = { x: 142, y: 57 };       // câmera de frente, na altura do meio das letras
  const LIGHT_REST = { x: 146.5, y: -30 };
  const FLOOR_Y = 82.7;                    // chão (as letras flutuam um pouco acima, como na referência)
  const SHADOW = 0.1;                      // força da sombra de contato (logo abaixo de cada base)
  const SHADOW_SOFT = 0.05;                // sombra difusa, mais larga
  const SHINE_R = 24;                      // raio do reflexo na frente (unid. viewBox; altura das letras ≈ 36)
  const SHINE_MAX = 0.3;                   // força do reflexo no cinza
  const SHINE_PINK = 0.42;                 // força do reflexo no rosa (rosa-claro, não desbota a cor)
  const RIM_R = 32;                        // raio do fio de luz nas bordas
  const RIM_MAX = 0.8;                     // força do fio de luz nas bordas
  const SHINE_SWEEP = { x: 120, y: 20 };   // quanto o reflexo desliza com o giro máximo (para o lado / para cima e baixo)
  const SHINE_FROM = 0.08, SHINE_FULL = 0.7; // giro (0 = de frente, 1 = máximo) em que o reflexo começa a acender / fica inteiro
  const VB = { x: 4, y: 12, w: 285, h: 82 }; // viewBox do logo
  const W_CENTER = { x: 146.5, y: 57 };    // centro do logo (o giro é em torno dele)
  const W_YAW = 8;                         // giro máximo para o lado (graus)
  const W_PITCH = 6;                       // giro máximo para cima/baixo (graus)
  const W_RANGE = { x: 120, y: 60 };       // distância do centro em que o giro já é ~70% do máximo
  const W_DEPTH = 9;                       // profundidade do volume (desloca as laterais no giro)
  const W_PERSP = 1.5;                     // perspectiva = largura do logo × isto
  const W_K = 38, W_C = 8.5;               // mola/amortecimento do giro (inércia leve)
  const TILT_RANGE = { x: 10, y: 12 };     // inclinação do celular (graus) em que o giro já é ~70% do máximo
  const TILT_DEAD = 0.6;                   // tremor da mão ignorado (graus)
  const TILT_TAU = 4;                      // s: o repouso acompanha devagar o jeito de segurar
  const PULL = 4.6;                        // força da "gravidade" do cursor
  const SOFT = 58;                         // raio de suavização da atração
  const K = 95, C = 12.5;                  // mola/amortecimento das letras
  const KP = 62, CP = 8;                   // peças rosa: mais leves, mais "soltas"
  const KR = 80, CR = 11;                  // rotação
  const G = 980;                           // gravidade da queda (unid/s²)
  const BOUNCE = 0.34;

  // Cores da frente cinza e das laterais (amostradas da imagem de referência: borda clara → fundo),
  // nos dois temas (assets/js/theme.js põe data-theme no <html>). No escuro, o grafite vira prata
  // clara e as laterais escurecem rumo ao fundo; o rosa é o mesmo nos dois.
  const GRAY = {
    light: { front: ['#5D6067', '#45484E', '#383B40'], side: { front: [146, 148, 154], back: [92, 94, 100] } },
    dark: { front: ['#F4F4F5', '#DEDEE0', '#CDCDD0'], side: { front: [158, 158, 162], back: [72, 72, 76] } },
  };
  const SIDE_PINK = { front: [240, 118, 180], back: [196, 28, 102] };

  // ---- Helpers ------------------------------------------------------------
  const mk = (tag, attrs = {}, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  };
  // só escreve o atributo se o valor mudou (evita repintar o logo à toa)
  const attr = (el, n, v) => {
    const c = el._a || (el._a = {});
    if (c[n] !== v) { c[n] = v; el.setAttribute(n, v); }
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const sat = (t) => t / Math.sqrt(1 + t * t); // satura suave rumo a ±1
  const rgb = (a, b, t, dark = 0) =>
    `rgb(${[0, 1, 2].map((i) => Math.round(mix(a[i], b[i], t) * (1 - dark))).join(',')})`;

  // ---- Monta o SVG --------------------------------------------------------
  const svg = mk('svg', {
    viewBox: `${VB.x} ${VB.y} ${VB.w} ${VB.h}`,
    class: 'logo3d',
    role: 'img',
    'aria-label': 'CodaFy',
    focusable: 'false',
  });
  const defs = mk('defs', {}, svg);

  // rosa: o C usa o gradiente na vertical (ao longo do arco); os traços do
  // D, A e F, por serem baixos, usam o mesmo gradiente ao longo do comprimento
  const PINK_STOPS = [['0', '#F25AD0'], ['0.5', '#F21C78'], ['1', '#DA1F68']];
  const pinkGrad = mk('linearGradient', { id: 'lg3-pink', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 27, x2: 0, y2: 72 }, defs);
  PINK_STOPS.forEach(([o, c]) => mk('stop', { offset: o, 'stop-color': c }, pinkGrad));
  const pinkBarGrad = mk('linearGradient', { id: 'lg3-pink-bar', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  PINK_STOPS.forEach(([o, c]) => mk('stop', { offset: o, 'stop-color': c }, pinkBarGrad));

  const frontGrad = mk('radialGradient', { id: 'lg3-front', gradientUnits: 'userSpaceOnUse', cx: LIGHT_REST.x, cy: LIGHT_REST.y, r: 175 }, defs);
  const frontStops = ['0', '0.55', '1'].map((o) => mk('stop', { offset: o }, frontGrad)); // cores em paintGray()

  // sombras: a base de cada letra desfocada (mais na horizontal, pois o chão
  // é visto quase rente)
  const blur = (id, sx, sy) => {
    const f = mk('filter', { id, filterUnits: 'userSpaceOnUse', x: -10, y: FLOOR_Y - 12, width: 310, height: 24 }, defs);
    mk('feGaussianBlur', { stdDeviation: `${sx} ${sy}` }, f);
  };
  if (FLOOR_SHADOW) {
    blur('lg3-blur-core', 1.8, 0.6);
    blur('lg3-blur-soft', 5, 1.6);
    const ambGrad = mk('radialGradient', { id: 'lg3-amb' }, defs);
    [['0', 0.035], ['1', 0]].forEach(([o, a]) => mk('stop', { offset: o, 'stop-color': '#1B1930', 'stop-opacity': a }, ambGrad));
  }

  // brilho: o reflexo de uma luz na frente das letras, posicionado pelo ângulo
  // do logo (branco no cinza, rosa-claro no rosa, para não "lavar" a cor) e um
  // fio de luz nas bordas
  const radial = (id, r, color, stops) => {
    const gr = mk('radialGradient', { id, gradientUnits: 'userSpaceOnUse', cx: W_CENTER.x, cy: W_CENTER.y, r }, defs);
    stops.forEach(([o, a]) => mk('stop', { offset: o, 'stop-color': color, 'stop-opacity': a }, gr));
    return gr;
  };
  const SHINE_STOPS = [['0', 1], ['0.25', 0.62], ['0.55', 0.2], ['0.8', 0.05], ['1', 0]]; // queda suave, sem anel
  const shineGrads = [radial('lg3-shine', SHINE_R, '#FFFFFF', SHINE_STOPS), radial('lg3-shine-pink', SHINE_R, '#FFD3E8', SHINE_STOPS)];
  const rimGrad = radial('lg3-rim', RIM_R, '#FFFFFF', [['0', 1], ['0.4', 0.55], ['1', 0]]);
  // máscaras: frentes cinza (menos onde o rosa passa por cima) e frentes rosa
  const maskBox = { maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 300, height: 110 }; // cobre o logo com folga
  const maskDEl = mk('mask', { id: 'lg3-mask-d', ...maskBox }, defs);
  const maskD = mk('g', { fill: '#FFFFFF' }, maskDEl);
  const maskDHoles = mk('g', { fill: '#000000' }, maskDEl);
  const maskP = mk('g', { fill: '#FFFFFF' }, mk('mask', { id: 'lg3-mask-p', ...maskBox }, defs));

  GLYPHS.forEach((g) => {
    mk('path', { id: `lg3-${g.id}-d`, d: g.d }, defs);
    if (g.p) mk('path', { id: `lg3-${g.id}-p`, d: g.p }, defs);
  });

  // chão: sombra ambiente geral
  let shadowSoft, shadowCore;
  if (FLOOR_SHADOW) {
    mk('ellipse', { cx: 146.5, cy: FLOOR_Y, rx: 150, ry: 2.4, fill: 'url(#lg3-amb)' }, svg);
    shadowSoft = mk('g', { filter: 'url(#lg3-blur-soft)', fill: '#1B1930', opacity: SHADOW_SOFT }, svg);
    shadowCore = mk('g', { filter: 'url(#lg3-blur-core)', fill: '#1B1930', opacity: SHADOW }, svg);
  }
  const glyphLayer = mk('g', { class: 'lg3-glyphs' }, svg);

  const bodies = GLYPHS.map((g, i) => {
    const [x0, y0, x1, y1] = g.box;
    const b = {
      g, i,
      cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, bx: (x0 + x1) / 2, by: y1, w: x1 - x0,
      x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0,
      px: 0, py: 0, pvx: 0, pvy: 0,
      airborne: false, start: 0, visible: true,
      lastVx: Infinity, lastVy: Infinity, lastOx: Infinity, lastOy: Infinity,
    };

    // sombra difusa (largura da letra) + sombra de contato (só onde a base existe)
    b.shadowGs = [];
    if (FLOOR_SHADOW) {
      const soft = mk('g', {}, shadowSoft);
      mk('rect', { x: x0 + 2, y: FLOOR_Y - 1, width: b.w - 4, height: 2, rx: 1 }, soft);
      const core = mk('g', {}, shadowCore);
      g.foot.forEach(([a, c]) => mk('rect', { x: a, y: FLOOR_Y - 0.45, width: c - a, height: 0.9 }, core));
      b.shadowGs = [soft, core];
    }

    b.el = mk('g', { class: 'lg3-glyph', 'data-glyph': g.id }, glyphLayer);
    // laterais da parte escura (mais profunda primeiro)
    const darkSides = mk('g', {}, b.el);
    b.darkLayers = [];
    for (let k = LAYERS; k >= 1; k--) {
      b.darkLayers.push({ k, el: mk('use', { href: `#lg3-${g.id}-d` }, darkSides) }); // cor em paintGray()
    }
    // frente escura + fio de luz na borda (o traço é recortado pela própria
    // peça, então só a metade de dentro aparece)
    mk('use', { href: `#lg3-${g.id}-d`, fill: 'url(#lg3-front)' }, b.el);
    const rim = (part, parent) => {
      const clip = mk('clipPath', { id: `lg3-c${part}-${g.id}` }, defs);
      mk('use', { href: `#lg3-${g.id}-${part}` }, clip);
      return mk('use', {
        href: `#lg3-${g.id}-${part}`, fill: 'none', stroke: 'url(#lg3-rim)', 'stroke-width': 0.7,
        'clip-path': `url(#lg3-c${part}-${g.id})`, opacity: 0, 'pointer-events': 'none',
      }, parent);
    };
    b.rims = [rim('d', b.el)];
    // peça rosa (laterais + frente) por cima, num grupo próprio que tem física
    // própria; no A ela passa à frente da perna direita
    b.pinkLayers = [];
    if (g.p) {
      b.pinkEl = mk('g', {}, b.el);
      for (let k = LAYERS; k >= 1; k--) {
        b.pinkLayers.push({ k, el: mk('use', { href: `#lg3-${g.id}-p`, fill: rgb(SIDE_PINK.front, SIDE_PINK.back, k / LAYERS) }, b.pinkEl) });
      }
      mk('use', { href: `#lg3-${g.id}-p`, fill: g.id === 'C' ? 'url(#lg3-pink)' : 'url(#lg3-pink-bar)' }, b.pinkEl);
      b.rims.push(rim('p', b.pinkEl));
    }
    // máscaras do reflexo (seguem a letra e a peça rosa)
    b.maskD = mk('use', { href: `#lg3-${g.id}-d` }, maskD);
    b.maskP = g.p ? [mk('use', { href: `#lg3-${g.id}-p` }, maskDHoles), mk('use', { href: `#lg3-${g.id}-p` }, maskP)] : [];

    // área de clique (invisível) para o "pulinho"
    if (GRAVITY) {
      const hit = mk('rect', { x: x0 - 2, y: y0 - 2, width: b.w + 4, height: y1 - y0 + 4, fill: 'transparent' }, b.el);
      hit.addEventListener('pointerdown', () => hop(b));
    }
    return b;
  });

  // camada do reflexo, por cima de tudo e invisível com o logo de frente
  const shineLayer = mk('g', { opacity: 0, 'pointer-events': 'none' }, svg);
  const area = { x: 0, y: 0, width: 300, height: 110 };
  mk('rect', { ...area, fill: 'url(#lg3-shine)', mask: 'url(#lg3-mask-d)', opacity: SHINE_MAX }, shineLayer);
  mk('rect', { ...area, fill: 'url(#lg3-shine-pink)', mask: 'url(#lg3-mask-p)', opacity: SHINE_PINK }, shineLayer);

  // cinza do tema atual; repinta quando o tema muda
  const paintGray = () => {
    const c = GRAY[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
    frontStops.forEach((s, i) => s.setAttribute('stop-color', c.front[i]));
    bodies.forEach((b) => b.darkLayers.forEach(({ k, el }) => el.setAttribute('fill', rgb(c.side.front, c.side.back, k / LAYERS))));
  };
  paintGray();
  new MutationObserver(paintGray).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  root.querySelector('.logo3d-fallback')?.remove();
  root.appendChild(svg);

  // ---- Estado global ----------------------------------------------------
  const pointer = { active: false, cx: 0, cy: 0, x: 0, y: 0, last: 0 };
  const vp = { ...VP_REST };
  const light = { ...LIGHT_REST };
  const whole = { ry: 0, rx: 0, vry: 0, vrx: 0 }; // giro do logo inteiro (graus)
  // inclinação do celular: alvo do giro (graus), repouso e último alvo que acordou o loop
  const tilt = { active: false, ty: 0, tx: 0, base: null, last: 0, wy: 0, wx: 0 };
  let running = false;
  let inView = true;
  let lastT = 0;

  function hop(b) {
    if (REDUCED) return;
    b.vy = -150 - Math.random() * 30;
    b.vr += (Math.random() - 0.5) * 90;
    b.airborne = true;
    wake();
  }

  // ---- Render ------------------------------------------------------------
  // Perspectiva real: cada camada é a letra encolhida rumo ao ponto de fuga.
  // Assim só aparecem as faces voltadas para a câmera (as letras da esquerda
  // mostram o lado direito, as da direita o lado esquerdo, as do centro quase nada).
  // No giro do logo inteiro (WHOLE_GRAVITY), o fundo vai para o lado oposto ao
  // cursor: cada camada ganha um deslocamento extra (ox, oy) proporcional à profundidade.
  function renderExtrusion(b, ox, oy) {
    const vx = vp.x - b.x, vy = vp.y - b.y; // ponto de fuga no espaço local da letra
    if (Math.abs(vx - b.lastVx) < 0.05 && Math.abs(vy - b.lastVy) < 0.05
      && Math.abs(ox - b.lastOx) < 0.01 && Math.abs(oy - b.lastOy) < 0.01) return;
    b.lastVx = vx; b.lastVy = vy; b.lastOx = ox; b.lastOy = oy;

    const dist = Math.hypot(vx - b.cx, vy - b.cy) || 1;
    const f = Math.min(PERSP, MAX_OFF / dist);
    const set = (L) => {
      const t = L.k / LAYERS, s = 1 - f * t;
      L.el.setAttribute('transform', `matrix(${s.toFixed(5)} 0 0 ${s.toFixed(5)} ${(vx * (1 - s) + ox * t).toFixed(3)} ${(vy * (1 - s) + oy * t).toFixed(3)})`);
    };
    b.darkLayers.forEach(set);
    b.pinkLayers.forEach(set);
  }

  function renderBody(b, ox, oy, rimA) {
    const tfEl = `translate(${b.x.toFixed(3)} ${b.y.toFixed(3)}) rotate(${b.r.toFixed(3)} ${b.bx} ${b.by})`;
    const tfPink = `translate(${b.px.toFixed(3)} ${b.py.toFixed(3)})`;
    attr(b.el, 'transform', tfEl);
    attr(b.maskD, 'transform', tfEl);
    if (b.pinkEl) attr(b.pinkEl, 'transform', tfPink);
    b.maskP.forEach((m) => attr(m, 'transform', `${tfEl} ${tfPink}`));
    b.rims.forEach((el) => attr(el, 'opacity', rimA));

    // sombra: segue a letra, abre e some conforme ela sobe
    const lift = Math.max(0, -b.y);
    const s = 1 + lift * 0.022;
    const tf = `translate(${(b.bx + b.x * 0.9).toFixed(3)} 0) scale(${s.toFixed(4)} 1) translate(${-b.bx} 0)`;
    const op = (b.visible ? clamp(1 - lift / 48, 0, 1) : 0).toFixed(3);
    for (const sg of b.shadowGs) { attr(sg, 'transform', tf); attr(sg, 'opacity', op); }
    attr(b.el, 'opacity', b.visible ? '1' : '0');
    renderExtrusion(b, ox, oy);
  }

  function renderAll() {
    // giro do logo inteiro: rotação 3D de verdade no SVG (com perspectiva);
    // parado volta a "none" para o desenho ficar nítido
    const still = Math.abs(whole.ry) < 0.005 && Math.abs(whole.rx) < 0.005;
    svg.style.transform = still ? 'none'
      : `perspective(${Math.round(root.clientWidth * W_PERSP)}px) rotateX(${whole.rx.toFixed(3)}deg) rotateY(${whole.ry.toFixed(3)}deg)`;
    const rad = Math.PI / 180;
    const ox = -W_DEPTH * Math.sin(whole.ry * rad); // virado para a direita → o fundo aparece à esquerda
    const oy = W_DEPTH * Math.sin(whole.rx * rad);  // virado para cima → o fundo aparece embaixo

    attr(frontGrad, 'cx', light.x.toFixed(2));
    attr(frontGrad, 'cy', light.y.toFixed(2));

    // reflexo de uma luz fixa: vem só do ângulo do logo. De frente não há
    // reflexo; ao virar ele acende e desliza para o lado oposto ao giro
    // (virado para a direita → reflexo à esquerda; para cima → embaixo)
    const ny = whole.ry / W_YAW, nx = whole.rx / W_PITCH; // giro normalizado (−1 … 1)
    const shineA = SHINE ? smooth(SHINE_FROM, SHINE_FULL, Math.hypot(ny, nx)) : 0;
    const sa = shineA.toFixed(3);
    attr(shineLayer, 'opacity', sa);
    if (sa !== '0.000') {
      const hx = (W_CENTER.x - SHINE_SWEEP.x * ny).toFixed(2), hy = (W_CENTER.y + SHINE_SWEEP.y * nx).toFixed(2);
      [...shineGrads, rimGrad].forEach((gr) => { attr(gr, 'cx', hx); attr(gr, 'cy', hy); });
    }
    const rimA = (shineA * RIM_MAX).toFixed(3);
    bodies.forEach((b) => renderBody(b, ox, oy, rimA));
  }

  // ---- Física ------------------------------------------------------------
  function step(dt, now) {
    // ponto de fuga e luz seguem o cursor (suavizados)
    const follow = FOLLOW && pointer.active;
    const tv = follow ? { x: pointer.x, y: pointer.y } : VP_REST;
    const tl = follow ? { x: pointer.x, y: pointer.y - 30 } : LIGHT_REST;
    const ease = 1 - Math.exp(-dt * 5);
    vp.x += (tv.x - vp.x) * ease; vp.y += (tv.y - vp.y) * ease;
    light.x += (tl.x - light.x) * ease; light.y += (tl.y - light.y) * ease;

    let energy = Math.abs(tv.x - vp.x) + Math.abs(tv.y - vp.y);

    // giro do logo inteiro (o reflexo do SHINE vem dele, em renderAll): ele "aponta" para o cursor (vira para o lado e para
    // cima/baixo, sem sair do lugar); a curva t/√(1+t²) satura suave longe do
    // logo, e a mola com amortecimento dá um pouco de inércia. No celular, sem
    // cursor, o alvo vem da inclinação do aparelho (onOrient)
    let ty = 0, tx = 0;
    if (WHOLE_GRAVITY && pointer.active) {
      ty = W_YAW * sat((pointer.x - W_CENTER.x) / W_RANGE.x);    // cursor à direita → vira para a direita
      tx = W_PITCH * sat((W_CENTER.y - pointer.y) / W_RANGE.y);  // cursor acima → vira para cima
    } else if (WHOLE_GRAVITY && tilt.active) {
      ty = tilt.ty; tx = tilt.tx;
    }
    whole.vry += (W_K * (ty - whole.ry) - W_C * whole.vry) * dt; whole.ry += whole.vry * dt;
    whole.vrx += (W_K * (tx - whole.rx) - W_C * whole.vrx) * dt; whole.rx += whole.vrx * dt;
    // quase parado: encaixa no alvo (de frente, o transform volta a "none" e o logo
    // fica nítido); o limite é o mesmo do "dormir" em frame(), então ele nunca dorme torto
    if (Math.abs(ty - whole.ry) < 0.02 && Math.abs(whole.vry) < 0.02) { whole.ry = ty; whole.vry = 0; }
    if (Math.abs(tx - whole.rx) < 0.02 && Math.abs(whole.vrx) < 0.02) { whole.rx = tx; whole.vrx = 0; }
    energy += Math.abs(whole.vry) + Math.abs(whole.vrx) + Math.abs(ty - whole.ry) + Math.abs(tx - whole.rx);

    if (!GRAVITY) return energy; // letras paradas: só a luz e o volume reagem

    for (const b of bodies) {
      if (!b.visible) {
        if (now >= b.start) { b.visible = true; } else { energy += 1; continue; }
      }
      // alvo: atração tipo gravidade (suavizada; máx. em dist = SOFT)
      let tx = 0, ty = 0;
      if (pointer.active) {
        const dx = pointer.x - b.cx, dy = pointer.y - b.cy;
        const k = (PULL * SOFT) / (dx * dx + dy * dy + SOFT * SOFT);
        tx = dx * k; ty = Math.min(dy * k, 0.6); // o chão segura as letras
      }
      const tr = clamp(tx * 0.8, -2.2, 2.2);

      // x + rotação: sempre mola
      b.vx += (K * (tx - b.x) - C * b.vx) * dt; b.x += b.vx * dt;
      b.vr += (KR * (tr - b.r) - CR * b.vr) * dt; b.r += b.vr * dt;

      // y: queda livre com quique, ou mola quando apoiada
      if (b.airborne) {
        b.vy += G * dt; b.y += b.vy * dt;
        if (b.y >= 0) {
          b.y = 0;
          b.vy = -b.vy * BOUNCE;
          b.vx *= 0.8;
          if (Math.abs(b.vy) < 28) { b.airborne = false; b.vy = 0; }
        }
      } else {
        b.vy += (K * (ty - b.y) - C * b.vy) * dt; b.y += b.vy * dt;
      }

      // peça rosa: segue a letra com mais folga
      const tpx = tx * 0.7, tpy = ty * 0.7;
      b.pvx += (KP * (tpx - b.px) - CP * b.pvx) * dt; b.px += b.pvx * dt;
      b.pvy += (KP * (tpy - b.py) - CP * b.pvy) * dt; b.py += b.pvy * dt;

      energy += Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vr) + Math.abs(b.pvx) + Math.abs(b.pvy)
        + Math.abs(tx - b.x) + Math.abs(ty - b.y) + Math.abs(tpx - b.px) + Math.abs(tpy - b.py) + (b.airborne ? 10 : 0);
    }
    return energy;
  }

  function frame(t) {
    if (!running) return;
    const now = t / 1000;
    let dt = Math.min(0.05, now - (lastT || now));
    lastT = now;

    // passos fixos para estabilidade
    let energy = 0;
    const N = Math.max(1, Math.ceil(dt / (1 / 120)));
    for (let i = 0; i < N; i++) energy = step(dt / N, now);
    renderAll();

    // parado (mesmo com o cursor em cima): dorme até o próximo movimento
    if (energy < 0.02) { running = false; lastT = 0; return; }
    requestAnimationFrame(frame);
  }

  function wake() {
    if (running || REDUCED || !inView) return;
    running = true;
    lastT = 0;
    requestAnimationFrame(frame);
  }

  // ---- Entrada ------------------------------------------------------------
  // tela → coordenadas do logo, pela caixa do container (que não gira): assim
  // o giro 3D do SVG não interfere na leitura do cursor
  function toSvg(clientX, clientY) {
    const r = root.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const k = Math.min(r.width / VB.w, r.height / VB.h); // viewBox em "meet", centrado
    const x0 = r.left + (r.width - VB.w * k) / 2, y0 = r.top + (r.height - VB.h * k) / 2;
    return { x: VB.x + (clientX - x0) / k, y: VB.y + (clientY - y0) / k };
  }

  function onMove(e) {
    if (tilt.active && e.pointerType === 'touch') return; // no celular quem guia é a inclinação
    const p = toSvg(e.clientX, e.clientY);
    if (!p) return;
    pointer.x = p.x; pointer.y = p.y;
    pointer.active = true;
    clearTimeout(pointer.timer);
    // no toque não existe "hover": solta a atração pouco depois
    if (e.pointerType === 'touch') pointer.timer = setTimeout(release, 2200);
    wake();
  }

  function release() { pointer.active = false; wake(); }

  // Inclinação do celular. Do beta/gamma sai o vetor "para cima" visto pelo
  // aparelho; girado conforme a tela está em pé ou deitada, ele dá duas
  // inclinações estáveis em qualquer posição: quanto a borda direita da tela
  // está abaixo do nível e quanto o topo está acima. O alvo do giro é a
  // diferença para o repouso, que acompanha devagar o jeito de segurar.
  function onOrient(e) {
    if (e.beta == null || e.gamma == null) return;
    const rad = Math.PI / 180, b = e.beta * rad, g = e.gamma * rad;
    const ux = -Math.sin(g) * Math.cos(b), uy = Math.sin(b);
    const so = screen.orientation;
    const ang = (((so ? so.angle : window.orientation) || 0) % 360 + 360) % 360;
    const [sx, sy] = ang === 90 ? [-uy, ux] : ang === 180 ? [-ux, -uy] : ang === 270 ? [uy, -ux] : [ux, uy];
    const deg = (v) => Math.asin(clamp(v, -1, 1)) / rad;
    const right = deg(-sx), top = deg(sy);

    const now = performance.now(), dt = (now - tilt.last) / 1000;
    tilt.last = now;
    if (!tilt.base || dt > 1.5) {
      tilt.base = { right, top }; // primeira leitura ou volta à aba: começa de frente
    } else {
      const k = 1 - Math.exp(-dt / TILT_TAU);
      tilt.base.right += (right - tilt.base.right) * k;
      tilt.base.top += (top - tilt.base.top) * k;
    }
    const dead = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - TILT_DEAD);
    tilt.ty = W_YAW * sat(dead(right - tilt.base.right) / TILT_RANGE.x); // borda direita desce → vira para a direita
    tilt.tx = W_PITCH * sat(dead(tilt.base.top - top) / TILT_RANGE.y);  // topo desce → vira para cima
    tilt.active = true;
    // o sensor manda leituras o tempo todo: só acorda o loop se o alvo mudou de fato
    if (Math.abs(tilt.ty - tilt.wy) + Math.abs(tilt.tx - tilt.wx) > 0.03) {
      tilt.wy = tilt.ty; tilt.wx = tilt.tx;
      wake();
    }
  }

  function startTilt() {
    window.addEventListener('deviceorientation', onOrient, { passive: true });
    // girou a tela (em pé ↔ deitada): os eixos mudam, então o repouso recomeça
    const reset = () => { tilt.base = null; };
    screen.orientation?.addEventListener('change', reset);
    window.addEventListener('orientationchange', reset);
  }

  if (!REDUCED && (GRAVITY || FOLLOW || SHINE || WHOLE_GRAVITY)) {
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) release(); });
    window.addEventListener('blur', release);

    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      if (inView) wake();
    }).observe(root);

    // celular/tablet: o giro segue a inclinação do aparelho
    const DOE = window.DeviceOrientationEvent;
    if (TILT && WHOLE_GRAVITY && DOE && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
      startTilt(); // no Android as leituras já chegam
      if (typeof DOE.requestPermission === 'function') {
        // iPhone/iPad: o Safari só libera o sensor a partir de um toque, e
        // pergunta uma vez. Se as leituras já chegam (Android, onde o Chrome
        // também tem requestPermission), não pergunta nada; toques em links e
        // botões também seguem sem a pergunta.
        let asking = false;
        const done = () => {
          document.removeEventListener('touchend', ask);
          document.removeEventListener('click', ask);
        };
        const ask = (e) => {
          if (tilt.active) return done();
          if (asking || (e.target.closest && e.target.closest('a, button, input, select, textarea, label, summary'))) return;
          asking = true;
          DOE.requestPermission().then(done, () => { asking = false; }); // não valeu como toque (ex.: fim de rolagem): tenta no próximo
        };
        document.addEventListener('touchend', ask, { passive: true });
        document.addEventListener('click', ask);
      }
    }

    // Intro: as letras caem e quicam no chão; a peça rosa encaixa depois
    const t0 = performance.now() / 1000 + 0.25;
    if (GRAVITY) bodies.forEach((b, i) => {
      b.visible = false;
      b.start = t0 + i * 0.075;
      b.y = -34 - i * 2.5;
      b.vy = 0;
      b.r = (i % 2 ? 1 : -1) * 5;
      b.airborne = true;
      b.py = -16;
    });
  }

  renderAll();
  wake();
})();
