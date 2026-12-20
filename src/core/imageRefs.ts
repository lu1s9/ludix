/**
 * Images are stored in activities under properties named `image`, either as
 * a data URI (kept on the device, embedded in exports) or as a URL (kept in
 * cloud storage). These helpers convert between the two without knowing the
 * shape of each activity type.
 */

/** Only base64-encoded raster images are accepted as embedded data URIs (no SVG). */
export const DATA_IMAGE_PATTERN = /^data:image\/(?:jpeg|png|webp|gif);base64,/

export const isDataImage = (image: string) => DATA_IMAGE_PATTERN.test(image)
export const isRemoteImage = (image: string) => /^https?:\/\//.test(image)

/**
 * Returns a deep copy of `value` where every `image` string has been passed
 * through `replace`. Identical images are replaced once and share the result.
 */
export async function mapImages<T>(
  value: T,
  replace: (image: string) => Promise<string>,
): Promise<T> {
  const cache = new Map<string, Promise<string>>()
  const once = (image: string) => {
    if (!cache.has(image)) cache.set(image, replace(image))
    return cache.get(image)!
  }

  const walk = async (node: unknown, property?: string): Promise<unknown> => {
    if (typeof node === 'string') return property === 'image' ? once(node) : node
    if (Array.isArray(node)) return Promise.all(node.map((item) => walk(item)))
    if (node && typeof node === 'object') {
      const entries = await Promise.all(
        Object.entries(node).map(async ([key, item]) => [key, await walk(item, key)] as const),
      )
      return Object.fromEntries(entries)
    }
    return node
  }

  return (await walk(value)) as T
}

/**
 * Collects every non-empty `image` string found anywhere inside `value`,
 * preserving first-seen order without duplicates.
 */
export function collectImages(value: unknown): string[] {
  const seen = new Set<string>()
  const walk = (node: unknown, property?: string) => {
    if (typeof node === 'string') {
      if (property === 'image' && node) seen.add(node)
    } else if (Array.isArray(node)) {
      for (const item of node) walk(item)
    } else if (node && typeof node === 'object') {
      for (const [key, item] of Object.entries(node)) walk(item, key)
    }
  }
  walk(value)
  return [...seen]
}

/**
 * Returns a deep copy of `value` where every `image` string that `keep`
 * rejects has been emptied. Used on activities that come from someone else.
 */
export function keepImages<T>(value: T, keep: (image: string) => boolean): T {
  const walk = (node: unknown, property?: string): unknown => {
    if (typeof node === 'string') return property !== 'image' || keep(node) ? node : ''
    if (Array.isArray(node)) return node.map((item) => walk(item))
    if (node && typeof node === 'object') {
      return Object.fromEntries(Object.entries(node).map(([key, item]) => [key, walk(item, key)]))
    }
    return node
  }
  return walk(value) as T
}
