// Conjuntos de clases del DS Personal que se repiten en varios componentes.
// Mismos nombres y valores que en la página de ejemplos del artefacto.

/** Texto con el degradado azul de los títulos */
export const gradientText = 'bg-radial-blue bg-clip-text text-transparent'

/** Enlace de menú: azul y semibold con el hover (solo con ratón) */
export const navLink =
  'font-text font-normal text-gray-800 dark:text-white no-underline cursor-pointer transition hover:text-blue-600 dark:hover:text-blue-400 hover:font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded-sm'

/** Enlace de menú seleccionado (sección que se está viendo) */
export const navLinkActive =
  'font-text font-bold text-blue-600 dark:text-blue-400 no-underline cursor-pointer transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded-sm'

/** Título h2 de sección: Cormorant con el degradado azul */
export const sectionTitle =
  'font-title text-4xl sm:text-5xl leading-tight font-semibold w-fit max-w-full m-0 text-balance bg-radial-blue bg-clip-text text-transparent'

/** Tarjeta rellena (sin borde) */
export const filledCard = 'min-w-0 p-6 rounded-lg bg-gray-100 dark:bg-gray-800'

/** Botón redondo de 40px con un icono SVG de 20px */
export const iconButton =
  'inline-flex items-center justify-center size-10 p-0 border-0 rounded-full bg-transparent text-gray-800 dark:text-white cursor-pointer no-underline transition hover:bg-gray-700 hover:text-white hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 motion-reduce:hover:translate-y-0'

/** Botón principal: 160 × 40px, fondo blue-600 y blue-700 con el hover (blanco sobre blue-500 no llega a 4,5:1) */
export const primaryButton =
  'inline-flex items-center justify-center gap-2 w-40 h-10 px-4 border-0 rounded-lg font-text text-sm font-bold cursor-pointer no-underline transition bg-blue-600 text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'
