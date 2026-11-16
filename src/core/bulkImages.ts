// Adding many images at once (memory and matching): each image becomes a new
// pair. The rules that do not need the browser live here; the queue that
// adjusts the files one by one is in composables/useBulkImages.ts.

/** Where a file of a bulk upload is: still to do, being made smaller, or how it ended. */
export type BulkFileStatus = 'waiting' | 'adjusting' | 'added' | 'unreadable' | 'limit'

export interface BulkFile {
  name: string
  status: BulkFileStatus
}

/** Why a file did not become a pair: it could not be read, or the activity was full. */
export type BulkLeftOutReason = 'unreadable' | 'limit'

export interface BulkSummary {
  added: number
  total: number
  /** The files that did not become a pair, in order. */
  leftOut: { name: string; reason: BulkLeftOutReason }[]
  /** Some file was left out because the activity reached its limit. */
  overLimit: boolean
}

/**
 * The text a file name gives to a card: "oso-polar.jpg" → "oso polar". No
 * extension; hyphens and underscores become spaces. Empty when nothing is left.
 */
export function textFromFileName(name: string): string {
  return (
    name
      // Some file systems write accents as separate marks; a text field would count them twice.
      .normalize('NFC')
      .replace(/\.[^.]*$/, '')
      .replace(/[-_\s]+/g, ' ')
      .trim()
  )
}

const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/**
 * A copy ordered by file name, the way a file manager shows them ("img2"
 * before "img10"). Files of the same name keep the order they came in.
 */
export function sortByFileName<F extends { name: string }>(files: readonly F[]): F[] {
  return [...files].sort((a, b) => byName.compare(a.name, b.name))
}

/**
 * How many more items fit in a list. While `replaceBlanks` holds, the items
 * nobody has started do not count: the first image added takes their place.
 */
export function bulkRoom<T>(
  list: readonly T[],
  isBlank: (item: T) => boolean,
  max: number,
  replaceBlanks: boolean,
): number {
  const taken = replaceBlanks ? list.filter((item) => !isBlank(item)).length : list.length
  return Math.max(0, max - taken)
}

/** What a bulk upload did so far: how many were added and exactly what was left out. */
export function summarizeBulk(files: readonly BulkFile[]): BulkSummary {
  const leftOut = files.flatMap(({ name, status }) =>
    status === 'unreadable' || status === 'limit' ? [{ name, reason: status }] : [],
  )
  return {
    added: files.filter((file) => file.status === 'added').length,
    total: files.length,
    leftOut,
    overLimit: leftOut.some((file) => file.reason === 'limit'),
  }
}
