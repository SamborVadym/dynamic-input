import { afterEach, describe, expect, it } from '@jest/globals'
import { caretLine, caretRect, getSelectionOffsets, scrollRectIntoView, setCaretOffset } from './caret'

const editable = (text: string) => {
  const element = document.createElement('span')
  element.textContent = text
  document.body.append(element)
  return element
}

afterEach(() => {
  document.body.innerHTML = ''
  window.getSelection()?.removeAllRanges()
})

describe('caret helpers', () => {
  it('sets and reads a caret offset', () => {
    const element = editable('hello')
    setCaretOffset(element, 3)
    expect(getSelectionOffsets(element)).toEqual({ start: 3, end: 3 })
  })

  it('clamps the offset to the text length', () => {
    const element = editable('hi')
    setCaretOffset(element, 10)
    expect(getSelectionOffsets(element)).toEqual({ start: 2, end: 2 })
  })

  it('works on an empty element', () => {
    const element = editable('')
    setCaretOffset(element, 4)
    expect(getSelectionOffsets(element)).toEqual({ start: 0, end: 0 })
  })

  it('reads a non-collapsed selection', () => {
    const element = editable('hello')
    const range = document.createRange()
    range.setStart(element.firstChild as Text, 1)
    range.setEnd(element.firstChild as Text, 4)
    window.getSelection()?.addRange(range)
    expect(getSelectionOffsets(element)).toEqual({ start: 1, end: 4 })
  })

  it('returns null when the selection is outside the element', () => {
    const element = editable('hello')
    const other = editable('other')
    setCaretOffset(other, 1)
    expect(getSelectionOffsets(element)).toBeNull()
  })

  it('returns null without any selection', () => {
    expect(getSelectionOffsets(editable('x'))).toBeNull()
  })
})

const rect = (top: number, bottom: number) => ({ top, bottom }) as DOMRect

const scroller = (top: number, bottom: number, scrollTop = 0) => {
  const element = document.createElement('div')
  element.getBoundingClientRect = () => rect(top, bottom)
  element.scrollTop = scrollTop
  return element
}

describe('scrollRectIntoView', () => {
  it('does not scroll when the rect is already visible (e.g. more tags on a visible line)', () => {
    const container = scroller(0, 200, 50)
    scrollRectIntoView(container, rect(100, 120))
    scrollRectIntoView(container, rect(100, 120))
    scrollRectIntoView(container, rect(100, 120))
    expect(container.scrollTop).toBe(50)
  })

  it('scrolls down just enough to show the rect plus the margin', () => {
    const container = scroller(0, 200, 10)
    scrollRectIntoView(container, rect(190, 210), 20)
    expect(container.scrollTop).toBe(40)
  })

  it('scrolls up when the rect is above the view', () => {
    const container = scroller(0, 200, 100)
    scrollRectIntoView(container, rect(-30, -10), 20)
    expect(container.scrollTop).toBe(50)
  })
})

describe('caretLine', () => {
  it('measures in content coordinates, independent of scroll', () => {
    expect(caretLine(scroller(100, 300, 0), rect(150, 170))).toBe(50)
    expect(caretLine(scroller(100, 300, 40), rect(110, 130))).toBe(50)
  })
})

describe('caretRect', () => {
  it('falls back to the element rects when the range has none', () => {
    const element = editable('')
    const last = rect(5, 25)
    element.getClientRects = () => ({ length: 2, 0: rect(0, 1), 1: last }) as unknown as DOMRectList
    setCaretOffset(element, 0)
    expect(caretRect(element)).toBe(last)
  })

  it('uses the caret range rect when available', () => {
    const element = editable('abc')
    setCaretOffset(element, 1)
    const caret = rect(1, 2)
    const range = window.getSelection()?.getRangeAt(0) as Range
    range.getClientRects = () => ({ length: 1, 0: caret }) as unknown as DOMRectList
    expect(caretRect(element)).toBe(caret)
  })
})
