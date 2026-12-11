import { afterEach, describe, expect, it } from '@jest/globals'
import { anchorRect, caretLine, caretRect, getSelectionOffsets, hasOnlyText, hasRangeSelection, revealAnchor, scrollRectIntoView, setCaretOffset } from '../../src/lib/caret'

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

const rect = (top: number, bottom: number) => ({ top, bottom, height: bottom - top }) as DOMRect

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

const rectList = (...rects: DOMRect[]) => Object.assign([...rects], { item: (i: number) => rects[i] }) as unknown as DOMRectList

describe('anchorRect', () => {
  it('joins the last box of the previous sibling (the new tag) with the first box of the span', () => {
    const tag = document.createElement('span')
    const element = editable('')
    document.body.insertBefore(tag, element)
    tag.getClientRects = () => rectList(rect(0, 32), rect(100, 132))
    element.getClientRects = () => rectList(rect(106, 126))
    expect(anchorRect(element)).toMatchObject({ top: 100, bottom: 132 })
  })

  it('ignores zero-height boxes (empty span in Safari) and works without a previous sibling', () => {
    const element = editable('')
    element.getClientRects = () => rectList(rect(50, 50))
    expect(anchorRect(element)).toBeUndefined()
    element.getClientRects = () => rectList(rect(50, 70))
    expect(anchorRect(element)).toMatchObject({ top: 50, bottom: 70 })
  })
})

describe('caretRect', () => {
  it('uses the caret range rect when it has a size', () => {
    const element = editable('abc')
    setCaretOffset(element, 1)
    const caret = rect(1, 21)
    const range = window.getSelection()?.getRangeAt(0) as Range
    range.getClientRects = () => rectList(caret)
    expect(caretRect(element)).toBe(caret)
  })

  it('falls back to the anchor when the caret rect is empty or zero-sized', () => {
    const element = editable('')
    element.getClientRects = () => rectList(rect(5, 25))
    setCaretOffset(element, 0)
    const range = window.getSelection()?.getRangeAt(0) as Range
    range.getClientRects = () => rectList(rect(0, 0))
    expect(caretRect(element)).toMatchObject({ top: 5, bottom: 25 })
  })

  it('falls back to the anchor without any selection, or when the selection is elsewhere', () => {
    const element = editable('abc')
    element.getClientRects = () => rectList(rect(5, 25))
    window.getSelection()?.removeAllRanges()
    expect(caretRect(element)).toMatchObject({ top: 5, bottom: 25 })
    setCaretOffset(editable('other'), 1)
    expect(caretRect(element)).toMatchObject({ top: 5, bottom: 25 })
  })
})

describe('hasOnlyText', () => {
  it('accepts an empty element or a single text node', () => {
    const element = document.createElement('span')
    expect(hasOnlyText(element)).toBe(true)
    element.textContent = 'abc'
    expect(hasOnlyText(element)).toBe(true)
  })

  it('rejects elements and split text nodes', () => {
    const element = document.createElement('span')
    element.innerHTML = 'a<b>b</b>'
    expect(hasOnlyText(element)).toBe(false)
    element.innerHTML = '<br>'
    expect(hasOnlyText(element)).toBe(false)
    element.replaceChildren(document.createTextNode('a'), document.createTextNode('b'))
    expect(hasOnlyText(element)).toBe(false)
  })
})

describe('hasRangeSelection', () => {
  it('is false without a selection or with a collapsed caret', () => {
    expect(hasRangeSelection()).toBe(false)
    setCaretOffset(editable('abc'), 1)
    expect(hasRangeSelection()).toBe(false)
  })

  it('is true when text is selected', () => {
    const element = editable('abc')
    window.getSelection()?.selectAllChildren(element)
    expect(hasRangeSelection()).toBe(true)
  })
})

describe('revealAnchor', () => {
  const rectOf = (top: number, bottom: number) =>
    ({ top, bottom, height: bottom - top, left: 0, right: 10, width: 10 }) as DOMRect

  it('scrolls the container to the span, or does nothing when it has no box', () => {
    const container = document.createElement('div')
    const element = document.createElement('span')
    container.append(element)
    document.body.append(container)
    container.getBoundingClientRect = () => rectOf(0, 100)
    revealAnchor(container, element)
    expect(container.scrollTop).toBe(0)
    element.getClientRects = () => [rectOf(150, 170)] as unknown as DOMRectList
    revealAnchor(container, element)
    expect(container.scrollTop).toBe(86)
  })
})
