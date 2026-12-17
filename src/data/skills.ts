// Tecnologías del anillo de la sección «Skills».
// Los logos son los oficiales y están en src/assets/skills/ (Devicon, Simple Icons
// o el icono de la propia aplicación). Los nombres y el orden están en portfolio.ts; los textos
// que se traducen (etiquetas, «Agentes IA» y «APIs REST») salen de src/locales/*.json.
// Los iconos de LLM, Agentes IA y APIs REST son propios: no son marcas.

import { skillNames, type SkillId } from './portfolio'

const logoFiles = import.meta.glob<string>('@/assets/skills/*.{svg,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
})

function logo(file: string): string {
  const url = Object.entries(logoFiles).find(([path]) => path.endsWith(`/${file}`))?.[1]
  if (!url) throw new Error(`Falta el logo src/assets/skills/${file}`)
  return url
}

export type SkillTag =
  | 'frontend'
  | 'backend'
  | 'backendAi'
  | 'ide'
  | 'ai'
  | 'localAi'
  | 'nosql'
  | 'os'
  | 'apiTesting'
  | 'dbClient'
  | 'scripting'
  | 'sql'
  | 'devops'
  | 'versionControl'
  | 'docs'
  | 'data'
  | 'transfer'
  | 'management'

export interface Skill {
  id: SkillId
  /** Nombre propio; si no hay, se usa la traducción `skills.names.<id>` */
  name?: string
  /** Uno o dos logos (Apidog y Postman comparten casilla) */
  logos: string[]
  tag: SkillTag
}

const visuals: Record<SkillId, Pick<Skill, 'logos' | 'tag'>> = {
  php: { logos: [logo('php.svg')], tag: 'backend' },
  css: { logos: [logo('css.svg')], tag: 'frontend' },
  javascript: { logos: [logo('javascript.svg')], tag: 'frontend' },
  typescript: { logos: [logo('typescript.svg')], tag: 'frontend' },
  java: { logos: [logo('java.svg')], tag: 'backend' },
  python: { logos: [logo('python.svg')], tag: 'backendAi' },
  vue: { logos: [logo('vue.svg')], tag: 'frontend' },
  laravel: { logos: [logo('laravel.svg')], tag: 'backend' },
  nextjs: { logos: [logo('nextjs.svg')], tag: 'frontend' },
  tailwindcss: { logos: [logo('tailwindcss.svg')], tag: 'frontend' },
  flask: { logos: [logo('flask.svg')], tag: 'backend' },
  restApi: { logos: [logo('rest-api.svg')], tag: 'backend' },
  vscode: { logos: [logo('vscode.svg')], tag: 'ide' },
  claude: { logos: [logo('claude.svg')], tag: 'ai' },
  mcp: { logos: [logo('mcp.svg')], tag: 'ai' },
  agents: { logos: [logo('agents.svg')], tag: 'ai' },
  openai: { logos: [logo('openai.svg')], tag: 'ai' },
  ollama: { logos: [logo('ollama.svg')], tag: 'localAi' },
  llm: { logos: [logo('llm.svg')], tag: 'ai' },
  windows: { logos: [logo('windows.svg')], tag: 'os' },
  linux: { logos: [logo('linux.svg')], tag: 'os' },
  apidogPostman: { logos: [logo('apidog.webp'), logo('postman.svg')], tag: 'apiTesting' },
  workbench: { logos: [logo('workbench.webp')], tag: 'dbClient' },
  dbeaver: { logos: [logo('dbeaver.svg')], tag: 'dbClient' },
  bash: { logos: [logo('bash.svg')], tag: 'scripting' },
  mysql: { logos: [logo('mysql.svg')], tag: 'sql' },
  postgresql: { logos: [logo('postgresql.svg')], tag: 'sql' },
  firebase: { logos: [logo('firebase.svg')], tag: 'nosql' },
  docker: { logos: [logo('docker.svg')], tag: 'devops' },
  git: { logos: [logo('git.svg')], tag: 'versionControl' },
  github: { logos: [logo('github.svg')], tag: 'devops' },
  githubActions: { logos: [logo('githubactions.svg')], tag: 'devops' },
  markdown: { logos: [logo('markdown.svg')], tag: 'docs' },
  json: { logos: [logo('json.svg')], tag: 'data' },
  winscp: { logos: [logo('winscp.webp')], tag: 'transfer' },
  jira: { logos: [logo('jira.svg')], tag: 'management' },
}

export const skills: Skill[] = (Object.keys(skillNames) as SkillId[]).map((id) => ({
  id,
  name: skillNames[id] ?? undefined,
  ...visuals[id],
}))
