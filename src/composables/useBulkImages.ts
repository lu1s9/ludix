// The queue of a bulk image upload: the files are adjusted one after another
// and each one becomes a new item of the list as soon as it is ready. The
// person keeps editing meanwhile, so the list is read again at every step and
// items are only ever added to it, never written back from a copy.
import { computed, getCurrentScope, onScopeDispose, ref } from 'vue'
import { bulkRoom, sortByFileName, summarizeBulk, type BulkFile } from '@/core/bulkImages'
import { compressImage } from '@/core/images'
import { fitToLimit } from '@/core/limits'

/** The list a bulk upload adds to. */
export interface BulkTarget<T extends { id: string }> {
  /** The list as it is now. */
  list: () => T[]
  /** An item nobody has started: the first image added takes its place. */
  isBlank: (item: T) => boolean
  /** How many items fit. */
  max: number
  /** A new item with this image and, when it is not empty, this text. */
  create: (image: string, text: string) => T
}

export function createBulkImages<T extends { id: string }, F extends { name: string }>(
  target: BulkTarget<T>,
  adjust: (file: F) => Promise<string>,
) {
  /** Every file since the queue was last empty, in the order they are adjusted. */
  const files = ref<BulkFile[]>([])
  const running = ref(false)
  /** Ids of the items added since the queue was last empty. */
  const addedIds = ref<string[]>([])
  /** Whether the items nobody started are still there to be replaced. */
  const replaceBlanks = ref(true)

  const waiting: { file: F; text: string; report: BulkFile }[] = []
  let cancelled = false

  const room = () => bulkRoom(target.list(), target.isBlank, target.max, replaceBlanks.value)
  const fits = <E>(entry: E) => fitToLimit(target.max - room(), target.max, [entry]).added.length

  async function run() {
    running.value = true
    for (let entry = waiting.shift(); entry && !cancelled; entry = waiting.shift()) {
      const { file, text, report } = entry
      // A file that does not fit is not adjusted: it is only reported.
      if (!fits(entry)) {
        report.status = 'limit'
        continue
      }
      report.status = 'adjusting'
      let image: string
      try {
        image = await adjust(file)
      } catch {
        if (cancelled) return
        report.status = 'unreadable'
        continue
      }
      if (cancelled) return
      // The list may have changed while the file was being adjusted.
      if (!fits(entry)) {
        report.status = 'limit'
        continue
      }
      const list = target.list()
      if (replaceBlanks.value) {
        for (let index = list.length - 1; index >= 0; index--) {
          if (target.isBlank(list[index])) list.splice(index, 1)
        }
        replaceBlanks.value = false
      }
      const item = target.create(image, text)
      list.push(item)
      addedIds.value.push(item.id)
      report.status = 'added'
    }
    running.value = false
  }

  /**
   * Adds files to the queue, ordered by name among themselves. `textOf` gives
   * the text of the item of each file (empty for none).
   */
  function enqueue(incoming: readonly F[], textOf: (file: F) => string) {
    if (cancelled || incoming.length === 0) return
    if (!running.value) clear()
    for (const file of sortByFileName(incoming)) {
      files.value.push({ name: file.name, status: 'waiting' })
      // The reactive entry, so a change of status is seen.
      waiting.push({ file, text: textOf(file), report: files.value[files.value.length - 1] })
    }
    if (!running.value) void run()
  }

  /** Forgets the report of the last upload. What was added stays in the list. */
  function clear() {
    if (running.value) return
    files.value = []
    addedIds.value = []
    replaceBlanks.value = true
  }

  /** Stops for good: nothing else is adjusted or written. For when the editor is left. */
  function cancel() {
    cancelled = true
    waiting.length = 0
    running.value = false
  }

  return {
    files,
    running,
    addedIds,
    /** How many more images fit right now. */
    room,
    max: target.max,
    summary: computed(() => summarizeBulk(files.value)),
    enqueue,
    clear,
    cancel,
  }
}

export type BulkImages = ReturnType<typeof createBulkImages<{ id: string }, File>>

/** The bulk upload of an editor: images are made small as everywhere else, and it stops with the editor. */
export function useBulkImages<T extends { id: string }>(target: BulkTarget<T>) {
  const bulk = createBulkImages<T, File>(target, compressImage)
  if (getCurrentScope()) onScopeDispose(bulk.cancel)
  return bulk
}
