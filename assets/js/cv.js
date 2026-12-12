/* Textos do currículo (assets/pdf/jean-martins.html), carregados antes do controlador de idioma (i18n.js). */
window.CODAFY_I18N = {
  en: {
    'v2.description': 'Jean Martins. Data architecture and engineering, Databricks, governance and AI.',
    'v2.skip': 'Skip to content',
    'v2.expertise': 'Expertise',
    'v2.getnet': 'I initially worked on internal systems development. I later moved into integrating electronic credit card transaction data, payment accounting routines and SAP integration. I also contributed to the implementation of projects focused on compliance with regulations issued by the Central Bank of Brazil.',
    'v2.dataEng': 'Data engineering',
    'v2.arch': 'Architecture and governance',
    'v2.archSkills': 'Data Lake · Data Warehouse · Lakehouse<br>Modeling · Transformation · Governance',
    'v2.software': 'Software engineering',
    'v2.connections': 'Content and community',
    'v2.connectionsText': 'Technical knowledge, articles and participation in the data ecosystem.',
    'v2.linkedin': 'Editorial LinkedIn profile',
    'v2.patentNote': 'Patents sold to <strong class="patent-buyer">Dell Technologies</strong>',
    'v2.patent1': 'Context Data Management for Contact Centers',
    'v2.patent1Text': 'Context data management interface that records the customer journey across phone, SMS, email, chat and social media, sharing its history with contact center routing and agents.',
    'v2.patentLink1': 'View patent 11,582,345',
    'v2.patent2': 'IVR Test Automation',
    'v2.patent2Text': 'Telecom server virtualization tooling for the automated certification testing of dynamic routing engine scripts in automatic call distribution systems.',
    'v2.patentLink2': 'View patent 10,999,428'
  },
  es: {
    'v2.description': 'Jean Martins. Arquitectura e ingeniería de datos, Databricks, gobierno de datos y AI.',
    'v2.skip': 'Ir al contenido',
    'v2.expertise': 'Especialidades',
    'v2.getnet': 'Inicialmente trabajé en el desarrollo de sistemas internos. Posteriormente, pasé a trabajar en la integración de datos de transacciones electrónicas con tarjetas de crédito, en procesos contables de pagos y en la integración con SAP. También participé en la implementación de proyectos orientados al cumplimiento de las regulaciones del Banco Central de Brasil.',
    'v2.dataEng': 'Ingeniería de datos',
    'v2.arch': 'Arquitectura y gobierno',
    'v2.archSkills': 'Data Lake · Data Warehouse · Lakehouse<br>Modelado · Transformación · Gobierno',
    'v2.software': 'Ingeniería de software',
    'v2.connections': 'Contenido y comunidad',
    'v2.connectionsText': 'Conocimiento técnico, artículos y participación en el ecosistema de datos.',
    'v2.linkedin': 'LinkedIn editorial',
    'v2.patentNote': 'Patentes vendidas a <strong class="patent-buyer">Dell Technologies</strong>',
    'v2.patent1': 'Gestión de Contexto en Contact Centers',
    'v2.patent1Text': 'Interfaz de gestión de datos de contexto que registra el recorrido del cliente por teléfono, SMS, correo, chat y redes sociales, y comparte su historial con el enrutamiento y los agentes del contact center.',
    'v2.patentLink1': 'Consultar patente 11,582,345',
    'v2.patent2': 'Automatización de Pruebas del IVR',
    'v2.patent2Text': 'Herramientas de virtualización de servidores de telecom para la homologación automatizada de scripts del motor de enrutamiento dinámico en sistemas de distribución automática de llamadas.',
    'v2.patentLink2': 'Consultar patente 10,999,428'
  }
};

// Tempo em cada cargo, arredondado em meios anos e sem mostrar as datas.
document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  function renderTenures() {
    const language = root.lang === 'en' ? 'en' : root.lang === 'es' ? 'es' : 'pt';
    const words = {
      pt: { one: 'ano', many: 'anos', half: ' e meio', halfOnly: 'meio ano', current: 'atual' },
      en: { one: 'year', many: 'years', half: ' and a half', halfOnly: 'half a year', current: 'current' },
      es: { one: 'año', many: 'años', half: ' y medio', halfOnly: 'medio año', current: 'actual' }
    }[language];
    document.querySelectorAll('[data-tenure-years], [data-tenure-from]').forEach(element => {
      let halves;
      if (element.dataset.tenureYears) halves = Number(element.dataset.tenureYears) * 2;
      else {
        const [year, month] = element.dataset.tenureFrom.split('-').map(Number);
        const ongoing = element.dataset.tenureTo === 'now';
        const today = new Date();
        const [endYear, endMonth] = ongoing ? [today.getFullYear(), today.getMonth() + 1] : element.dataset.tenureTo.split('-').map(Number);
        halves = Math.max(1, Math.floor(((endYear - year) * 12 + endMonth - month + (ongoing ? 0 : 1)) / 6));
      }
      const years = Math.floor(halves / 2), half = halves % 2;
      const unit = years === 1 && !(language === 'en' && half) ? words.one : words.many;
      let label = !years ? words.halfOnly : language === 'en' ? `${years}${half ? words.half : ''} ${unit}` : `${years} ${unit}${half ? words.half : ''}`;
      if (element.dataset.tenureTo === 'now') label += ` · ${words.current}`;
      element.textContent = label;
    });
  }
  renderTenures();
  new MutationObserver(renderTenures).observe(root, { attributes: true, attributeFilter: ['lang'] });
});
