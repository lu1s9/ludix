const MAX_SIDE = 1024
const JPEG_QUALITY = 0.8

/** Checks JPEG magic bytes (SOI marker FF D8 followed by a marker byte FF). */
export function isJpegBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
}

/** Verifies that a Blob genuinely begins with JPEG magic bytes, not just a declared MIME type. */
export async function isValidJpegBlob(blob: Blob): Promise<boolean> {
  if (blob.size < 3) return false
  const header = new Uint8Array(await blob.slice(0, 3).arrayBuffer())
  return isJpegBytes(header)
}

/** Scales a size down to fit a square of `maxSide`, keeping the aspect ratio. Never scales up. */
export function fitWithin(
  width: number,
  height: number,
  maxSide: number,
): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/**
 * Turns an image file into a small JPEG data URI, so activities stay light
 * in storage and in exported files. Rejects if the file is not a readable image.
 */
export async function compressImage(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file)
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_SIDE)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas is not available')
    // JPEG has no transparency; paint white so transparent areas do not turn black.
    context.fillStyle = '#fff'
    context.fillRect(0, 0, width, height)
    context.drawImage(bitmap, 0, 0, width, height)
    return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
  } finally {
    bitmap.close()
  }
}
