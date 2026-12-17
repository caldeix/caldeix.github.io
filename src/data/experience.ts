// Puestos de la sección «Experiencia»: a los datos de portfolio.ts se les añade lo que solo usa la
// web. Los textos (cargo, empresa, tipo, lugar y logros) salen de
// src/locales/*.json → experience.items.<id>.

import { jobs as jobList } from './portfolio'
import { skills, type Skill } from './skills'

type JobId = (typeof jobList)[number]['id']

interface JobExtras {
  /** Tiene lugar o modalidad en los textos */
  hasPlace: boolean
  /** Insignias junto al cargo (claves de experience.badges) */
  badges?: ('fullstack' | 'hardware')[]
}

export interface Job extends JobExtras {
  id: JobId
  start: string
  end: string | null
  skills: Skill[]
}

const extras: Record<JobId, JobExtras> = {
  atls: { hasPlace: false, badges: ['fullstack'] },
  clickedu: { hasPlace: true, badges: ['fullstack'] },
  foxtenn: { hasPlace: true, badges: ['hardware'] },
  gmedia: { hasPlace: true, badges: ['fullstack'] },
  cellservice: { hasPlace: true, badges: ['hardware'] },
}

export const jobs: Job[] = jobList.map((job) => ({
  ...job,
  ...extras[job.id],
  skills: job.skills.flatMap((id) => skills.filter((skill) => skill.id === id)),
}))
