import { useLayoutEffect, useRef, useState, type ClipboardEvent, type CompositionEvent, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react'
import { caretLine, caretRect, getSelectionOffsets, hasOnlyText, hasRangeSelection, revealAnchor, scrollRectIntoView, setCaretOffset } from '../lib/caret'
import { backspace, insertTag, removeSegment, toSegments } from '../lib/segments'
import { insertAt, sanitizeInput } from '../lib/text'
import type { EditorState, SegmentsChangeHandler } from '../types/segment'

const EMPTY: EditorState = { segments: [], inputText: '' }

/**
 * State and event handlers for DynamicInput; the component only renders.
 * The text being typed lives in an inline contentEditable span, so it flows
 * and wraps right after the tags exactly like committed text.
 */
export const useDynamicInput = (onChange?: SegmentsChangeHandler) => {
  const [state, setState] = useState<EditorState>(EMPTY)
  const inputRef = useRef<HTMLSpanElement>(null)
  const fieldRef = useRef<HTMLDivElement>(null)
  // Line the caret was on after the last change, to auto-scroll only when it moves to another line.
  const lastCaretLine = useRef<number | null>(null)
  // Caret offset to restore after the next render; focus on mount.
  const pendingCursor = useRef<number | null>(0)
  // True between compositionstart and compositionend (IME): the span must not be rewritten meanwhile.
  const composing = useRef(false)

  // The span is uncontrolled while typing; sync it when state changes from outside
  // (tag inserted, backspace into committed text, clear) or when it picked up markup,
  // then restore the caret.
  useLayoutEffect(() => {
    const input = inputRef.current
    if (!input) return
    if (!composing.current && (input.textContent !== state.inputText || !hasOnlyText(input))) input.textContent = state.inputText
    const cursor = pendingCursor.current
    if (cursor !== null) {
      pendingCursor.current = null
      input.focus({ preventScroll: true })
      setCaretOffset(input, cursor)
    }

    // Auto-scroll after a tag/backspace/clear, or when typing moves the caret to a new line;
    // not on every keystroke.
    const field = fieldRef.current
    if (!field) return
    if (cursor !== null) {
      // Tag inserted / removed, backspace, clear: show the spot right after the change
      // (e.g. the new tag) now, and once more after the browser has painted it.
      const reveal = () => revealAnchor(field, input)
      reveal()
      requestAnimationFrame(reveal)
    }
    const rect = document.activeElement === input ? caretRect(input) : undefined
    if (!rect) return
    // Typing: scroll only when the caret moves to another line.
    const line = caretLine(field, rect)
    if (cursor === null && lastCaretLine.current !== null && line !== lastCaretLine.current) scrollRectIntoView(field, rect)
    lastCaretLine.current = line
  }, [state])

  const commit = (next: EditorState, cursor?: number) => {
    if (cursor !== undefined) pendingCursor.current = cursor
    setState(next)
    onChange?.(toSegments(next))
  }

  const selection = () => {
    const input = inputRef.current
    const end = state.inputText.length
    return (input && getSelectionOffsets(input)) ?? { start: end, end }
  }

  const addTag = (tag: string) => commit(insertTag(state, selection().start, tag), 0)

  const removeTag = (id: string) => {
    const next = { ...state, segments: removeSegment(state.segments, id) }
    commit(next, next.inputText.length)
  }

  // Keeps the span plain text: line breaks and markup (Ctrl+B, dropped HTML) are rewritten
  // as plain text, with the caret kept where it was. Not while an IME is composing: touching
  // the span then would cancel the composition, so it is cleaned once the composition ends.
  const syncFromDom = (input: HTMLSpanElement) => {
    const raw = input.textContent ?? ''
    if (composing.current) {
      commit({ ...state, inputText: raw })
      return
    }
    const text = sanitizeInput(raw)
    const rewrite = text !== raw || !hasOnlyText(input)
    commit({ ...state, inputText: text }, rewrite ? selection().start : undefined)
  }

  const handleInput = (event: FormEvent<HTMLSpanElement>) => {
    composing.current = event.nativeEvent instanceof InputEvent && event.nativeEvent.isComposing
    syncFromDom(event.currentTarget)
  }

  const handleCompositionEnd = (event: CompositionEvent<HTMLSpanElement>) => {
    composing.current = false
    syncFromDom(event.currentTarget)
  }

  // Paste as plain text (no markup, no line breaks).
  const handlePaste = (event: ClipboardEvent<HTMLSpanElement>) => {
    event.preventDefault()
    const pasted = sanitizeInput(event.clipboardData.getData('text/plain'))
    const { start, end } = selection()
    commit({ ...state, inputText: insertAt(state.inputText, pasted, start, end) }, start + pasted.length)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    // Keys pressed to pick or confirm an IME candidate (Enter, Backspace) belong to the IME.
    if (composing.current || event.nativeEvent?.isComposing || event.keyCode === 229) return
    // Single-paragraph field: Enter never inserts a line break.
    if (event.key === 'Enter') {
      event.preventDefault()
      return
    }
    if (event.key !== 'Backspace' || state.segments.length === 0) return
    const { start, end } = selection()
    if (start !== 0 || end !== 0) return
    event.preventDefault()
    const next = backspace(state)
    commit(next, next.inputText.length - state.inputText.length)
  }

  // Keeps focus and the caret in the text input when a tag button is pressed.
  const keepInputFocus = (event: MouseEvent) => event.preventDefault()

  const clear = () => commit(EMPTY, 0)

  const focusInput = () => {
    const input = inputRef.current
    // Clicking would collapse a selection the user just made over the field's text.
    if (!input || document.activeElement === input || hasRangeSelection()) return
    input.focus()
    setCaretOffset(input, state.inputText.length)
  }

  return {
    segments: state.segments,
    inputText: state.inputText,
    isEmpty: state.segments.length === 0 && state.inputText === '',
    showPlaceholder: state.segments.length === 0 && state.inputText === '',
    inputRef,
    fieldRef,
    addTag,
    removeTag,
    clear,
    focusInput,
    keepInputFocus,
    handleInput,
    handlePaste,
    handleKeyDown,
    handleCompositionEnd,
  }
}
