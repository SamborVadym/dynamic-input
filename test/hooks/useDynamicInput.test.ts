import { describe, expect, it, jest } from '@jest/globals'
import { act, renderHook } from '@testing-library/react'
import type { ClipboardEvent, FormEvent, KeyboardEvent } from 'react'
import { toTemplate } from '../../src/lib/segments'
import type { Segment } from '../../src/types/segment'
import { useDynamicInput } from '../../src/hooks/useDynamicInput'

// Without a rendered element the hook treats the caret as being at the end of the typed text.
const inputEvent = (textContent: string) => {
  const span = document.createElement('span')
  span.textContent = textContent
  return { currentTarget: span } as unknown as FormEvent<HTMLSpanElement>
}

const keyEvent = (key: string, extra: object = {}) => {
  const preventDefault = jest.fn()
  return { event: { key, preventDefault, ...extra } as unknown as KeyboardEvent<HTMLSpanElement>, preventDefault }
}

const pasteEvent = (text: string) => {
  const preventDefault = jest.fn()
  const event = { preventDefault, clipboardData: { getData: () => text } }
  return { event: event as unknown as ClipboardEvent<HTMLSpanElement>, preventDefault }
}

const setup = () => {
  const onChange = jest.fn<(value: Segment[]) => void>()
  const hook = renderHook(() => useDynamicInput(onChange))
  const lastValue = () => toTemplate(onChange.mock.lastCall?.[0] ?? [])
  return { ...hook, onChange, lastValue }
}

describe('useDynamicInput', () => {
  it('starts empty', () => {
    const { result } = renderHook(() => useDynamicInput())
    expect(result.current.segments).toEqual([])
    expect(result.current.inputText).toBe('')
    expect(result.current.isEmpty).toBe(true)
  })

  it('updates text and reports it', () => {
    const { result, lastValue } = setup()
    act(() => result.current.handleInput(inputEvent('hello')))
    expect(result.current.inputText).toBe('hello')
    expect(result.current.isEmpty).toBe(false)
    expect(lastValue()).toBe('hello')
  })

  it('keeps only the text when the edit added markup', () => {
    const { result, lastValue } = setup()
    const span = document.createElement('span')
    span.innerHTML = 'ab<b>cd</b><img alt="x">'
    act(() => result.current.handleInput({ currentTarget: span } as unknown as FormEvent<HTMLSpanElement>))
    expect(result.current.inputText).toBe('abcd')
    expect(lastValue()).toBe('abcd')
  })

  it('appends a tag at the end when no input element is attached', () => {
    const { result, lastValue } = setup()
    act(() => result.current.handleInput(inputEvent('Hi ')))
    act(() => result.current.addTag('React'))
    expect(result.current.inputText).toBe('')
    expect(lastValue()).toBe('Hi {{React}}')
  })

  it('removes a tag by id and merges surrounding text', () => {
    const { result, lastValue } = setup()
    act(() => result.current.handleInput(inputEvent('a ')))
    act(() => result.current.addTag('X'))
    act(() => result.current.handleInput(inputEvent('b')))
    act(() => result.current.addTag('Y'))
    const x = result.current.segments.find((segment) => segment.value === 'X')
    act(() => result.current.removeTag(x?.id ?? ''))
    expect(result.current.segments.map((segment) => segment.value)).toEqual(['a b', 'Y'])
    expect(lastValue()).toBe('a b{{Y}}')
  })

  it('backspace at the start removes the last tag and prevents default', () => {
    const { result } = setup()
    act(() => result.current.addTag('X'))
    const { event, preventDefault } = keyEvent('Backspace')
    act(() => result.current.handleKeyDown(event))
    expect(preventDefault).toHaveBeenCalled()
    expect(result.current.segments).toEqual([])
  })

  it.each([
    ['another key', keyEvent('a')],
    ['backspace with the caret after typed text', keyEvent('Backspace')],
  ])('ignores %s', (_, { event, preventDefault }) => {
    const { result } = setup()
    act(() => result.current.handleInput(inputEvent('ab')))
    act(() => result.current.addTag('X'))
    act(() => result.current.handleInput(inputEvent('cd')))
    act(() => result.current.handleKeyDown(event))
    expect(preventDefault).not.toHaveBeenCalled()
    expect(result.current.segments).toHaveLength(2)
  })

  it.each([
    ['isComposing is set', { nativeEvent: { isComposing: true } }],
    ['the key code is 229 (IME)', { keyCode: 229 }],
  ])('leaves Enter and Backspace to the IME when %s', (_, extra) => {
    const { result } = setup()
    act(() => result.current.addTag('X'))
    for (const key of ['Enter', 'Backspace']) {
      const { event, preventDefault } = keyEvent(key, extra)
      act(() => result.current.handleKeyDown(event))
      expect(preventDefault).not.toHaveBeenCalled()
    }
    expect(result.current.segments).toHaveLength(1)
  })

  it('prevents Enter from adding a line break', () => {
    const { result } = setup()
    const { event, preventDefault } = keyEvent('Enter')
    act(() => result.current.handleKeyDown(event))
    expect(preventDefault).toHaveBeenCalled()
  })

  it('replaces line breaks that reach the text', () => {
    const { result, lastValue } = setup()
    act(() => result.current.handleInput(inputEvent('a\nb')))
    expect(result.current.inputText).toBe('a b')
    expect(lastValue()).toBe('a b')
  })

  it('pastes plain text without line breaks at the caret', () => {
    const { result, lastValue } = setup()
    act(() => result.current.handleInput(inputEvent('ab')))
    const { event, preventDefault } = pasteEvent('c\nd')
    act(() => result.current.handlePaste(event))
    expect(preventDefault).toHaveBeenCalled()
    expect(lastValue()).toBe('abc d')
  })

  it('ignores backspace when there are no segments', () => {
    const { result, onChange } = setup()
    const { event, preventDefault } = keyEvent('Backspace')
    act(() => result.current.handleKeyDown(event))
    expect(preventDefault).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('clear resets state and reports an empty value', () => {
    const { result, onChange } = setup()
    act(() => result.current.handleInput(inputEvent('x')))
    act(() => result.current.addTag('X'))
    act(() => result.current.clear())
    expect(result.current.isEmpty).toBe(true)
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('works without an onChange callback', () => {
    const { result } = renderHook(() => useDynamicInput())
    expect(() => act(() => result.current.addTag('X'))).not.toThrow()
    expect(result.current.segments).toHaveLength(1)
  })
})
