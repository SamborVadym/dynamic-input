/** Caret helpers for a contentEditable element that holds plain text only. */

import type { SelectionOffsets } from '../types/caret'

const offsetOf = (element: HTMLElement, node: Node, offset: number): number => {
  const range = document.createRange()
  range.selectNodeContents(element)
  range.setEnd(node, offset)
  return range.toString().length
}

/** Selection inside the element as text offsets, or null when it is elsewhere. */
export const getSelectionOffsets = (element: HTMLElement): SelectionOffsets | null => {
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0) return null
  const range = selection.getRangeAt(0)
  if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) return null
  return {
    start: offsetOf(element, range.startContainer, range.startOffset),
    end: offsetOf(element, range.endContainer, range.endOffset),
  }
}

/** True while the user has a range selected (e.g. dragged over committed text to copy it). */
export const hasRangeSelection = (): boolean => {
  const selection = window.getSelection()
  return !!selection && selection.rangeCount > 0 && !selection.isCollapsed
}

/**
 * True when the element holds at most one text node and nothing else. Rich edits
 * (Ctrl+B, dropped HTML, some extensions) add elements that must not stay in the field.
 */
export const hasOnlyText = (element: HTMLElement): boolean => {
  const nodes = element.childNodes
  return nodes.length === 0 || (nodes.length === 1 && element.firstChild?.nodeType === Node.TEXT_NODE)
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

const hasSize = (rect: DOMRect | undefined): rect is DOMRect => !!rect && rect.height > 0

const union = (rects: DOMRect[]): DOMRect | undefined => {
  if (rects.length === 0) return undefined
  const top = Math.min(...rects.map((rect) => rect.top))
  const bottom = Math.max(...rects.map((rect) => rect.bottom))
  return { top, bottom, height: bottom - top } as DOMRect
}

/**
 * Where the editable span starts: the end of whatever sits right before it (the tag just
 * inserted, or text) joined with the span's first line box. Uses element boxes only, which
 * every browser reports reliably, unlike caret rects in an empty contentEditable (Safari
 * returns an empty or zero rect there).
 */
export const anchorRect = (element: HTMLElement): DOMRect | undefined => {
  const previous = element.previousElementSibling?.getClientRects()
  const rects = [previous?.[previous.length - 1], element.getClientRects()[0]].filter(hasSize)
  return union(rects)
}

/** Client rect of the caret; falls back to the anchor when the browser gives no usable caret rect. */
export const caretRect = (element: HTMLElement): DOMRect | undefined => {
  const selection = window.getSelection()
  const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : undefined
  // jsdom has no Range#getClientRects.
  const rect =
    range && element.contains(range.startContainer) && typeof range.getClientRects === 'function'
      ? range.getClientRects()[0]
      : undefined
  return hasSize(rect) ? rect : anchorRect(element)
}

/** Scrolls the container just enough to show the rect plus a margin (room for padding and tags). */
export const scrollRectIntoView = (container: HTMLElement, rect: DOMRect, margin = 16): void => {
  const view = container.getBoundingClientRect()
  if (rect.bottom + margin > view.bottom) container.scrollTop += rect.bottom + margin - view.bottom
  else if (rect.top - margin < view.top) container.scrollTop -= view.top - (rect.top - margin)
}

/** Caret line position in content coordinates, independent of the current scroll. */
export const caretLine = (container: HTMLElement, rect: DOMRect): number =>
  Math.round(rect.top - container.getBoundingClientRect().top + container.scrollTop)

/** Scrolls the container to the spot where the editable span starts (e.g. a tag just inserted). */
export const revealAnchor = (container: HTMLElement, element: HTMLElement, margin?: number): void => {
  const rect = anchorRect(element)
  if (rect) scrollRectIntoView(container, rect, margin)
}
