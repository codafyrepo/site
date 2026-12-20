/*
 * CodaFy — duplo toque lê o parágrafo em voz alta (só nas páginas de releases/)
 * ------------------------------------------------------------
 * - O selecao-paragrafo.js, depois de selecionar o parágrafo no duplo toque, dispara no document
 *   o evento 'paragrafo-selecionado' (detail.el = o elemento). Este arquivo escuta esse evento e
 *   lê o texto do elemento com a Web Speech API (speechSynthesis).
 * - O evento sai de dentro do toque (pointerup ou touchend), e o speak() é chamado ali mesmo, sem
 *   espera: fica no gesto do usuário, como o navegador exige.
 * - Só no toque: o evento só existe no duplo toque do dedo. Mouse e caneta não leem nada.
 * - Idioma: o lang da página na hora do toque (pt-BR, en ou es; o i18n.js troca). A voz é uma
 *   desse idioma (pt-BR primeiro, no português); sem ela, o navegador escolhe pelo idioma. As vozes
 *   podem chegar depois do carregamento (voiceschanged).
 * - O texto vai em frases curtas, de até MAX caracteres, todas para a fila no mesmo toque: a fala
 *   não trava e cada trecho dura menos que os 15 s depois dos quais o Chrome corta a voz. Pausar e
 *   retomar não serve aqui: no Android, pause() encerra a fala.
 * - Para a leitura: novo duplo toque no mesmo elemento enquanto ele é lido, duplo toque em outro
 *   elemento (para e lê o novo), ocultar a aba ou sair da página.
 * - Sem speechSynthesis, não faz nada.
 */
(() => {
  const voz = window.speechSynthesis;
  if (!voz || typeof window.SpeechSynthesisUtterance !== 'function') return;

  const MAX = 180; // caracteres por trecho, no máximo (uns 12 s de voz)

  let vozes = [];
  let leitura = null; // o que está sendo lido: { el, falas }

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
    // sem o Intl.Segmenter (navegador antigo): corta depois de . ! ? ou reticências (\u2026), com
    // as aspas de fechar (\u201D, \u2019) ou o parêntese que vierem logo depois
    const frases = window.Intl && Intl.Segmenter
      ? Array.from(new Intl.Segmenter(lang, { granularity: 'sentence' }).segment(limpo), (s) => s.segment)
      : limpo.replace(/([.!?\u2026]["'\u201D\u2019)]*) /g, '$1\n').split('\n');
    const out = [];
    frases.forEach((frase) => {
      let resto = frase.trim();
      while (resto.length > MAX) {
        const pedaco = resto.slice(0, MAX + 1);
        const pausa = /[,;:)\u2013\u2014](?= )/g; // \u2013 e \u2014: os travessões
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

  const parar = () => {
    if (!leitura && !voz.speaking && !voz.pending) return;
    leitura = null;
    voz.cancel();
  };

  // tudo aqui roda dentro do toque: o cancel() e os speak() vão juntos, sem setTimeout
  const ler = (el) => {
    const lang = document.documentElement.lang || 'pt-BR';
    const textos = trechos(el.innerText || el.textContent || '', lang);
    parar();
    if (!textos.length) return;
    const escolhida = escolherVoz(lang.toLowerCase());
    const atual = { el, falas: [] }; // guarda as falas: no Chrome, fala sem referência pode perder o onend
    textos.forEach((t, i) => {
      const fala = new SpeechSynthesisUtterance(t);
      fala.lang = lang;
      if (escolhida) fala.voice = escolhida;
      if (i === textos.length - 1) fala.onend = fala.onerror = () => { if (leitura === atual) leitura = null; };
      atual.falas.push(fala);
    });
    leitura = atual;
    atual.falas.forEach((fala) => voz.speak(fala));
    if (voz.paused) voz.resume(); // a fila pode ter ficado pausada de antes
  };

  document.addEventListener('paragrafo-selecionado', (e) => {
    const el = e.detail && e.detail.el;
    if (!el) return;
    // de novo no elemento que está sendo lido: só para
    if (leitura && leitura.el === el && (voz.speaking || voz.pending)) { parar(); return; }
    ler(el);
  });

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') parar(); });
  window.addEventListener('pagehide', parar);
})();
