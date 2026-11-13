// Tailwind class lists shared by the activity editors.

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'

export const inputClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600'

export const cardClass = 'rounded-xl border border-slate-200 bg-white p-4'

export const linkButtonClass = `rounded text-sm font-medium text-indigo-700 hover:underline ${focusRing}`

export const dangerButtonClass = `rounded text-sm font-medium text-red-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline`

/** The wide dashed button that adds a new block (question, pair, group…). */
export const addBlockClass = `w-full rounded-xl border-2 border-dashed border-slate-300 px-4 py-3 font-medium text-indigo-700 hover:border-indigo-400 hover:bg-indigo-50 ${focusRing}`

export const checkboxClass = 'size-5 flex-none accent-indigo-600'
