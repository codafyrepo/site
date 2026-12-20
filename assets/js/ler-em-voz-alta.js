/*
 * CodaFy — duplo toque lê o parágrafo em voz alta, com uma barra de controle (só nas páginas de releases/)
 * ------------------------------------------------------------
 * - O selecao-paragrafo.js, depois de selecionar o parágrafo no duplo toque, dispara no document
 *   o evento 'paragrafo-selecionado' (detail.el = o elemento). Este arquivo escuta esse evento e
 *   lê o texto do elemento com a Web Speech API (speechSynthesis).
 * - O evento sai de dentro do toque (pointerup ou touchend), e o speak() é chamado ali mesmo, sem
 *   espera: fica no gesto do usuário, como o navegador exige. Os botões da barra também falam
 *   dentro do próprio clique.
 * - Só no toque: o evento só existe no duplo toque do dedo. Mouse e caneta não leem nada. A barra
 *   e o CSS dela só entram na página na primeira leitura: no computador, nada muda.
 * - Idioma da voz: o lang da página na hora do toque (pt-BR, en ou es; o i18n.js troca). A voz é uma
 *   desse idioma (pt-BR primeiro, no português); sem ela, o navegador escolhe pelo idioma. As vozes
 *   podem chegar depois do carregamento (voiceschanged).
 * - O texto vai em frases curtas, de até MAX caracteres, todas para a fila de uma vez: a fala não
 *   trava e cada trecho dura menos que os 15 s depois dos quais o Chrome corta a voz.
 * - A barra, fixa no rodapé, aparece quando a leitura começa e some quando ela termina ou é parada:
 *   - engrenagem (à esquerda): abre o menu das VELOCIDADES, com a atual marcada (aria-checked);
 *     padrão 1,5. Trocar durante a leitura cancela e fala de novo o trecho atual e os seguintes, já
 *     na velocidade nova. A escolha fica no localStorage (CHAVE); sem ela, ou com um valor fora da
 *     lista, 1,5. Se o localStorage falhar, a escolha vale só enquanto a página estiver aberta.
 *   - pausa e play (no centro): pause() e resume() não servem (no Android, pause() encerra a fala).
 *     A pausa é um cancel() que guarda o trecho atual; o play fala de novo do começo desse trecho.
 *   - X (à direita): para a leitura e esconde a barra.
 *   - O HTML e o CSS da barra ficam aqui (o <style> entra junto com ela), com as cores e as fontes
 *     do style.css, no tema claro e no escuro (html[data-theme], do theme.js). Enquanto ela
 *     aparece, o <html> tem a classe leitor-aberto, que dá espaço no fim da página para a barra não
 *     cobrir o fim do texto.
 *   - Os rótulos (aria-label) e os números do menu seguem o lang do <html>: quando o i18n.js troca
 *     o idioma, a barra troca junto.
 * - Para a leitura: novo duplo toque no mesmo elemento enquanto ele é lido ou está pausado, duplo
 *   toque em outro elemento (para e lê o novo), o X, ocultar a aba ou sair da página.
 * - Sem speechSynthesis, não faz nada (nem a barra).
 */
(() => {
  const voz = window.speechSynthesis;
  if (!voz || typeof window.SpeechSynthesisUtterance !== 'function') return;

  const MAX = 180; // caracteres por trecho, no máximo (uns 12 s de voz na velocidade 1)
  const VELOCIDADES = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5]; // rate da fala: 1 é a velocidade normal da voz
  const PADRAO = 1.5;
  const CHAVE = 'codafy-velocidade-voz'; // a velocidade escolhida, no localStorage
  const ALTURA = 64; // px da barra, sem a área segura do rodapé (safe-area-inset-bottom)
  const root = document.documentElement;

  // rótulos da barra, pelo idioma da página
  const TEXTOS = {
    pt: {
      barra: 'Leitura em voz alta', pausar: 'Pausar a leitura', continuar: 'Continuar a leitura',
      fechar: 'Parar a leitura', velocidade: 'Velocidade da leitura', titulo: 'Velocidade', padrao: 'padrão',
    },
    en: {
      barra: 'Read aloud', pausar: 'Pause reading', continuar: 'Resume reading',
      fechar: 'Stop reading', velocidade: 'Reading speed', titulo: 'Speed', padrao: 'default',
    },
    es: {
      barra: 'Lectura en voz alta', pausar: 'Pausar la lectura', continuar: 'Reanudar la lectura',
      fechar: 'Detener la lectura', velocidade: 'Velocidad de lectura', titulo: 'Velocidad', padrao: 'predeterminada',
    },
  };
  const textos = () => TEXTOS[String(root.lang || 'pt').toLowerCase().split('-')[0]] || TEXTOS.pt;

  // 1,5× no português e no espanhol, 1.5× no inglês
  const vezes = (v) => {
    let n = String(v);
    try { n = new Intl.NumberFormat(root.lang || 'pt-BR', { maximumFractionDigits: 2 }).format(v); } catch (e) { /* fica o número cru */ }
    return `${n}×`;
  };

  // localStorage pode falhar (file://, modo privado restrito): aí vale a padrão e a escolha não fica guardada
  const velocidadeSalva = () => {
    try {
      const v = Number(localStorage.getItem(CHAVE));
      return VELOCIDADES.includes(v) ? v : PADRAO;
    } catch (e) { return PADRAO; }
  };
  const salvarVelocidade = (v) => { try { localStorage.setItem(CHAVE, String(v)); } catch (e) { /* sem persistência */ } };

  let velocidade = PADRAO; // a salva entra na primeira leitura (criarBarra)
  let vozes = [];
  let leitura = null; // o que está sendo lido: { el, lang, escolhida, textos, i, falas, rodada, pausada }

  const carregarVozes = () => { vozes = voz.getVoices() || []; };
  carregarVozes();
  if (voz.addEventListener) voz.addEventListener('voiceschanged', carregarVozes);

  // a voz do idioma: a exata (pt-BR) ou outra do idioma; entre elas, a padrão do aparelho, depois a local
  const escolherVoz = (lang) => {
    if (!vozes.length) carregarVozes();
    const norm = (v) => String(v.lang || '').replace('_', '-').toLowerCase();
    const base = lang.split('-')[0];
    const doIdioma = vozes.filter((v) => norm(v).split('-')[0] === base);
    const exatas = doIdioma.filter((v) => norm(v) === lang);
    const lista = exatas.length ? exatas : doIdioma;
    return lista.find((v) => v.default) || lista.find((v) => v.localService) || lista[0] || null;
  };

  // o texto em frases; a frase longa é cortada numa pausa (vírgula, ponto e vírgula...) ou num espaço
  const trechos = (texto, lang) => {
    const limpo = texto.replace(/\s+/g, ' ').trim();
    if (!limpo) return [];
    // sem o Intl.Segmenter (navegador antigo): corta depois de . ! ? ou reticências (…), com
    // as aspas de fechar (”, ’) ou o parêntese que vierem logo depois
    const frases = window.Intl && Intl.Segmenter
      ? Array.from(new Intl.Segmenter(lang, { granularity: 'sentence' }).segment(limpo), (s) => s.segment)
      : limpo.replace(/([.!?…]["'”’)]*) /g, '$1\n').split('\n');
    const out = [];
    frases.forEach((frase) => {
      let resto = frase.trim();
      while (resto.length > MAX) {
        const pedaco = resto.slice(0, MAX + 1);
        const pausa = /[,;:)–—](?= )/g; // – e —: os travessões
        let corte = -1;
        let m;
        while ((m = pausa.exec(pedaco))) corte = m.index + 1;
        if (corte < MAX / 3) corte = pedaco.lastIndexOf(' ');
        if (corte <= 0) corte = MAX;
        out.push(resto.slice(0, corte).trim());
        resto = resto.slice(corte).trim();
      }
      if (resto) out.push(resto);
    });
    return out;
  };

  // ---- a fala ---------------------------------------------------------------------------------

  // Fala do trecho i em diante, na velocidade atual. Cada chamada abre uma rodada nova: o Chrome
  // dispara onend/onerror das falas canceladas depois do cancel(), e esses eventos não contam.
  // Tudo aqui roda dentro do toque ou do clique: o cancel() e os speak() vão juntos, sem setTimeout.
  const falarDe = (i) => {
    const atual = leitura;
    const rodada = {};
    atual.rodada = rodada;
    atual.pausada = false;
    atual.i = i;
    atual.falas = []; // guarda as falas: no Chrome, fala sem referência pode perder o onend
    if (voz.speaking || voz.pending || voz.paused) voz.cancel(); // depois da pausa, a fila já está vazia
    const valendo = () => leitura === atual && atual.rodada === rodada;
    const ultimo = atual.textos.length - 1;
    for (let k = i; k <= ultimo; k += 1) {
      const fala = new SpeechSynthesisUtterance(atual.textos[k]);
      fala.lang = atual.lang;
      fala.rate = velocidade;
      if (atual.escolhida) fala.voice = atual.escolhida;
      fala.onstart = () => { if (valendo()) atual.i = k; };
      fala.onend = fala.onerror = () => {
        if (!valendo()) return;
        if (k === ultimo) terminar(); else atual.i = k + 1;
      };
      atual.falas.push(fala);
    }
    atual.falas.forEach((fala) => voz.speak(fala));
    if (voz.paused) voz.resume(); // a fila pode ter ficado pausada de antes
    atualizar();
  };

  // a pausa é um cancel(): guarda o trecho atual (leitura.i) para o play
  const pausar = () => {
    if (!leitura || leitura.pausada) return;
    leitura.pausada = true;
    leitura.rodada = null; // os eventos da fala cancelada não mexem no trecho guardado
    voz.cancel();
    atualizar();
  };

  const continuar = () => {
    if (leitura && leitura.pausada) falarDe(Math.min(leitura.i, leitura.textos.length - 1));
  };

  // a leitura acabou sozinha (fim do último trecho)
  const terminar = () => {
    leitura = null;
    esconderBarra();
  };

  const parar = () => {
    const havia = leitura;
    leitura = null;
    esconderBarra();
    if (havia || voz.speaking || voz.pending) voz.cancel();
  };

  const ler = (el) => {
    const lang = root.lang || 'pt-BR';
    const lista = trechos(el.innerText || el.textContent || '', lang);
    if (!lista.length) { parar(); return; }
    criarBarra();
    leitura = { el, lang, escolhida: escolherVoz(lang.toLowerCase()), textos: lista, i: 0, falas: [], rodada: null, pausada: false };
    falarDe(0); // o cancel() de lá também para o que estava sendo lido
    mostrarBarra();
  };

  const escolherVelocidade = (v) => {
    if (!VELOCIDADES.includes(v)) return;
    const mudou = v !== velocidade;
    velocidade = v;
    salvarVelocidade(v);
    if (mudou && leitura && !leitura.pausada) falarDe(leitura.i); // o trecho atual de novo, na velocidade nova
    else atualizar();
  };

  // ---- a barra --------------------------------------------------------------------------------

  const ICONE = {
    // engrenagem de 8 dentes, com o furo no meio
    engrenagem: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.34 4.79L10.61 2.1A10 10 0 0 1 13.39 2.1'
      + 'L13.66 4.79A7.4 7.4 0 0 1 15.92 5.72L18.02 4.01A10 10 0 0 1 19.99 5.98L18.28 8.08A7.4 7.4 0 0 1 19.21 10.34'
      + 'L21.9 10.61A10 10 0 0 1 21.9 13.39L19.21 13.66A7.4 7.4 0 0 1 18.28 15.92L19.99 18.02A10 10 0 0 1 18.02 19.99'
      + 'L15.92 18.28A7.4 7.4 0 0 1 13.66 19.21L13.39 21.9A10 10 0 0 1 10.61 21.9L10.34 19.21A7.4 7.4 0 0 1 8.08 18.28'
      + 'L5.98 19.99A10 10 0 0 1 4.01 18.02L5.72 15.92A7.4 7.4 0 0 1 4.79 13.66L2.1 13.39A10 10 0 0 1 2.1 10.61'
      + 'L4.79 10.34A7.4 7.4 0 0 1 5.72 8.08L4.01 5.98A10 10 0 0 1 5.98 4.01L8.08 5.72A7.4 7.4 0 0 1 10.34 4.79Z"/>'
      + '<circle cx="12" cy="12" r="3"/></svg>',
    pausa: '<svg class="leitor-i-pausa" viewBox="0 0 24 24" aria-hidden="true">'
      + '<rect x="6.8" y="5.5" width="3.6" height="13" rx="1.1"/><rect x="13.6" y="5.5" width="3.6" height="13" rx="1.1"/></svg>',
    play: '<svg class="leitor-i-play" viewBox="0 0 24 24" aria-hidden="true">'
      + '<path d="M8.6 6.3v11.4a1 1 0 0 0 1.53.85l9.1-5.7a1 1 0 0 0 0-1.7l-9.1-5.7A1 1 0 0 0 8.6 6.3Z"/></svg>',
    fechar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
  };

  // Escuro também no tema claro (como a barra do leitor do Chrome): o grafite do site, com ícones
  // claros. No tema escuro, o fundo fica um tom acima da página, com a linha do site por cima.
  const CSS = `
.leitor {
  --leitor-fundo: var(--charcoal); --leitor-tinta: var(--on-ink); --leitor-veu: rgba(255, 255, 255, .1);
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 45;
  padding: 0 12px env(safe-area-inset-bottom, 0px);
  background: var(--leitor-fundo); color: var(--leitor-tinta);
  border-radius: var(--radius) var(--radius) 0 0;
  box-shadow: 0 -10px 30px -14px rgba(var(--shade-rgb), .45);
  font-family: var(--f-body);
  animation: leitor-sobe .24s var(--ease);
}
.leitor[hidden] { display: none; }
html[data-theme="dark"] .leitor {
  --leitor-fundo: var(--bg-hi); --leitor-tinta: var(--ink);
  box-shadow: 0 -1px 0 var(--line-2), 0 -10px 30px -14px rgba(var(--shade-rgb), .6);
}
.leitor-in {
  width: min(560px, 100%); height: ${ALTURA}px; margin-inline: auto;
  display: grid; grid-template-columns: 1fr auto 1fr; align-items: center;
}
.leitor-vel { position: relative; justify-self: start; }
.leitor-btn {
  display: grid; place-items: center; width: 48px; height: 48px; padding: 0;
  border: 0; border-radius: 50%; background: transparent; color: inherit; cursor: pointer;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
  transition: background .2s var(--ease), opacity .2s var(--ease);
}
.leitor-btn:active, .leitor-btn[aria-expanded="true"] { background: var(--leitor-veu); }
.leitor-btn:focus-visible { outline-color: var(--pink-2); border-radius: 50%; }
.leitor-btn svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.leitor-fechar { justify-self: end; }
.leitor-play { width: 52px; height: 52px; background: var(--leitor-tinta); color: var(--leitor-fundo); }
.leitor-play:active { background: var(--leitor-tinta); opacity: .88; }
.leitor-play svg { width: 24px; height: 24px; fill: currentColor; stroke: none; }
.leitor-play .leitor-i-play, .leitor.is-pausado .leitor-play .leitor-i-pausa { display: none; }
.leitor.is-pausado .leitor-play .leitor-i-play { display: block; }

.leitor-pop {
  position: absolute; left: 0; bottom: calc(100% + 12px); min-width: 196px;
  max-height: calc(100vh - ${ALTURA + 32}px); max-height: calc(100dvh - ${ALTURA + 32}px); overflow-y: auto; padding: 6px;
  background: var(--surface); color: var(--ink); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 18px 40px -18px rgba(var(--shade-rgb), .35);
  animation: leitor-pop .18s var(--ease);
}
.leitor-pop[hidden] { display: none; }
html[data-theme="dark"] .leitor-pop { border-color: var(--line-2); }
.leitor-tit {
  margin: 0; padding: 8px 12px 6px;
  font-family: var(--f-mono); font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--ink-3);
}
.leitor-lista { display: grid; gap: 2px; margin: 0; padding: 0; list-style: none; }
.leitor-lista button {
  display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 0 12px;
  border: 0; border-radius: 9px; background: transparent; cursor: pointer; text-align: left;
  font: 500 15px/1.2 var(--f-body); font-variant-numeric: tabular-nums; color: var(--ink-2);
  touch-action: manipulation; -webkit-tap-highlight-color: transparent;
}
.leitor-lista button:active, .leitor-lista button:focus-visible { background: rgba(var(--ink-rgb), .05); color: var(--ink); outline: none; }
.leitor-lista button[aria-checked="true"] { color: var(--ink); }
.leitor-lista button[aria-checked="true"]::after { content: ""; margin-left: auto; width: 8px; height: 2px; border-radius: 1px; background: var(--pink); }
.leitor-padrao { font-family: var(--f-mono); font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--ink-3); }

/* o hover só com mouse: no toque, ele ficaria preso no botão depois do toque */
@media (hover: hover) {
  .leitor-btn:hover { background: var(--leitor-veu); }
  .leitor-play:hover { background: var(--leitor-tinta); opacity: .88; }
  .leitor-lista button:hover { background: rgba(var(--ink-rgb), .05); color: var(--ink); }
}

html.leitor-aberto { scroll-padding-bottom: calc(${ALTURA}px + env(safe-area-inset-bottom, 0px)); }
html.leitor-aberto body { padding-bottom: calc(${ALTURA}px + env(safe-area-inset-bottom, 0px)); }

@keyframes leitor-sobe { from { transform: translateY(100%); } }
@keyframes leitor-pop { from { opacity: 0; transform: translateY(4px); } }
@media (prefers-reduced-motion: reduce) {
  .leitor, .leitor-pop { animation: none; }
  .leitor-btn { transition: none; }
}
@media print {
  .leitor { display: none !important; }
  html.leitor-aberto body { padding-bottom: 0; }
}
`;

  let barra = null; // criada na primeira leitura
  let vel; // a engrenagem e o menu
  let btnVel;
  let btnPlay;
  let btnFechar;
  let pop;
  let tit;
  let itens = [];

  // o estado: play ou pausa, a velocidade marcada e os rótulos que dependem dela
  const atualizar = () => {
    if (!barra) return;
    const t = textos();
    const pausado = !!(leitura && leitura.pausada);
    barra.classList.toggle('is-pausado', pausado);
    btnPlay.setAttribute('aria-label', pausado ? t.continuar : t.pausar);
    btnVel.setAttribute('aria-label', `${t.velocidade}: ${vezes(velocidade)}`);
    itens.forEach((b) => b.setAttribute('aria-checked', String(Number(b.dataset.velocidade) === velocidade)));
  };

  // os textos no idioma da página (de novo a cada troca de idioma)
  const rotular = () => {
    if (!barra) return;
    const t = textos();
    barra.setAttribute('aria-label', t.barra);
    btnFechar.setAttribute('aria-label', t.fechar);
    tit.textContent = t.titulo;
    itens.forEach((b) => {
      b.querySelector('.leitor-num').textContent = vezes(Number(b.dataset.velocidade));
      const padrao = b.querySelector('.leitor-padrao');
      if (padrao) padrao.textContent = t.padrao;
    });
    atualizar();
  };

  const abrirMenu = (comTeclado) => {
    pop.hidden = false;
    btnVel.setAttribute('aria-expanded', 'true');
    if (comTeclado) (itens.find((b) => b.getAttribute('aria-checked') === 'true') || itens[0]).focus();
  };
  const fecharMenu = (focarBotao) => {
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    btnVel.setAttribute('aria-expanded', 'false');
    if (focarBotao) btnVel.focus();
  };

  const mostrarBarra = () => {
    if (!barra) return;
    atualizar();
    if (!barra.hidden) return;
    barra.hidden = false;
    root.classList.add('leitor-aberto');
  };
  const esconderBarra = () => {
    if (!barra || barra.hidden) return;
    fecharMenu(false);
    barra.hidden = true;
    root.classList.remove('leitor-aberto');
  };

  function criarBarra() {
    if (barra) return;
    velocidade = velocidadeSalva();

    const estilo = document.createElement('style');
    estilo.textContent = CSS;
    document.head.appendChild(estilo);

    const opcoes = VELOCIDADES.map((v) => '<li role="none"><button type="button" role="menuitemradio" aria-checked="false" '
      + `data-velocidade="${v}"><span class="leitor-num"></span>${v === PADRAO ? '<span class="leitor-padrao"></span>' : ''}</button></li>`).join('');
    barra = document.createElement('div');
    barra.className = 'leitor';
    barra.setAttribute('role', 'region');
    barra.hidden = true;
    barra.innerHTML = '<div class="leitor-in">'
      + '<div class="leitor-vel">'
      + `<button type="button" class="leitor-btn" aria-haspopup="menu" aria-expanded="false" aria-controls="leitor-menu">${ICONE.engrenagem}</button>`
      + '<div class="leitor-pop" hidden><p class="leitor-tit" id="leitor-tit"></p>'
      + `<ul class="leitor-lista" id="leitor-menu" role="menu" aria-labelledby="leitor-tit">${opcoes}</ul></div>`
      + '</div>'
      + `<button type="button" class="leitor-btn leitor-play">${ICONE.pausa}${ICONE.play}</button>`
      + `<button type="button" class="leitor-btn leitor-fechar">${ICONE.fechar}</button>`
      + '</div>';
    document.body.appendChild(barra);

    vel = barra.querySelector('.leitor-vel');
    btnVel = vel.querySelector('.leitor-btn');
    pop = vel.querySelector('.leitor-pop');
    tit = pop.querySelector('.leitor-tit');
    itens = [...pop.querySelectorAll('[data-velocidade]')];
    btnPlay = barra.querySelector('.leitor-play');
    btnFechar = barra.querySelector('.leitor-fechar');
    rotular();
    if (window.MutationObserver) new MutationObserver(rotular).observe(root, { attributes: true, attributeFilter: ['lang'] });

    btnPlay.addEventListener('click', () => {
      if (!leitura) { parar(); return; }
      if (leitura.pausada) continuar(); else pausar();
    });
    btnFechar.addEventListener('click', parar);

    // o menu: abre na engrenagem, fecha ao escolher, ao tocar fora, com Esc ou com Tab
    btnVel.addEventListener('click', (e) => (pop.hidden ? abrirMenu(e.detail === 0) : fecharMenu(false)));
    btnVel.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abrirMenu(true); }
    });
    pop.addEventListener('click', (e) => {
      const b = e.target.closest('[data-velocidade]');
      if (!b) return;
      escolherVelocidade(Number(b.dataset.velocidade));
      fecharMenu(e.detail === 0);
    });
    pop.addEventListener('keydown', (e) => {
      const i = itens.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); itens[(i + 1) % itens.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); itens[(i - 1 + itens.length) % itens.length].focus(); }
      else if (e.key === 'Tab') fecharMenu(false);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharMenu(vel.contains(document.activeElement)); });
    document.addEventListener('click', (e) => { if (!vel.contains(e.target)) fecharMenu(false); });
  }

  // ---- os gatilhos ----------------------------------------------------------------------------

  document.addEventListener('paragrafo-selecionado', (e) => {
    const el = e.detail && e.detail.el;
    if (!el) return;
    // de novo no elemento que está sendo lido (ou pausado): só para
    if (leitura && leitura.el === el && (leitura.pausada || voz.speaking || voz.pending)) { parar(); return; }
    ler(el);
  });

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') parar(); });
  window.addEventListener('pagehide', parar);
})();
