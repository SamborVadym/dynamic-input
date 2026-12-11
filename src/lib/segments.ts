import type { Segment } from '../types'

export type CreateId = () => string

let counter = 0

export const createId: CreateId = () => {
  counter += 1
  return `seg-${counter}`
}

/** Merges neighbouring text segments and drops empty ones. */
export const normalize = (segments: readonly Segment[]): Segment[] =>
  segments.reduce<Segment[]>((acc, segment) => {
    if (segment.type === 'text' && segment.value === '') return acc
    const last = acc.at(-1)
    if (segment.type === 'text' && last?.type === 'text') {
      acc[acc.length - 1] = { ...last, value: last.value + segment.value }
      return acc
    }
    acc.push(segment)
    return acc
  }, [])

export type EditorState = {
  segments: Segment[]
  inputText: string
}

/**
 * Inserts a tag at the cursor position of the current input text.
 * Text before the cursor is committed as a segment; text after the cursor
 * stays in the input so the user can keep editing it.
 */
export const insertTag = (
  state: EditorState,
  cursor: number,
  tag: string,
  makeId: CreateId = createId,
): EditorState => {
  const position = Math.max(0, Math.min(cursor, state.inputText.length))
  const before = state.inputText.slice(0, position)
  const after = state.inputText.slice(position)

  return {
    segments: normalize([
      ...state.segments,
      { id: makeId(), type: 'text', value: before },
      { id: makeId(), type: 'tag', value: tag },
    ]),
    inputText: after,
  }
}

export const removeSegment = (segments: readonly Segment[], id: string): Segment[] =>
  normalize(segments.filter((segment) => segment.id !== id))

/** Removes the last user-perceived character (an emoji or a letter with accents counts as one). */
export const dropLastCharacter = (text: string): string => {
  if (typeof Intl.Segmenter === 'function') {
    const last = Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)).at(-1)
    return last ? text.slice(0, last.index) : text
  }
  // Older browsers without Intl.Segmenter: at least never split a surrogate pair.
  return Array.from(text).slice(0, -1).join('')
}

/**
 * Backspace in an empty input: removes the last tag, or moves the last text
 * segment back into the input with its final character deleted.
 */
export const backspace = (state: EditorState): EditorState => {
  const last = state.segments.at(-1)
  if (!last) return state

  const rest = state.segments.slice(0, -1)
  if (last.type === 'tag') return { segments: rest, inputText: state.inputText }

  return { segments: rest, inputText: dropLastCharacter(last.value) + state.inputText }
}

/** The full value, including the text still being typed. */
export const toSegments = (state: EditorState, makeId: CreateId = createId): Segment[] =>
  normalize([...state.segments, { id: makeId(), type: 'text', value: state.inputText }])

/** Plain-text form, tags wrapped as {{tag}}. */
export const toTemplate = (segments: readonly Segment[]): string =>
  segments.map((segment) => (segment.type === 'tag' ? `{{${segment.value}}}` : segment.value)).join('')
