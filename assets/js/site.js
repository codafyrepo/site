/* CodaFy — comportamentos leves compartilhados entre as páginas */
(() => {
  const header = document.querySelector('[data-header]');

  // Header ganha fundo ao rolar
  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Menu do celular: o botão abre/fecha o painel com os links
  const menuBtn = header?.querySelector('.menu-btn');
  if (menuBtn) {
    const setMenu = (open) => {
      header.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', () => setMenu(!header.classList.contains('menu-open')));
    header.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    document.addEventListener('click', (e) => { if (!header.contains(e.target)) setMenu(false); });
    window.matchMedia('(min-width: 761px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }

  // Entrada suave dos blocos
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('is-in'));
  }

  // Blog: filtro por categoria (botões [data-filter], cartões [data-cat])
  const filters = document.querySelectorAll('[data-filter]');
  filters.forEach((btn) => btn.addEventListener('click', () => {
    const cat = btn.dataset.filter;
    filters.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    document.querySelectorAll('[data-cat]').forEach((card) => {
      card.hidden = cat !== 'all' && card.dataset.cat !== cat;
      if (!card.hidden) card.classList.add('is-in');
    });
  }));

  // Posts: clicar num print abre a imagem ampliada num modal, crescendo a partir do lugar dela no texto.
  // Sem JavaScript, o link abre a imagem; com Ctrl ou Cmd, abre em outra aba, como qualquer link.
  const shots = document.querySelectorAll('.prose figure a[href]');
  if (shots.length && window.HTMLDialogElement) {
    const dlg = document.createElement('dialog');
    dlg.className = 'zoom';
    dlg.innerHTML = '<button type="button" class="zoom-close"><span aria-hidden="true">&times;</span></button><figure><img alt=""><figcaption></figcaption></figure>';
    document.body.append(dlg);
    const big = dlg.querySelector('img');
    const cap = dlg.querySelector('figcaption');
    const btn = dlg.querySelector('.zoom-close');
    const closeLabel = { pt: 'Fechar', en: 'Close', es: 'Cerrar' };
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let thumb = null;
    let closing = false;

    // transform que põe a imagem grande exatamente em cima da miniatura
    const overThumb = () => {
      const a = thumb.getBoundingClientRect();
      const b = big.getBoundingClientRect();
      return `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})`;
    };

    const open = (link) => {
      thumb = link.querySelector('img');
      const w = +thumb.getAttribute('width') || thumb.naturalWidth;
      const h = +thumb.getAttribute('height') || thumb.naturalHeight;
      // até 1,5x o tamanho original, sem passar da tela
      const s = Math.min(1.5, (window.innerWidth - 48) / w, (window.innerHeight - 150) / h);
      big.width = Math.round(w * s);
      big.height = Math.round(h * s);
      big.src = link.href;
      big.alt = thumb.alt;
      cap.textContent = link.closest('figure').querySelector('figcaption')?.textContent || '';
      btn.setAttribute('aria-label', closeLabel[document.documentElement.lang.slice(0, 2)] || closeLabel.pt);
      dlg.showModal();
      if (!calm.matches) {
        big.style.transition = 'none';
        big.style.transform = overThumb();
        big.getBoundingClientRect(); // aplica a posição inicial antes de animar
        big.style.transition = '';
      }
      thumb.style.visibility = 'hidden';
      requestAnimationFrame(() => { big.style.transform = ''; dlg.classList.add('is-open'); });
    };

    const close = () => {
      if (closing || !dlg.open) return;
      closing = true;
      dlg.classList.remove('is-open');
      const done = () => { if (closing && dlg.open) dlg.close(); };
      if (calm.matches) { done(); return; }
      big.style.transform = overThumb();
      big.addEventListener('transitionend', done, { once: true });
      setTimeout(done, 450); // se a transição não disparar
    };

    // vale também quando o navegador fecha o modal sozinho (Esc repetido, por exemplo)
    dlg.addEventListener('close', () => {
      closing = false;
      dlg.classList.remove('is-open');
      big.style.transform = '';
      if (thumb) thumb.style.visibility = '';
    });

    shots.forEach((link) => link.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      open(link);
    }));
    dlg.addEventListener('click', close);
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    window.addEventListener('scroll', close, { passive: true });
    window.addEventListener('resize', close);
  }

})();
