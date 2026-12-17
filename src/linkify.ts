export interface TextPart {
  text: string
  /** Solo si es un enlace */
  href?: string
}

// Solo https:// y correos: ningún otro tipo de enlace (javascript:, data:…) se convierte
const LINK = /https:\/\/[^\s<>"]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g

/** Parte un texto en trozos normales y enlaces, para pintarlo sin insertar HTML */
export function linkify(text: string): TextPart[] {
  const parts: TextPart[] = []
  let end = 0
  for (const match of text.matchAll(LINK)) {
    // La puntuación final es de la frase, no del enlace
    const link = match[0].replace(/[.,;:!?)\]»'*]+$/, '')
    if (match.index > end) parts.push({ text: text.slice(end, match.index) })
    parts.push({ text: link, href: link.startsWith('https://') ? link : `mailto:${link}` })
    end = match.index + link.length
  }
  if (end < text.length) parts.push({ text: text.slice(end) })
  return parts
}
