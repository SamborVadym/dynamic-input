import { useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { backspace, insertTag, removeSegment, toSegments, type EditorState } from '../lib/segments'
import type { Segment } from '../types'

const EMPTY: EditorState = { segments: [], inputText: '' }

/** State and event handlers for DynamicInput; the component only renders. */
export const useDynamicInput = (onChange?: (value: Segment[]) => void) => {
  const [state, setState] = useState<EditorState>(EMPTY)
  const inputRef = useRef<HTMLInputElement>(null)
  const pendingCursor = useRef<number | null>(null)

  // Restore focus and cursor after segments change (tag inserted, removed, backspace).
  useLayoutEffect(() => {
    const input = inputRef.current
    const cursor = pendingCursor.current
    if (!input || cursor === null) return
    pendingCursor.current = null
    input.focus()
    input.setSelectionRange(cursor, cursor)
  }, [state])

  const commit = (next: EditorState, cursor?: number) => {
    if (cursor !== undefined) pendingCursor.current = cursor
    setState(next)
    onChange?.(toSegments(next))
  }

  const addTag = (tag: string) => {
    const cursor = inputRef.current?.selectionStart ?? state.inputText.length
    commit(insertTag(state, cursor, tag), 0)
  }

  const removeTag = (id: string) => {
    const next = { ...state, segments: removeSegment(state.segments, id) }
    commit(next, next.inputText.length)
  }

  const handleTextChange = (event: ChangeEvent<HTMLInputElement>) =>
    commit({ ...state, inputText: event.target.value })

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const { selectionStart, selectionEnd } = event.currentTarget
    const atStart = selectionStart === 0 && selectionEnd === 0
    if (event.key !== 'Backspace' || !atStart || state.segments.length === 0) return
    event.preventDefault()
    const next = backspace(state)
    commit(next, next.inputText.length - state.inputText.length)
  }

  const clear = () => commit(EMPTY, 0)

  const focusInput = () => inputRef.current?.focus()

  return {
    segments: state.segments,
    inputText: state.inputText,
    isEmpty: state.segments.length === 0 && state.inputText === '',
    inputRef,
    addTag,
    removeTag,
    clear,
    focusInput,
    handleTextChange,
    handleKeyDown,
  }
}
