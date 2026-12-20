/*
 * CodaFy — duplo toque seleciona o parágrafo
 * ------------------------------------------------------------
 * - Em tela de toque, dois toques rápidos num parágrafo do texto selecionam o parágrafo
 *   inteiro, e não uma palavra. Vale para p, li, blockquote e h1 a h4 dentro do <main>.
 * - Só o toque do dedo (pointerType "touch"). Mouse e caneta não mudam: o duplo clique
 *   continua selecionando a palavra.
 * - Ficam de fora, com a seleção normal: pre e code e o que estiver dentro deles, links (o
 *   toque segue o link), botões e campos, figuras, imagens e legendas, o balão .tip, o que
 *   for editável e o topo do site.
 * - O segundo toque vale se começar até 300 ms depois do primeiro, a até 25 px dele e no
 *   mesmo elemento. Só conta toque curto e parado: arrastar e o toque longo seguem como sempre.
 * - O style.css põe touch-action: manipulation nesses textos, para o duplo toque não dar zoom.
 * - Depois de selecionar, dispara no document o evento 'paragrafo-selecionado' (detail.el = o
 *   elemento), ainda dentro do toque. Quem usa: o ler-em-voz-alta.js, só nas páginas de releases/.
 */
(() => {
  const BLOCO = 'p, li, blockquote, h1, h2, h3, h4';
  const FORA = 'pre, code, a, button, input, textarea, select, label, summary, [role="button"], '
    + 'figure, img, svg, video, .fig-legenda, .tip, nav, .site-header';
  const INTERVALO = 300; // ms entre o fim do primeiro toque e o começo do segundo
  const RAIO = 25;       // px entre os dois toques
  const TOQUE = 300;     // ms com o dedo na tela, no máximo (o toque longo não conta)
  const PARADO = 12;     // px de movimento do dedo, no máximo (arrastar não conta)
  const GUARDA = 450;    // ms em que a seleção volta a ser o parágrafo, se o navegador a trocar

  let anterior = null;   // o último toque curto: { el, x, y, t }
  let atual = null;      // o dedo na tela: { id, el, x, y, t, duplo }
  let guarda = null;     // { el, ate, tam, vezes }

  // o parágrafo do texto que recebeu o toque, ou null se o toque foi fora do escopo
  const bloco = (no) => {
    const el = no && (no.nodeType === 1 ? no : no.parentElement);
    if (!el || !el.closest || el.closest(FORA) || el.isContentEditable) return null;
    const b = el.closest(BLOCO);
    return b && b.closest('main') ? b : null;
  };

  const selecionar = (el) => {
    const sel = window.getSelection();
    if (!sel) return;
    const r = document.createRange();
    r.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(r);
  };

  // Se o navegador puser a seleção da palavra logo depois, a seleção encolhe: volta a ser o
  // parágrafo. Só por um instante e no máximo 3 vezes, para não brigar com quem ajusta à mão.
  const refazer = () => {
    if (!guarda) return;
    if (performance.now() > guarda.ate || guarda.vezes >= 3) { guarda = null; return; }
    const sel = window.getSelection();
    if (sel && sel.rangeCount && sel.toString().length >= guarda.tam) return;
    guarda.vezes += 1;
    selecionar(guarda.el);
  };

  const duploToque = (el) => {
    selecionar(el);
    const sel = window.getSelection();
    guarda = { el, ate: performance.now() + GUARDA, tam: sel ? sel.toString().length : 0, vezes: 0 };
    setTimeout(refazer, 0);
    requestAnimationFrame(() => requestAnimationFrame(refazer));
    document.dispatchEvent(new CustomEvent('paragrafo-selecionado', { detail: { el } }));
  };

  document.addEventListener('selectionchange', refazer);
  document.addEventListener('dblclick', refazer);

  // começo do toque: diz se é o segundo de um duplo toque
  const comeco = (id, alvo, x, y) => {
    guarda = null;
    const el = bloco(alvo);
    const agora = performance.now();
    const duplo = !!(el && anterior && anterior.el === el && agora - anterior.t <= INTERVALO
      && Math.hypot(x - anterior.x, y - anterior.y) <= RAIO);
    atual = { id, el, x, y, t: agora, duplo };
    return duplo;
  };

  // fim do toque: diz se selecionou o parágrafo
  const fim = (id, x, y) => {
    if (!atual || atual.id !== id) return false;
    const toque = atual;
    const agora = performance.now();
    atual = null;
    const curto = agora - toque.t <= TOQUE && Math.hypot(x - toque.x, y - toque.y) <= PARADO;
    if (!curto || !toque.el) { anterior = null; return false; }
    if (toque.duplo) { anterior = null; duploToque(toque.el); return true; }
    anterior = { el: toque.el, x: toque.x, y: toque.y, t: agora };
    return false;
  };

  const cancelar = () => { atual = null; anterior = null; };

  if (window.PointerEvent) {
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      if (!e.isPrimary) { cancelar(); return; } // segundo dedo (pinça): não é duplo toque
      // no segundo toque, sem os eventos de mouse do toque: o navegador não seleciona a palavra
      if (comeco(e.pointerId, e.target, e.clientX, e.clientY)) e.preventDefault();
    });
    document.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') fim(e.pointerId, e.clientX, e.clientY);
    });
    document.addEventListener('pointercancel', (e) => { if (e.pointerType === 'touch') cancelar(); });
  } else if ('ontouchstart' in window) {
    // navegador sem pointer events (iOS antes do 13): o mesmo com touchstart e touchend
    document.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { cancelar(); return; }
      const t = e.changedTouches[0];
      comeco(t.identifier, e.target, t.clientX, t.clientY);
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0];
      if (t && fim(t.identifier, t.clientX, t.clientY)) e.preventDefault(); // sem o clique e a seleção da palavra
    });
    document.addEventListener('touchcancel', cancelar, { passive: true });
  }
})();
