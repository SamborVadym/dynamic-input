/** Caret helpers for a contentEditable element that holds plain text only. */

export type Selection = { start: number; end: number }

const offsetOf = (element: HTMLElement, node: Node, offset: number): number => {
  const range = document.createRange()
  range.selectNodeContents(element)
  range.setEnd(node, offset)
  return range.toString().length
}

/** Selection inside the element as text offsets, or null when it is elsewhere. */
export const getSelectionOffsets = (element: HTMLElement): Selection | null => {
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0) return null
  const range = selection.getRangeAt(0)
  if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) return null
  return {
    start: offsetOf(element, range.startContainer, range.startOffset),
    end: offsetOf(element, range.endContainer, range.endOffset),
  }
}

/** Puts a collapsed caret at a text offset inside the element. */
export const setCaretOffset = (element: HTMLElement, offset: number): void => {
  const selection = window.getSelection()
  if (!selection) return
  const range = document.createRange()
  const text = element.firstChild
  if (text?.nodeType === Node.TEXT_NODE) {
    range.setStart(text, Math.min(offset, text.textContent?.length ?? 0))
  } else {
    range.setStart(element, 0)
  }
  range.collapse(true)
  selection.removeAllRanges()
  selection.addRange(range)
}
