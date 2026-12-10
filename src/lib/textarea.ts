/** Native auto-sizing of form fields (Chrome 123+, Safari 26.2+, Firefox 150+). */
export const supportsFieldSizing = (): boolean =>
  typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('field-sizing', 'content')

/** The field is single-paragraph: pasted line breaks become spaces. */
export const sanitizeInput = (text: string): string => text.replace(/\r?\n/g, ' ')

/** Fallback for browsers without field-sizing: grow the textarea to fit its content. */
export const fitHeight = (element: HTMLTextAreaElement): void => {
  element.style.height = 'auto'
  element.style.height = `${element.scrollHeight}px`
}
