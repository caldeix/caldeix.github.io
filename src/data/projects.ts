// Proyectos de la sección «Proyectos»: a los datos de portfolio.ts se les añade la captura y los
// logos. Los textos salen de src/locales/*.json → projects.items.<id>.

import { projects as projectList, type ProjectId, type TechName } from './portfolio'

const files = import.meta.glob<string>(
  ['@/assets/proyectos/*.webp', '@/assets/tech/*.svg', '@/assets/skills/*.svg'],
  { eager: true, query: '?url', import: 'default' },
)

function asset(path: string): string {
  const url = Object.entries(files).find(([key]) => key.endsWith(path))?.[1]
  if (!url) throw new Error(`Falta el fichero src/assets${path}`)
  return url
}

export interface Project {
  id: ProjectId
  name: string
  /** Captura de la web (src/assets/proyectos) */
  image: string
  web: string
  repo: string
  tech: { name: TechName; logo: string }[]
}

const images: Record<ProjectId, string> = {
  taskwave: asset('/proyectos/taskwave.webp'),
  twoBudget: asset('/proyectos/2budget.webp'),
  cryptoPortfolio: asset('/proyectos/crypto-portfolio.webp'),
  danaRadar: asset('/proyectos/dana-radar.webp'),
  speech2text: asset('/proyectos/speech2text.webp'),
}

const logos: Record<TechName, string> = {
  Vue: asset('/skills/vue.svg'),
  TypeScript: asset('/skills/typescript.svg'),
  'Tailwind CSS': asset('/skills/tailwindcss.svg'),
  Firebase: asset('/skills/firebase.svg'),
  'Next.js': asset('/skills/nextjs.svg'),
  Python: asset('/skills/python.svg'),
  JavaScript: asset('/skills/javascript.svg'),
  Leaflet: asset('/tech/leaflet.svg'),
  'GitHub Actions': asset('/skills/githubactions.svg'),
  HTML5: asset('/tech/html5.svg'),
  React: asset('/tech/react.svg'),
  'IA de Chrome': asset('/tech/chrome.svg'),
}

export const projects: Project[] = projectList.map((project) => ({
  ...project,
  image: images[project.id],
  tech: project.tech.map((name) => ({ name, logo: logos[name] })),
}))
