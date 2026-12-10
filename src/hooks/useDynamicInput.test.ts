import { describe, expect, it, jest } from '@jest/globals'
import { act, renderHook } from '@testing-library/react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { toTemplate } from '../lib/segments'
import type { Segment } from '../types'
import { useDynamicInput } from './useDynamicInput'

const changeEvent = (value: string) => ({ target: { value } }) as ChangeEvent<HTMLTextAreaElement>

const keyEvent = (key: string, selectionStart = 0, selectionEnd = selectionStart) => {
  const preventDefault = jest.fn()
  const event = { key, currentTarget: { selectionStart, selectionEnd }, preventDefault }
  return { event: event as unknown as KeyboardEvent<HTMLTextAreaElement>, preventDefault }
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
    act(() => result.current.handleTextChange(changeEvent('hello')))
    expect(result.current.inputText).toBe('hello')
    expect(result.current.isEmpty).toBe(false)
    expect(lastValue()).toBe('hello')
  })

  it('appends a tag at the end when no input element is attached', () => {
    const { result, lastValue } = setup()
    act(() => result.current.handleTextChange(changeEvent('Hi ')))
    act(() => result.current.addTag('React'))
    expect(result.current.inputText).toBe('')
    expect(lastValue()).toBe('Hi {{React}}')
  })

  it('removes a tag by id and merges surrounding text', () => {
    const { result, lastValue } = setup()
    act(() => result.current.handleTextChange(changeEvent('a ')))
    act(() => result.current.addTag('X'))
    act(() => result.current.handleTextChange(changeEvent('b')))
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
    ['cursor not at the start', keyEvent('Backspace', 1)],
    ['a selection from the start', keyEvent('Backspace', 0, 2)],
  ])('ignores %s', (_, { event, preventDefault }) => {
    const { result } = setup()
    act(() => result.current.handleTextChange(changeEvent('ab')))
    act(() => result.current.addTag('X'))
    act(() => result.current.handleTextChange(changeEvent('cd')))
    act(() => result.current.handleKeyDown(event))
    expect(preventDefault).not.toHaveBeenCalled()
    expect(result.current.segments).toHaveLength(2)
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
    act(() => result.current.handleTextChange(changeEvent('x')))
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
