// Tailwind class lists shared by the editor and the activity editors.
// The focus ring is global (style.css), so nothing here sets one, except for
// labels that wrap a hidden file input.

export const inputClass =
  'min-h-11 w-full rounded-btn border border-line-strong bg-white px-3 py-2.5 text-[15px] text-ink placeholder:text-ink-faint focus:border-ink'

/** The activity title: a large field that looks like text until it is used. */
export const titleInputClass =
  'min-h-11 w-full rounded-btn border border-transparent bg-transparent px-2.5 py-1.5 font-display text-2xl font-bold text-ink placeholder:text-ink-faint hover:border-line-strong focus:border-ink focus:bg-white'

export const cardClass = 'rounded-card border border-line bg-white p-5'

/** The small label above a field. */
export const fieldLabelClass = 'text-[13px] font-semibold text-ink-muted'

const buttonBase =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-btn px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50'

/** Main action. */
export const primaryButtonClass = `${buttonBase} bg-ink text-white`
export const secondaryButtonClass = `${buttonBase} border border-line-strong bg-white text-ink hover:bg-sand`
export const ghostButtonClass = `${buttonBase} text-ink hover:bg-sand`

export const linkButtonClass =
  'inline-flex min-h-11 cursor-pointer items-center rounded-btn px-2 text-sm font-semibold text-ink underline underline-offset-4 hover:bg-sand'

export const dangerButtonClass =
  'inline-flex min-h-11 cursor-pointer items-center rounded-btn px-2 text-sm font-semibold text-danger hover:bg-danger-soft'

/** Shows the focus ring on a label whose file input is visually hidden. */
export const fileLabelFocusClass =
  'has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink'

/** The wide dashed button that adds a new block (question, pair, group…). */
export const addBlockClass =
  'flex min-h-13 w-full cursor-pointer items-center justify-center rounded-row border-2 border-dashed border-line-strong px-4 font-semibold text-ink hover:border-ink hover:bg-white'

/** A warning about what was written; always worded, never colour alone. */
export const warningClass = 'mt-2 rounded-cell bg-warn-soft px-3 py-2 text-sm font-medium text-warn'

export const checkboxClass = 'size-5 flex-none accent-ink'

/** A checkbox or radio with its text, tall enough to touch. */
export const checkLabelClass = 'flex min-h-11 items-center gap-2.5'

/** A segmented control: the tray, and each of its buttons. */
export const segmentTrayClass = 'flex gap-1 rounded-btn bg-sand p-[3px]'
export const segmentClass =
  'min-h-[38px] flex-1 cursor-pointer rounded-cell px-3 text-sm aria-pressed:bg-white aria-pressed:font-bold aria-pressed:text-ink aria-[pressed=false]:font-medium aria-[pressed=false]:text-ink-muted aria-[pressed=false]:hover:text-ink'

/** Attributes of the line icons drawn inline (24×24, stroke 2, rounded). */
export const iconAttrs = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
  'aria-hidden': true,
} as const
