/*
 * CodaFy — idiomas (português, inglês e espanhol)
 * ------------------------------------------------------------
 * - O português fica no próprio HTML; aqui estão só o inglês e o espanhol.
 * - Marque um elemento com data-i18n="chave" para trocar o conteúdo, e com
 *   data-i18n-attr="atributo:chave;outro:chave" para trocar atributos.
 *   Chave ausente no idioma = mantém o texto em português.
 * - Datas (<time datetime>) são formatadas no idioma escolhido.
 * - O idioma vem só do endereço: ?l=en (inglês) ou ?l=sp (espanhol). Sem o
 *   parâmetro, ou com outro valor, português. Os links internos ganham o mesmo
 *   ?l=, para o idioma continuar de página em página.
 * - A tradução acontece só no navegador. O Google e as prévias de link (LinkedIn,
 *   WhatsApp) leem o HTML sem rodar script e veem sempre o português.
 * - Este arquivo é carregado no <head> (sem defer) para a página não piscar
 *   em português antes de trocar.
 */
(() => {
  const HTML_LANG = { pt: 'pt-BR', en: 'en', es: 'es' };
  const PARAM = 'l';                           // ?l=en ou ?l=sp no endereço
  const FROM_PARAM = { en: 'en', sp: 'es' };   // valor no endereço → idioma
  const TO_PARAM = { en: 'en', es: 'sp' };     // idioma → valor no endereço
  const root = document.documentElement;

  const T = {
    en: {
      'ui.nav': 'Main',
      'ui.lang': 'Language',
      'ui.menu': 'Open menu',
      'ui.theme': 'Dark mode',
      'ui.avatar': 'Photo of Jean Martins',
      'art.sum': 'Summary',
      'art.sum.tip': '“Too Long; Didn’t Read”: the summary for readers in a hurry.',
      'nav.home': 'Home',
      'nav.about': 'About',

      'home.sub': 'Sharing Information About Databricks, Data Engineering and Artificial Intelligence.',
      'home.desc': 'Sharing information about Databricks, data engineering and artificial intelligence.',

      'about.title': 'About — CodaFy',
      'about.desc': 'CodaFy is an initiative dedicated to sharing technical knowledge in Data & AI, with Databricks as its specialty.',
      'about.statement': '<span class="ln">CodaFy is an initiative</span> <span class="ln">dedicated to sharing</span> <span class="ln">technical knowledge in</span> <span class="ln"><mark>Data &amp; AI</mark>, with Databricks</span> <span class="ln">as its specialty.</span>',
      'about.fig': 'Technical drawing of the CodaFy C',
      'about.r1': 'R27.5',
      'about.r2': 'R19.5',

      'blog.desc': 'Technical notes on Databricks, data engineering and artificial intelligence.',
      'blog.h1': 'Insights on <mark>Data <span class="amp">&amp;</span> AI</mark>',
      'blog.lede': 'News, analysis and experiments on Databricks, data engineering and artificial intelligence, so you can keep up with what changes.',
      'blog.read': 'Read article <span>→</span>',
      'blog.all': 'All',
      'blog.cats': 'Categories',

      'nf.title': 'Page Not Found | CodaFy',
      'nf.eyebrow': 'Error 404',
      'nf.h1': 'Page <mark>Not Found</mark>',
      'nf.lede': 'This address doesn’t exist or has moved. Start from the home page or browse the blog articles.',
      'nf.home': 'Home page',
      'nf.blog': 'Visit the blog',

      'post.pipe.t': 'Pipe SQL: A New Way to Write Queries',
      'post.pipe.d': 'You may not want to change how you write SQL, but your AI agents have a reason to: with pipes, the plan is the same and the larger query used 14% fewer tokens.',
      'post.lc.t': 'Liquid Clustering in practice: when to leave Z-ORDER behind',
      'post.lc.d': 'How incremental clustering changes Delta table design, what you gain by migrating and the scenarios where it still doesn’t pay off.',
      'post.rag.t': 'Evaluating a RAG agent with MLflow, from notebook to report',
      'post.rag.d': 'A reproducible experiment to measure answer quality before taking an agent to production.',
      'post.med.t': 'Medallion is not dogma: designing layers that make sense',
      'post.med.d': 'Bronze, silver and gold are a starting point. When to simplify, when to add layers and how to document the decision.',
      'post.thr.t': 'Threads in Spark: When and Why to Use Them',
      'post.thr.d': 'Distributed processing and threads are not the same thing. ThreadPoolExecutor parallelizes waiting on the driver: benefits, when to use it and when not to.',
      'post.spg.t': 'Service Principal and GitHub: A Git Credential for Jobs',
      'post.spg.d': 'You set up GitHub on your user, but the job runs as a service principal: without its own credential, the checkout fails with Missing Git provider credentials.',
      'post.sqd.t': 'Fewer Temp Views with DataFrames as Arguments',
      'post.sqd.d': 'The DataFrame goes straight in as an argument to spark.sql, and the filter goes in as a parameter. No more multiple temp views or malicious data input.',
      'post.imp.t': 'Imputer in PySpark: Nulls by Mean, Median or Mode',
      'post.imp.d': 'You fill nulls with fillna(0), but the zero enters the math: in the test, the mean dropped from 22.4 to 18.7. Imputer uses the column’s mean, median or mode.',
      'post.scd.t': 'SCD Type 2 from Snapshots with AUTO CDC',
      'post.scd.d': 'If your source only delivers the current state, history seems to need a hand-written MERGE, but it doesn’t: the pipeline compares the snapshots and closes each old version.',
      'post.pds.t': 'Python Data Source: Your Own Format in spark.read',
      'post.pds.d': 'You may never need your own format in Spark, but it’s worth knowing how one works: two Python classes define the name, the schema and the read.',
      'post.cst.t': 'Databricks Costs: 7 Configuration Changes',
      'post.cst.d': 'If your Databricks bill went up, optimizing code looks like the fix, but much of the cost comes from configuration: a stream running 24 hours for a daily report.',
      'post.vrb.t': 'Verbose Audit Logs: The Text of Every Command',
      'post.vrb.d': 'You know who ran the notebook, but not what they ran: verbose audit logs record the text of every command, including what shouldn’t be in the code.',
      'post.und.t': 'Recover Dropped Catalogs and Schemas with UNDROP',
      'post.und.d': 'Since December 2026, on Databricks Runtime 19+, Unity Catalog recovers dropped catalogs and schemas. But only the shell: views, functions and models stay lost.',
      'post.abac.t': 'ABAC on Views with Tag-Based Governance',
      'post.abac.d': 'In December 2026, views got their own ABAC policies on Databricks Runtime 19+. See the requirements, a test with a fictitious CPF and two points of attention.',
      'post.cat.t': 'Attributed Cost: How Much Each Query Spends on the SQL Warehouse',
      'post.cat.d': 'You see the SQL warehouse total, but not who spent it: the attributed_cost table splits the cost by query, user, dashboard and Genie space.',
      'post.pev.t': 'Pipeline Events: DataOps for All Lakeflow Pipelines',
      'post.pev.d': 'You open the event log pipeline by pipeline, but the pipeline_events table brings them all into one, with 395 days of history and a ready-made dashboard.',
      'post.xnf.t': 'XML with Auto Loader, Natively',
      'post.xnf.d': 'You read partner XML with an external library or your own parser, but Databricks now reads XML natively: read_files and Auto Loader put each order in a row.',

      'art.crumbs': 'Breadcrumb',
      'art.h6': 'References',
      'art.out': 'Output',

      'cv.headline': 'Data Architect Specializing in Databricks, Data Governance and AI',
      'cv.place': 'Brazilian - RS, Brazil',
      'cv.langs': 'Languages',
      'cv.lang-pt': 'Portuguese',
      'cv.lang-en': 'English',
      'cv.lang-es': 'Spanish',
      'cv.patents': 'Patents',
      'cv.about': 'About',
      'cv.exp': 'Latest experiences',
      'cv.exp-intro': 'I started as a web developer in 2003 and built my career as a software engineer and, later, as a data engineer. In 2021, I began building solutions with Databricks and AI and leading teams on data projects, including environment provisioning and the implementation of a global data mesh. As a data architect, I implemented cloud data platforms and defined architecture standards, largely focused on Databricks, Spark and data governance. Today, I work on data and AI projects for the United States and share my knowledge and experience in Data &amp; AI through CodaFy.',
      'cv.codafy': 'CodaFy was founded to meet the demand for data training from partner platforms and universities and, over time, became the company through which I provide services to the United States. I currently work on data and AI projects for a US company. CodaFy is also a platform for sharing knowledge about Data &amp; AI.',
      'cv.gavb': 'I managed and provided technical leadership to the consultancy’s data teams, planning and implementing data platforms with Databricks, Snowflake and BigQuery across AWS, Azure and GCP environments. I designed ingestion and transformation layers, data models and governance strategies, with distributed processing in Spark, Python and SQL. I also defined architecture standards, optimized workloads and integrated data and AI solutions with enterprise platforms. I delivered global data mesh projects, real-time data processing and data security and governance policies.',
      'cv.dell': 'I developed Java services integrated with the service bus that provides information to the IVR in contact center operations. I also implemented the call routing and distribution logic during the global migration from the Cisco platform to Avaya.',
      'cv.edu': 'Education',
      'cv.edu1': 'Master in Computer Science',
      'cv.edu2': 'MBA in Business Process Management',
      'cv.edu3': 'MBA in Leadership and Organizational Management',
      'cv.edu4': 'Postgraduate in Information Technology Governance',
      'cv.edu5': 'Bachelor of Computer Science',
      'cv.certs': 'Certifications',
      'cv.certs-other': 'Other',
    },

    es: {
      'ui.nav': 'Principal',
      'ui.lang': 'Idioma',
      'ui.menu': 'Abrir menú',
      'ui.theme': 'Modo oscuro',
      'ui.avatar': 'Foto de Jean Martins',
      'art.sum': 'Resumen',
      'art.sum.tip': 'Del inglés “Too Long; Didn’t Read”: demasiado largo, no lo leí. Es el resumen para quien tiene prisa.',
      'nav.home': 'Inicio',
      'nav.about': 'Acerca de',

      'home.sub': 'Compartiendo Información sobre Databricks, Ingeniería de Datos e Inteligencia Artificial.',
      'home.desc': 'Compartiendo información sobre Databricks, ingeniería de datos e inteligencia artificial.',

      'about.title': 'Acerca de — CodaFy',
      'about.desc': 'CodaFy es una iniciativa dedicada a compartir conocimiento técnico en Data & AI, con Databricks como especialidad.',
      'about.statement': '<span class="ln">CodaFy es una iniciativa</span> <span class="ln">dedicada a compartir</span> <span class="ln">conocimiento técnico en</span> <span class="ln"><mark>Data &amp; AI</mark>, con Databricks</span> <span class="ln">como especialidad.</span>',
      'about.fig': 'Dibujo técnico de la C de CodaFy',

      'blog.desc': 'Notas técnicas sobre Databricks, ingeniería de datos e inteligencia artificial.',
      'blog.h1': 'Información Sobre <mark>Data <span class="amp">&amp;</span> AI</mark>',
      'blog.lede': 'Novedades, análisis y experimentos sobre Databricks, ingeniería de datos e inteligencia artificial, para que estés al tanto de lo que cambia.',
      'blog.read': 'Leer artículo <span>→</span>',
      'blog.all': 'Todos',
      'blog.cats': 'Categorías',

      'nf.title': 'Página No Encontrada | CodaFy',
      'nf.eyebrow': 'Error 404',
      'nf.h1': 'Página <mark>No Encontrada</mark>',
      'nf.lede': 'Esta dirección no existe o cambió de lugar. Empieza por la página de inicio o mira los artículos del blog.',
      'nf.home': 'Página de inicio',
      'nf.blog': 'Ver el blog',

      'post.pipe.t': 'Pipe SQL: Una Nueva Forma de Escribir Consultas',
      'post.pipe.d': 'Quizá no quieras cambiar cómo escribes SQL, pero tus agentes de AI tienen motivo: con pipe, el plan no cambia y la consulta mayor usó un 14% menos de tokens.',
      'post.lc.t': 'Liquid Clustering en la práctica: cuándo dejar atrás el Z-ORDER',
      'post.lc.d': 'Cómo el clustering incremental cambia el diseño de las tablas Delta, qué se gana con la migración y los escenarios en los que todavía no compensa.',
      'post.rag.t': 'Evaluando un agente RAG con MLflow, del notebook al informe',
      'post.rag.d': 'Un experimento reproducible para medir la calidad de las respuestas antes de llevar un agente a producción.',
      'post.med.t': 'Medallion no es dogma: diseñando capas que tengan sentido',
      'post.med.d': 'Bronce, plata y oro son un punto de partida. Cuándo simplificar, cuándo añadir capas y cómo documentar la decisión.',
      'post.thr.t': 'Threads en Spark: Cuándo y Por Qué Usarlos',
      'post.thr.d': 'El procesamiento distribuido y los threads no son lo mismo. El ThreadPoolExecutor paraleliza la espera en el driver: beneficios, cuándo usarlo y cuándo no.',
      'post.spg.t': 'Service Principal y GitHub: Credencial Git para Jobs',
      'post.spg.d': 'Configuraste GitHub en tu usuario, pero el job corre con service principal: sin credencial propia, el checkout falla con Missing Git provider credentials.',
      'post.sqd.t': 'Menos Temp Views con DataFrame como Argumento',
      'post.sqd.d': 'El DataFrame entra directo como argumento de spark.sql, y el filtro entra como parámetro. Sin múltiples temp views ni entrada maliciosa de datos.',
      'post.imp.t': 'Imputer en PySpark: Nulos por Media, Mediana o Moda',
      'post.imp.d': 'Rellenas nulos con fillna(0), pero el cero entra en la cuenta: en la prueba, la media bajó de 22,4 a 18,7. El Imputer usa media, mediana o moda de la columna.',
      'post.scd.t': 'SCD Tipo 2 a partir de Snapshots con AUTO CDC',
      'post.scd.d': 'Si tu fuente solo entrega el estado actual, el historial parece exigir un MERGE escrito a mano, pero no: el pipeline compara las fotos y cierra cada versión antigua.',
      'post.pds.t': 'Python Data Source: Un Formato Propio en spark.read',
      'post.pds.d': 'Quizás nunca necesites un formato propio en Spark, pero vale saber cómo funciona: dos clases en Python definen el nombre, el schema y la lectura.',
      'post.cst.t': 'Costos en Databricks: 7 Ajustes de Configuración',
      'post.cst.d': 'Si la factura de Databricks subió, optimizar el código parece el camino, pero buena parte del costo viene de la configuración: un stream encendido 24 horas para un informe diario.',
      'post.vrb.t': 'Verbose Audit Logs: El Texto de Cada Comando',
      'post.vrb.d': 'Sabes quién ejecutó el notebook, pero no qué ejecutó: los verbose audit logs graban el texto de cada comando, incluso lo que no debería estar en el código.',
      'post.und.t': 'Recupera Catálogos y Schemas Eliminados con UNDROP',
      'post.und.d': 'Desde diciembre de 2026, en Databricks Runtime 19+, Unity Catalog recupera catálogos y schemas borrados. Solo el cascarón: sin vistas, funciones ni modelos.',
      'post.abac.t': 'ABAC en las Vistas con Gobernanza por Tag',
      'post.abac.d': 'En diciembre de 2026, la vista ganó política ABAC propia en Databricks Runtime 19+. Mira los requisitos, una prueba con CPF ficticio y dos puntos de atención.',
      'post.cat.t': 'Costo Atribuido: Cuánto Gasta Cada Consulta en el SQL Warehouse',
      'post.cat.d': 'Ves el total del SQL warehouse, pero no quién gastó: la tabla attributed_cost divide el costo por consulta, usuario, dashboard y espacio de Genie.',
      'post.pev.t': 'Pipeline Events: DataOps para Todos los Pipelines Lakeflow',
      'post.pev.d': 'Abres el event log pipeline por pipeline, pero la tabla pipeline_events los junta todos en una sola, con 395 días de historial y un dashboard listo.',
      'post.xnf.t': 'XML con Auto Loader de Forma Nativa',
      'post.xnf.d': 'Lees el XML del socio con una biblioteca externa o un parser propio, pero Databricks ya lee XML nativo: read_files y Auto Loader ponen cada pedido en una fila.',

      'art.crumbs': 'Ruta',
      'art.h6': 'Referencias',
      'art.out': 'Resultado',

      'cv.headline': 'Arquitecto de Datos Especializado en Databricks, Gobierno de Datos y AI',
      'cv.place': 'Brasileño - RS, Brasil',
      'cv.langs': 'Idiomas',
      'cv.lang-pt': 'Portugués',
      'cv.lang-en': 'Inglés',
      'cv.lang-es': 'Español',
      'cv.patents': 'Patentes',
      'cv.about': 'Sobre mí',
      'cv.exp': 'Últimas experiencias',
      'cv.exp-intro': 'Comencé como desarrollador web en 2003 y seguí mi carrera como ingeniero de software y, después, como ingeniero de datos. En 2021, empecé a construir soluciones con Databricks y AI y a liderar equipos en proyectos de datos, incluido el aprovisionamiento de entornos y la implementación de un data mesh global. Como arquitecto de datos, implementé plataformas de datos en la nube y definí estándares de arquitectura, en gran parte enfocados en Databricks, Spark y gobierno de datos. Hoy trabajo en proyectos de datos y AI para Estados Unidos y comparto mi conocimiento y experiencia sobre Data &amp; AI a través de CodaFy.',
      'cv.codafy': 'CodaFy fue fundada para atender la demanda de plataformas asociadas y universidades por capacitaciones en datos y, con el tiempo, se convirtió en la empresa a través de la cual presto servicios a Estados Unidos. Actualmente, trabajo en proyectos de datos y AI para una empresa estadounidense. CodaFy es también una plataforma para compartir conocimiento sobre Data &amp; AI.',
      'cv.gavb': 'Me encargué de la gestión y el liderazgo técnico de los equipos de datos de la consultora, en la planificación e implementación de plataformas de datos con Databricks, Snowflake y BigQuery, en entornos AWS, Azure y GCP. Diseñé capas de ingesta y transformación, modelos de datos y estrategias de gobierno, con procesamiento distribuido en Spark, Python y SQL. También definí estándares de arquitectura, optimicé cargas de trabajo e integré soluciones de datos y AI con las plataformas corporativas. Implementé proyectos de data mesh global, procesamiento de datos en tiempo real y políticas de seguridad y gobierno de datos.',
      'cv.dell': 'Desarrollé servicios en Java integrados al bus responsable de proporcionar información al IVR en operaciones de contact center. También implementé la lógica de enrutamiento y distribución de llamadas durante la migración global de la plataforma Cisco a Avaya.',
      'cv.edu': 'Formación',
      'cv.edu1': 'Maestría en Ciencias de la Computación',
      'cv.edu2': 'MBA en Gestión de Procesos de Negocio',
      'cv.edu3': 'MBA en Liderazgo y Gestión Organizacional',
      'cv.edu4': 'Posgrado en Gobernanza de Tecnologías de la Información',
      'cv.edu5': 'Licenciatura en Ciencias de la Computación',
      'cv.certs': 'Certificaciones',
      'cv.certs-other': 'Otras',
    },
  };

  // Textos de uma página só (o corpo de um post) ficam na própria página, num
  // <script> antes deste arquivo: window.CODAFY_I18N = { en: { ... }, es: { ... } }.
  const pageText = window.CODAFY_I18N || {};
  Object.keys(pageText).forEach((l) => { T[l] = Object.assign(T[l] || {}, pageText[l]); });

  // ---- Qual idioma usar ---------------------------------------------------
  // Só o endereço decide: ?l=en é inglês, ?l=sp é espanhol. Sem o parâmetro, ou com
  // outro valor, a página fica em português, o idioma padrão.
  const fromUrl = () => {
    try { return FROM_PARAM[new URLSearchParams(location.search).get(PARAM)] || 'pt'; } catch { return 'pt'; }
  };
  // O mesmo endereço (relativo ou completo) com o ?l= do idioma; o português não leva ?l=.
  const withLang = (href, l) => {
    const h = href.indexOf('#');
    const hash = h < 0 ? '' : href.slice(h);
    const rest = h < 0 ? href : href.slice(0, h);
    const q = rest.indexOf('?');
    const query = new URLSearchParams(q < 0 ? '' : rest.slice(q + 1));
    if (l === 'pt') query.delete(PARAM); else query.set(PARAM, TO_PARAM[l]);
    const s = query.toString();
    return (q < 0 ? rest : rest.slice(0, q)) + (s ? `?${s}` : '') + hash;
  };

  let lang = fromUrl();

  root.lang = HTML_LANG[lang];
  if (lang !== 'pt') {
    root.classList.add('i18n-wait'); // esconde até traduzir (ver style.css)
    setTimeout(() => root.classList.remove('i18n-wait'), 2500);
  }

  // ---- Aplicar ------------------------------------------------------------
  const original = new WeakMap(); // português original de cada elemento/atributo
  const keep = (el, name, value) => {
    let o = original.get(el);
    if (!o) original.set(el, (o = {}));
    if (!(name in o)) o[name] = value;
    return o[name];
  };
  const plainText = (el) => el.tagName === 'TITLE' || el instanceof SVGElement;

  function apply(l) {
    const dict = T[l] || {};
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const text = plainText(el);
      const pt = keep(el, '$', text ? el.textContent : el.innerHTML);
      const value = l === 'pt' ? pt : (dict[el.dataset.i18n] ?? pt);
      if (text) { if (el.textContent !== value) el.textContent = value; }
      else if (el.innerHTML !== value) el.innerHTML = value;
    });
    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      el.dataset.i18nAttr.split(';').forEach((pair) => {
        const [attr, key] = pair.split(':').map((s) => s.trim());
        if (!attr || !key) return;
        const pt = keep(el, `@${attr}`, el.getAttribute(attr) ?? '');
        el.setAttribute(attr, l === 'pt' ? pt : (dict[key] ?? pt));
      });
    });
    const fmt = new Intl.DateTimeFormat(HTML_LANG[l], { day: 'numeric', month: 'short', year: 'numeric' });
    document.querySelectorAll('time[datetime]').forEach((el) => {
      const pt = keep(el, '$', el.textContent);
      const [y, m, d] = el.getAttribute('datetime').split('-').map(Number);
      el.textContent = l === 'pt' || !d ? pt : fmt.format(new Date(y, m - 1, d)).replace(/\./g, '');
    });
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.lang === l)));
    const current = document.querySelector(`[data-lang="${l}"]`);
    const trigger = document.querySelector('.lang-btn');
    if (current && trigger) {
      trigger.querySelector('[data-lang-flag]').src = current.querySelector('img').getAttribute('src');
      trigger.setAttribute('aria-label', `${dict['ui.lang'] || 'Idioma'}: ${current.textContent.trim()}`);
    }
    // links para outras páginas do site levam o mesmo ?l=
    document.querySelectorAll('a[href]').forEach((a) => {
      const href = keep(a, '@href', a.getAttribute('href'));
      if (INTERNAL.test(href)) a.setAttribute('href', withLang(href, l));
    });
    root.lang = HTML_LANG[l];
    root.classList.remove('i18n-wait');
  }
  // página do site: endereço relativo (blog.html, ../blog.html) ou a partir da raiz (/blog.html, /), terminado
  // em .html ou em / (a pasta, como a home). A página 404 usa só caminhos a partir da raiz.
  const INTERNAL = /^(?![a-z][a-z0-9+.-]*:|\/\/|#)[^?#]*(?:\.html|\/)(?:[?#]|$)/i;

  // Lista de idiomas: abre no botão da bandeira, fecha ao escolher, ao clicar fora ou com Esc
  function setupMenu() {
    const box = document.querySelector('[data-lang-menu]');
    if (!box) return;
    const btn = box.querySelector('.lang-btn');
    const list = box.querySelector('.lang-list');
    const items = [...list.querySelectorAll('[data-lang]')];
    const focusCurrent = () => (items.find((i) => i.dataset.lang === lang) || items[0]).focus();
    const open = (withKeyboard) => {
      list.hidden = false; box.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true');
      if (withKeyboard) focusCurrent();
    };
    const close = (focusButton) => {
      if (list.hidden) return;
      list.hidden = true; box.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false');
      if (focusButton) btn.focus();
    };
    btn.addEventListener('click', (e) => (list.hidden ? open(e.detail === 0) : close(false)));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(true); }
    });
    list.addEventListener('keydown', (e) => {
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === 'Tab') close(false);
    });
    list.addEventListener('click', (e) => { if (e.target.closest('[data-lang]')) close(true); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(box.contains(document.activeElement)); });
    document.addEventListener('click', (e) => { if (!box.contains(e.target)) close(false); });
  }

  function init() {
    apply(lang);
    setupMenu();
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lang]');
      if (!btn || btn.dataset.lang === lang) return;
      // traduz na hora e põe o ?l= no endereço
      lang = btn.dataset.lang;
      apply(lang);
      try { history.replaceState(history.state, '', withLang(location.href, lang)); } catch { /* no computador (file://) pode recusar: só não muda o endereço */ }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
