// How the tag field reads what is typed or pasted into it.

const SEPARATOR = /[,\n\r]+/

/** The words in a text: one per comma or line break, trimmed, without the empty ones. */
export function splitTags(text: string): string[] {
  return text
    .split(SEPARATOR)
    .map((word) => word.trim())
    .filter(Boolean)
}

/** Whether a text holds a separator, so it is a list and not part of one word. */
export function hasSeveralTags(text: string): boolean {
  return SEPARATOR.test(text)
}
