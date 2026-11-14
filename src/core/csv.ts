/**
 * Parses delimited text into rows of cells. Works for CSV files and for
 * cells pasted from a spreadsheet: the delimiter (comma, semicolon or tab)
 * is detected from the first line. Quoted cells may contain delimiters,
 * line breaks and doubled quotes. Cells are trimmed; blank rows are dropped.
 */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, '')
  const delimiter = detectDelimiter(source)
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  const endCell = () => {
    row.push(cell.trim())
    cell = ''
  }
  const endRow = () => {
    endCell()
    if (row.some((value) => value !== '')) rows.push(row)
    row = []
  }

  for (let index = 0; index < source.length; index++) {
    const char = source[index]
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        cell += '"'
        index++
      } else if (char === '"') {
        quoted = false
      } else {
        cell += char
      }
    } else if (char === '"' && cell.trim() === '') {
      // A quote only opens a quoted cell at its start.
      cell = ''
      quoted = true
    } else if (char === delimiter) {
      endCell()
    } else if (char === '\n') {
      endRow()
    } else if (char !== '\r') {
      cell += char
    }
  }
  endRow()
  return rows
}

function detectDelimiter(text: string): string {
  // Look at the first line, without whatever sits inside complete quotes.
  const firstLine = text.split('\n', 1)[0].replace(/"(?:[^"]|"")*"/g, '')
  const count = (delimiter: string) => firstLine.split(delimiter).length - 1
  // Tab first: text pasted from a spreadsheet may well contain commas.
  return ['\t', ';', ','].reduce((best, candidate) =>
    count(candidate) > count(best) ? candidate : best,
  )
}

/** Decodes a file as UTF-8, or as Windows-1252 when it is not valid UTF-8 (older Excel exports). */
export function decodeText(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}
