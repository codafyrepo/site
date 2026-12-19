/*
 * CodaFy — tema claro / escuro
 * ------------------------------------------------------------
 * - Carregado no <head>, sem defer e antes do i18n.js: põe data-theme no <html> antes
 *   da primeira pintura, para a página não piscar no tema errado.
 * - Sem escolha salva, segue o sistema (prefers-color-scheme) e acompanha se ele mudar.
 * - O botão [data-theme-toggle] do topo alterna o tema e salva a escolha no navegador
 *   (localStorage). Diferente do idioma, que só depende do endereço (?l=en).
 * - Páginas sem este script (o currículo em assets/pdf/, as capas do _scripts/gerar-capas.py)
 *   ficam no claro: o CSS do escuro depende de html[data-theme="dark"].
 * - Capas do blog: o desenho é um SVG no CSS com as cores escritas nele. No escuro, o
 *   grafite e o fundo dos recortes trocam pelas cores --cover-ink e --cover-art do CSS.
 */
(() => {
  const KEY = 'codafy-theme';
  const COLOR = { light: '#F3F2F5', dark: '#141414' }; // meta theme-color (barra do navegador no celular)
  const root = document.documentElement;
  const mq = window.matchMedia('(prefers-color-scheme: dark)');

  // localStorage pode falhar (file://, modo privado restrito): aí o tema só segue o sistema
  const saved = () => {
    try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : null; } catch (e) { return null; }
  };
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* sem persistência */ } };

  const SVG_INK = /(%23|#)3D4046/gi; // grafite do desenho
  const SVG_ART = /(%23|#)E9E8EC/gi; // fundo da capa, usado nos recortes do desenho
  const recolorCovers = () => {
    const covers = document.querySelectorAll('.cover');
    if (!covers.length) return;
    const dark = root.dataset.theme === 'dark';
    const css = getComputedStyle(root);
    const ink = css.getPropertyValue('--cover-ink').trim().replace('#', '');
    const art = css.getPropertyValue('--cover-art').trim().replace('#', '');
    covers.forEach((el) => {
      el.style.backgroundImage = '';
      if (!dark || !ink || !art) return;
      const img = getComputedStyle(el).backgroundImage;
      if (!img.includes('svg')) return;
      el.style.backgroundImage = img.replace(SVG_INK, `$1${ink}`).replace(SVG_ART, `$1${art}`);
    });
  };

  const sync = () => {
    const dark = root.dataset.theme === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(dark)));
    recolorCovers();
  };

  const apply = (theme, animate) => {
    // sem transição na troca: cada elemento mudaria de cor num tempo diferente
    if (animate) root.classList.add('theme-switching');
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', COLOR[theme]);
    if (document.readyState !== 'loading') sync();
    if (animate) requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
  };

  apply(saved() || (mq.matches ? 'dark' : 'light'), false);
  document.addEventListener('DOMContentLoaded', sync);

  document.addEventListener('click', (e) => {
    if (!e.target.closest || !e.target.closest('[data-theme-toggle]')) return;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    save(next);
    apply(next, true);
  });

  // o sistema mudou de tema e não há escolha salva; ou a escolha mudou em outra aba
  const onSystem = () => { if (!saved()) apply(mq.matches ? 'dark' : 'light', true); };
  if (mq.addEventListener) mq.addEventListener('change', onSystem); else if (mq.addListener) mq.addListener(onSystem);
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) apply(saved() || (mq.matches ? 'dark' : 'light'), true);
  });
})();
