/** The field is single-paragraph: pasted line breaks become spaces. */
export const sanitizeInput = (text: string): string => text.replace(/\r?\n/g, ' ')

/** Inserts text at a position, replacing an optional selection. */
export const insertAt = (value: string, text: string, start: number, end = start): string =>
  value.slice(0, start) + text + value.slice(end)
