import { useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { fitHeight, sanitizeInput, supportsFieldSizing } from '../lib/textarea'
import { backspace, insertTag, removeSegment, toSegments, type EditorState } from '../lib/segments'
import type { Segment } from '../types'

const EMPTY: EditorState = { segments: [], inputText: '' }

/** State and event handlers for DynamicInput; the component only renders. */
export const useDynamicInput = (onChange?: (value: Segment[]) => void) => {
  const [state, setState] = useState<EditorState>(EMPTY)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const pendingCursor = useRef<number | null>(null)
  const [autoSized] = useState(supportsFieldSizing)

  // Browsers without CSS field-sizing: grow the textarea with its content.
  useLayoutEffect(() => {
    if (!autoSized && inputRef.current) fitHeight(inputRef.current)
  }, [autoSized, state.inputText])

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

  const handleTextChange = (event: ChangeEvent<HTMLTextAreaElement>) =>
    commit({ ...state, inputText: sanitizeInput(event.target.value) })

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Single-paragraph field: Enter never inserts a line break.
    if (event.key === 'Enter') {
      event.preventDefault()
      return
    }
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
    autoSized,
    inputRef,
    addTag,
    removeTag,
    clear,
    focusInput,
    handleTextChange,
    handleKeyDown,
  }
}
