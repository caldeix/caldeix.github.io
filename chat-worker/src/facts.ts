// Datos del portfolio que no están en es.json (en la web salen de src/data/*.ts, que no se
// pueden importar aquí porque cargan imágenes). Si cambian allí, hay que cambiarlos aquí.

export const contact = {
  email: 'caldeiro.tech@pm.me',
  phone: '+34 682 704 197',
  linkedin: 'https://www.linkedin.com/in/caldeiro-luism/',
  github: 'https://github.com/caldeix',
  portfolio: 'https://caldeix.github.io/',
  links: 'https://caldeix.github.io/links/',
  cv: 'https://caldeix.github.io/assets/cv.pdf',
}

/** Empezó a trabajar como desarrollador en 2019 */
export const workingSince = 2019

/** Fechas y tecnologías de cada puesto (src/data/experience.ts) */
export const jobs: { id: string; start: string; end: string | null; skills: string[] }[] = [
  {
    id: 'atls',
    start: '2021-11',
    end: null,
    skills: [
      'PHP',
      'Laravel',
      'APIs REST',
      'Vue',
      'Python',
      'OpenAI',
      'Ollama',
      'LLM',
      'Java',
      'MySQL',
      'Git',
    ],
  },
  {
    id: 'clickedu',
    start: '2020-03',
    end: '2021-10',
    skills: ['PHP', 'Laravel', 'JavaScript', 'CSS', 'Git', 'JSON'],
  },
  { id: 'foxtenn', start: '2019-07', end: '2020-03', skills: [] },
  { id: 'gmedia', start: '2018-06', end: '2019-06', skills: ['PHP', 'JavaScript', 'CSS'] },
  { id: 'cellservice', start: '2016-12', end: '2017-05', skills: ['Windows'] },
]

/** Años de cada estudio (src/data/education.ts) */
export const degrees: { id: string; start: number; end: number; inProgress?: boolean }[] = [
  { id: 'engineering', start: 2026, end: 2029, inProgress: true },
  { id: 'dam', start: 2017, end: 2019 },
  { id: 'smr', start: 2015, end: 2017 },
]

/** Fecha de cada certificación (src/data/education.ts) */
export const certificationDates: Record<string, string> = {
  microsoftGenAi: '2025-06',
  m365Copilot: '2025-06',
  aiBeyondEngineering: '2025-06',
  aiEthics: '2025-06',
  copilotChat: '2025-06',
  aiSearch: '2025-06',
  whatIsGenAi: '2025-06',
  udemyGenAi: '2024-06',
  udemyPhpMaster: '2021-12',
  udemyFlexbox: '2018-10',
}

/** Enlaces y tecnologías de cada proyecto (src/data/projects.ts) */
export const projects: { id: string; name: string; web: string; repo: string; tech: string[] }[] = [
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
    tech: ['JavaScript', 'HTML5', 'IA integrada en Chrome'],
  },
]

/** Anillo de skills (src/data/skills.ts) */
export const skills = [
  'PHP',
  'CSS',
  'JavaScript',
  'TypeScript',
  'Java',
  'Python',
  'Vue',
  'Laravel',
  'Next.js',
  'Tailwind CSS',
  'Flask',
  'APIs REST',
  'VS Code',
  'Claude',
  'MCP',
  'Agentes IA',
  'OpenAI',
  'Ollama',
  'LLM',
  'Windows',
  'Linux',
  'Apidog / Postman',
  'MySQL Workbench',
  'DBeaver',
  'Bash',
  'MySQL',
  'PostgreSQL',
  'Firebase',
  'Docker',
  'Git',
  'GitHub',
  'GitHub Actions',
  'Markdown',
  'JSON',
  'WinSCP',
  'Jira',
]
