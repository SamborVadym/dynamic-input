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

/** Client rect of the caret, or of the end of the element when the caret has no rect (empty span). */
export const caretRect = (element: HTMLElement): DOMRect | undefined => {
  const selection = window.getSelection()
  const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : undefined
  // jsdom has no Range#getClientRects.
  const rect =
    range && element.contains(range.startContainer) && typeof range.getClientRects === 'function'
      ? range.getClientRects()[0]
      : undefined
  if (rect) return rect
  const rects = element.getClientRects()
  return rects[rects.length - 1]
}

/** Scrolls the container just enough to show the rect plus a margin (room for padding and tags). */
export const scrollRectIntoView = (container: HTMLElement, rect: DOMRect, margin = 20): void => {
  const view = container.getBoundingClientRect()
  if (rect.bottom + margin > view.bottom) container.scrollTop += rect.bottom + margin - view.bottom
  else if (rect.top - margin < view.top) container.scrollTop -= view.top - (rect.top - margin)
}

/** Caret line position in content coordinates, independent of the current scroll. */
export const caretLine = (container: HTMLElement, rect: DOMRect): number =>
  Math.round(rect.top - container.getBoundingClientRect().top + container.scrollTop)
