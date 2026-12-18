// Datos del portfolio que usan tanto la web como el chat (chat-worker/src/knowledge.ts).
// Solo datos: nada de imágenes ni de Vue, porque el Worker no puede cargarlos. Los logos y las
// capturas se añaden en los otros ficheros de esta carpeta y los textos salen de
// src/locales/*.json. Tras un cambio aquí, para que el chat lo sepa hay que volver a desplegar
// el Worker (npm run deploy en chat-worker/).

export const contact = {
  email: 'caldeiro.tech@pm.me',
  phone: '+34 682 704 197',
  linkedin: 'https://www.linkedin.com/in/caldeiro-luism/',
  github: 'https://github.com/caldeix',
  portfolio: 'https://caldeix.github.io/',
  links: 'https://caldeix.github.io/links/',
  cv: 'https://caldeix.github.io/assets/cv.pdf',
}

/** Año en el que empezó a trabajar como desarrollador */
export const WORKING_SINCE = 2019

/** Años trabajando: se calcula solo (2026 → 7, 2027 → 8) */
export const yearsWorking = () => new Date().getFullYear() - WORKING_SINCE

/**
 * Tecnologías en el orden del anillo: lenguajes, frameworks y herramientas, bases de datos y
 * testing. Las que tienen null se traducen: `skills.names.<id>`.
 */
export const skillNames = {
  php: 'PHP',
  css: 'CSS',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  java: 'Java',
  python: 'Python',
  vue: 'Vue',
  laravel: 'Laravel',
  nextjs: 'Next.js',
  tailwindcss: 'Tailwind CSS',
  flask: 'Flask',
  restApi: null,
  vscode: 'VS Code',
  claude: 'Claude',
  mcp: 'MCP',
  agents: null,
  openai: 'OpenAI',
  ollama: 'Ollama',
  llm: 'LLM',
  windows: 'Windows',
  linux: 'Linux',
  apidogPostman: 'Apidog / Postman',
  workbench: 'Workbench',
  dbeaver: 'DBeaver',
  bash: 'Bash',
  mysql: 'MySQL',
  postgresql: 'PostgreSQL',
  firebase: 'Firebase',
  docker: 'Docker',
  git: 'Git',
  github: 'GitHub',
  githubActions: 'GitHub Actions',
  markdown: 'Markdown',
  json: 'JSON',
  winscp: 'WinSCP',
  jira: 'Jira',
} as const

export type SkillId = keyof typeof skillNames

/** Puestos, del más reciente al más antiguo (sacados de LinkedIn) */
export const jobs = [
  {
    id: 'atls',
    start: '2021-11',
    end: null,
    skills: [
      'php',
      'laravel',
      'restApi',
      'vue',
      'python',
      'openai',
      'ollama',
      'llm',
      'java',
      'mysql',
      'git',
    ],
  },
  {
    id: 'clickedu',
    start: '2020-03',
    end: '2021-10',
    skills: ['php', 'laravel', 'javascript', 'css', 'git', 'json'],
  },
  { id: 'foxtenn', start: '2019-07', end: '2020-03', skills: [] },
  { id: 'gmedia', start: '2018-06', end: '2019-06', skills: ['php', 'javascript', 'css'] },
  { id: 'cellservice', start: '2016-12', end: '2017-05', skills: ['windows'] },
] as const satisfies {
  id: string
  /** Mes de inicio, `AAAA-MM` */
  start: string
  /** Mes de fin, `AAAA-MM`; null si es el puesto actual */
  end: string | null
  skills: SkillId[]
}[]

export interface Degree {
  id: 'engineering' | 'dam' | 'smr'
  /** Años de inicio y fin */
  start: number
  end: number
  /** Se está cursando: el año de fin es el previsto */
  inProgress?: boolean
}

/** Estudios, del más reciente al más antiguo (LinkedIn, BOE y web de UNIPRO) */
export const degrees: Degree[] = [
  { id: 'engineering', start: 2026, end: 2029, inProgress: true },
  { id: 'dam', start: 2017, end: 2019 },
  { id: 'smr', start: 2015, end: 2017 },
]

const linkedinCertificate = (hash: string) =>
  `https://www.linkedin.com/learning/certificates/${hash}/`

/** Certificaciones, de la más reciente a la más antigua */
export const certifications: {
  id: string
  /** Mes de expedición, `AAAA-MM` */
  date: string
  /** Enlace a la credencial, si la tiene */
  url: string | null
}[] = [
  {
    id: 'microsoftGenAi',
    date: '2025-06',
    url: linkedinCertificate('93a41b31c8805e15ecde8898b6435fc61566ba93c543e7d5f301da53703cfcd3'),
  },
  {
    id: 'm365Copilot',
    date: '2025-06',
    url: linkedinCertificate('ab3136c647babed37e96b08464ce05d04775a026fd852ec4838e1515a6d20c1d'),
  },
  {
    id: 'aiBeyondEngineering',
    date: '2025-06',
    url: linkedinCertificate('3d7fb7dc7a82fe7f8265a9d72dd16fca239e2a012eba318def718c6911379817'),
  },
  {
    id: 'aiEthics',
    date: '2025-06',
    url: linkedinCertificate('0d2318a8d644a3a3876ee6fb870342385055dab49b96ab6d62f722895c5886fe'),
  },
  {
    id: 'copilotChat',
    date: '2025-06',
    url: linkedinCertificate('ef4a0dc036bfb2152a2e517696b9423ec0932b6b3504d18d57569e9167523fda'),
  },
  {
    id: 'aiSearch',
    date: '2025-06',
    url: linkedinCertificate('6fcd318849f20528310fa01a3055d692638a8210a4d5885abbc1eebba64f054f'),
  },
  {
    id: 'whatIsGenAi',
    date: '2025-06',
    url: linkedinCertificate('3e7560421c034758c13a4c22272010b9eddaa1091897567eb050c7a6b78b118d'),
  },
  { id: 'udemyGenAi', date: '2024-06', url: null },
  {
    id: 'udemyPhpMaster',
    date: '2021-12',
    url: 'https://www.udemy.com/certificate/UC-33df8af0-8056-4347-8221-310c29e8c56a/',
  },
  {
    id: 'udemyFlexbox',
    date: '2018-10',
    url: 'https://www.udemy.com/certificate/UC-FFV2XFER/',
  },
]

/** Proyectos (sacados de LinkedIn y de los README de GitHub) */
export const projects = [
  {
    id: 'taskwave',
    name: 'TaskWave',
    web: 'https://caldeix.github.io/taskwave/',
    repo: 'https://github.com/caldeix/taskwave',
    tech: ['Vue', 'TypeScript', 'Tailwind CSS', 'Firebase'],
  },
  {
    id: 'twoBudget',
    name: '2Budget',
    web: 'https://caldeix.github.io/2budget/',
    repo: 'https://github.com/caldeix/2budget',
    tech: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Firebase'],
  },
  {
    id: 'cryptoPortfolio',
    name: 'Crypto Portfolio',
    web: 'https://caldeix.github.io/-crypto_portfolio/',
    repo: 'https://github.com/caldeix/-crypto_portfolio',
    tech: ['React', 'JavaScript', 'Firebase'],
  },
  {
    id: 'danaRadar',
    name: 'DANA Radar',
    web: 'https://caldeix.github.io/dana-radar/',
    repo: 'https://github.com/caldeix/dana-radar',
    tech: ['Python', 'JavaScript', 'Leaflet', 'GitHub Actions'],
  },
  {
    id: 'speech2text',
    name: 'Simple Speech2Text',
    web: 'https://caldeix.github.io/simple-speech2-text-translator/',
    repo: 'https://github.com/caldeix/simple-speech2-text-translator',
    tech: ['JavaScript', 'HTML5', 'IA de Chrome'],
  },
] as const

export type ProjectId = (typeof projects)[number]['id']
export type TechName = (typeof projects)[number]['tech'][number]
