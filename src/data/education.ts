// Formación y certificaciones de la sección «Educación»: a los datos de portfolio.ts se les añade
// la copia de cada certificado. Los textos salen de src/locales/*.json → education.

import { certifications as certificationList } from './portfolio'

export { degrees, type Degree } from './portfolio'

export type Certification = (typeof certificationList)[number] & {
  /** Copia del certificado guardada en el portfolio (src/assets/certificados/<id>.webp) */
  image: string | null
}

// Copias de los certificados, por si algún día dejan de funcionar los enlaces
const certificateFiles = import.meta.glob<string>('@/assets/certificados/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

function certificateImage(id: string): string | null {
  return (
    Object.entries(certificateFiles).find(([path]) => path.endsWith(`/${id}.webp`))?.[1] ?? null
  )
}

export const certifications: Certification[] = certificationList.map((certification) => ({
  ...certification,
  image: certificateImage(certification.id),
}))
