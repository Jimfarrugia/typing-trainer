export const CUSTOM_MAX = 200_000

/** Make pasted prose typeable: straight quotes, ASCII dashes, no accents, single spaces. */
export function normalize(t: string): string {
  return t
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„‟″«»]/g, '"')
    .replace(/[‐‑‒–—―−]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/[^\x20-\x7e]/g, '')
    .trim()
}

/** Split into pages of about `size` chars, preferring sentence ends, then spaces. */
export function splitPages(text: string, size = 350): string[] {
  const pages: string[] = []
  let i = 0
  while (i < text.length) {
    if (text.length - i <= size * 1.3) {
      pages.push(text.slice(i).trim())
      break
    }
    const chunk = text.slice(i, i + size)
    let cut = Math.max(chunk.lastIndexOf('. '), chunk.lastIndexOf('? '), chunk.lastIndexOf('! '), chunk.lastIndexOf('." '))
    if (cut < size * 0.5) cut = chunk.lastIndexOf(' ')
    if (cut <= 0) cut = size - 1
    if (chunk[cut] === '.' && chunk[cut + 1] === '"') cut++
    pages.push(text.slice(i, i + cut + 1).trim())
    i += cut + 1
    while (text[i] === ' ') i++
  }
  return pages.filter(Boolean)
}
