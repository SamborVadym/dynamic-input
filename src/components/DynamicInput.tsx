import { useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import type { Segment } from '../types'
import { DEFAULT_TAGS } from '../lib/tags'
import { backspace, insertTag, removeSegment, toSegments, type EditorState } from '../lib/segments'

type DynamicInputProps = {
  tags?: readonly string[]
  placeholder?: string
  onChange?: (value: Segment[]) => void
}

const EMPTY: EditorState = { segments: [], inputText: '' }

export const DynamicInput = ({
  tags = DEFAULT_TAGS,
  placeholder = 'Type text here...',
  onChange,
}: DynamicInputProps) => {
  const [state, setState] = useState<EditorState>(EMPTY)
  const inputRef = useRef<HTMLInputElement>(null)
  const pendingCursor = useRef<number | null>(null)

  useLayoutEffect(() => {
    const input = inputRef.current
    const cursor = pendingCursor.current
    if (!input || cursor === null) return
    pendingCursor.current = null
    input.focus()
    input.setSelectionRange(cursor, cursor)
  }, [state])

  const update = (next: EditorState, cursor: number) => {
    pendingCursor.current = cursor
    setState(next)
    onChange?.(toSegments(next))
  }

  const handleTagClick = (tag: string) => {
    const cursor = inputRef.current?.selectionStart ?? state.inputText.length
    update(insertTag(state, cursor, tag), 0)
  }

  const handleRemove = (id: string) => {
    const next = { ...state, segments: removeSegment(state.segments, id) }
    update(next, next.inputText.length)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const atStart = input.selectionStart === 0 && input.selectionEnd === 0
    if (event.key !== 'Backspace' || !atStart || state.segments.length === 0) return
    event.preventDefault()
    const next = backspace(state)
    update(next, next.inputText.length - state.inputText.length)
  }

  const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = { ...state, inputText: event.target.value }
    setState(next)
    onChange?.(toSegments(next))
  }

  const handleClear = () => update(EMPTY, 0)

  return (
    <div>
      <div
        className="flex flex-wrap items-center gap-x-1 gap-y-2 rounded-lg border border-gray-300 px-2 py-4 focus-within:border-gray-500"
        onClick={() => inputRef.current?.focus()}
      >
        {state.segments.map((segment) =>
          segment.type === 'tag' ? (
            <span key={segment.id} className="flex items-center rounded-full bg-gray-300 px-2 py-1">
              {segment.value}
              <button
                type="button"
                aria-label={`Remove ${segment.value}`}
                onClick={() => handleRemove(segment.id)}
                className="ml-2 text-black hover:text-red-500"
              >
                &times;
              </button>
            </span>
          ) : (
            <span key={segment.id} className="whitespace-pre">
              {segment.value}
            </span>
          ),
        )}
        <input
          ref={inputRef}
          type="text"
          aria-label="Text"
          value={state.inputText}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          className="min-w-24 flex-grow outline-none"
          placeholder={state.segments.length === 0 ? placeholder : undefined}
          autoFocus
        />
      </div>

      <button
        type="button"
        disabled={state.segments.length === 0 && state.inputText === ''}
        className="mt-2 rounded-md bg-black p-2 text-white disabled:opacity-50"
        onClick={handleClear}
      >
        Clear all
      </button>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Insert tag">
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            // Keep focus and cursor position in the text input.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => handleTagClick(tag)}
            className="cursor-pointer rounded-full bg-gray-200 px-3 py-1 hover:bg-gray-300"
          >
            {tag}
          </button>
        ))}
      </div>
    </div>
  )
}
