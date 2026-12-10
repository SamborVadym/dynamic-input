import { describe, expect, it } from '@jest/globals'
import type { Segment } from '../../src/types'
import { backspace, insertTag, normalize, removeSegment, toSegments, toTemplate } from '../../src/lib/segments'

const ids = () => {
  let n = 0
  return () => `id${(n += 1)}`
}

const text = (id: string, value: string): Segment => ({ id, type: 'text', value })
const tag = (id: string, value: string): Segment => ({ id, type: 'tag', value })

describe('normalize', () => {
  it('merges neighbouring text and drops empty text, keeping whitespace', () => {
    expect(normalize([text('a', 'Hi'), text('b', ' '), text('c', ''), tag('d', 'X')])).toEqual([
      text('a', 'Hi '),
      tag('d', 'X'),
    ])
  })
})

describe('insertTag', () => {
  it('commits text before the cursor and keeps the rest in the input', () => {
    const result = insertTag({ segments: [], inputText: 'Hello world' }, 6, 'React', ids())
    expect(result.segments).toEqual([text('id1', 'Hello '), tag('id2', 'React')])
    expect(result.inputText).toBe('world')
  })

  it('merges committed text with a previous text segment', () => {
    const result = insertTag({ segments: [tag('t', 'A'), text('x', 'one ')], inputText: 'two' }, 3, 'B', ids())
    expect(toTemplate(result.segments)).toBe('{{A}}one two{{B}}')
    expect(result.segments).toHaveLength(3)
  })

  it('clamps an out-of-range cursor', () => {
    const result = insertTag({ segments: [], inputText: 'ab' }, 99, 'T', ids())
    expect(result.inputText).toBe('')
    expect(toTemplate(result.segments)).toBe('ab{{T}}')
  })
})

describe('backspace', () => {
  it('removes the last tag', () => {
    expect(backspace({ segments: [text('a', 'Hi '), tag('b', 'X')], inputText: 'rest' })).toEqual({
      segments: [text('a', 'Hi ')],
      inputText: 'rest',
    })
  })

  it('moves the last text back into the input minus one character', () => {
    expect(backspace({ segments: [tag('a', 'X'), text('b', 'Hello')], inputText: '!' })).toEqual({
      segments: [tag('a', 'X')],
      inputText: 'Hell!',
    })
  })

  it('does nothing without segments', () => {
    const state = { segments: [], inputText: '' }
    expect(backspace(state)).toBe(state)
  })
})

describe('removeSegment', () => {
  it('removes by id and merges the text around it', () => {
    const result = removeSegment([text('a', 'one '), tag('b', 'X'), text('c', 'two')], 'b')
    expect(result).toEqual([text('a', 'one two')])
  })
})

describe('toSegments', () => {
  it('appends the text being typed', () => {
    expect(toTemplate(toSegments({ segments: [tag('a', 'X')], inputText: ' end' }, ids()))).toBe('{{X}} end')
  })
})
