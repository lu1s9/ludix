/**
 * A word as it is written in a puzzle grid: uppercase letters only, without
 * accents, spaces or punctuation. "Ñ" is kept, since it is its own letter.
 */
export function normalizeWord(text: string): string {
  const KEEP = '\u0001'
  return text
    .normalize('NFC')
    .toUpperCase()
    .replace(/Ñ/g, KEEP)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(new RegExp(KEEP, 'g'), 'Ñ')
    .replace(/[^A-ZÑ]/g, '')
}
