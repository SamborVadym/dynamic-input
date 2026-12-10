import type { MouseEvent } from 'react'
import { useDynamicInput } from '../hooks/useDynamicInput'
import { DEFAULT_TAGS } from '../lib/tags'
import type { Segment } from '../types'

type DynamicInputProps = {
  tags?: readonly string[]
  placeholder?: string
  onChange?: (value: Segment[]) => void
}

// Keeps focus and cursor position in the text input when a tag button is pressed.
const keepInputFocus = (event: MouseEvent) => event.preventDefault()

export const DynamicInput = ({ tags = DEFAULT_TAGS, placeholder = 'Type text here...', onChange }: DynamicInputProps) => {
  const { segments, inputText, isEmpty, autoSized, inputRef, addTag, removeTag, clear, focusInput, handleTextChange, handleKeyDown } =
    useDynamicInput(onChange)

  return (
    <div>
      <div
        className="max-h-60 min-w-0 overflow-y-auto rounded-lg border border-gray-300 px-2 py-4 leading-9 focus-within:border-gray-500"
        onClick={focusInput}
      >
        {segments.map((segment) =>
          segment.type === 'tag' ? (
            <span key={segment.id} className="mx-0.5 inline-flex items-center rounded-full bg-gray-300 px-2 py-1 align-middle leading-normal">
              {segment.value}
              <button
                type="button"
                aria-label={`Remove ${segment.value}`}
                onClick={() => removeTag(segment.id)}
                className="ml-2 text-black hover:text-red-500"
              >
                &times;
              </button>
            </span>
          ) : (
            // Inline text wraps like normal prose; long words break instead of overflowing.
            <span key={segment.id} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
              {segment.value}
            </span>
          ),
        )}
        {/* Textarea instead of <input> so typed text wraps and the field grows with it. */}
        <textarea
          ref={inputRef}
          rows={1}
          aria-label="Text"
          value={inputText}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          className={`${segments.length === 0 || !autoSized ? 'w-full' : 'min-w-[2ch]'} max-w-full resize-none overflow-hidden align-top whitespace-pre-wrap outline-none [field-sizing:content] [overflow-wrap:anywhere]`}
          placeholder={segments.length === 0 ? placeholder : undefined}
          autoFocus
        />
      </div>

      <button
        type="button"
        disabled={isEmpty}
        className="mt-2 rounded-md bg-black p-2 text-white disabled:opacity-50"
        onClick={clear}
      >
        Clear all
      </button>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Insert tag">
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            onMouseDown={keepInputFocus}
            onClick={() => addTag(tag)}
            className="cursor-pointer rounded-full bg-gray-200 px-3 py-1 hover:bg-gray-300"
          >
            {tag}
          </button>
        ))}
      </div>
    </div>
  )
}
