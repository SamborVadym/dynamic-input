import { afterEach, describe, expect, it } from '@jest/globals'
import { getSelectionOffsets, setCaretOffset } from './caret'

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
