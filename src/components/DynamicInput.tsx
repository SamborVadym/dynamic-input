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
  const {
    segments,
    isEmpty,
    showPlaceholder,
    inputRef,
    addTag,
    removeTag,
    clear,
    focusInput,
    fieldRef,
    handleInput,
    handlePaste,
    handleKeyDown,
    handleCompositionEnd,
  } = useDynamicInput(onChange)

  return (
    <div>
      <div
        ref={fieldRef}
        className="max-h-60 min-w-0 overflow-y-auto rounded-lg border border-gray-300 focus-within:border-gray-500"
        onClick={focusInput}
      >
        {/* Padding lives inside the scrolled content, so the last row is never cut off. */}
        <div className="px-2 py-3 leading-9">
          {segments.map((segment) =>
            segment.type === 'tag' ? (
              <span key={segment.id} className="mx-0.5 inline-flex items-center rounded-full bg-gray-300 px-2 py-1 align-middle leading-normal">
                {segment.value}
                <button
                  type="button"
                  aria-label={`Remove ${segment.value}`}
                  onClick={() => removeTag(segment.id)}
                  className="ml-2 select-none text-black hover:text-red-500"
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
          {/* Inline editable span: typed text continues right after the tags and wraps like the rest. */}
          <span
            ref={inputRef}
            role="textbox"
            aria-label="Text"
            aria-multiline="false"
            aria-placeholder={showPlaceholder ? placeholder : undefined}
            data-placeholder={showPlaceholder ? placeholder : undefined}
            contentEditable
            suppressContentEditableWarning
            spellCheck={false}
            onInput={handleInput}
            onPaste={handlePaste}
            onKeyDown={handleKeyDown}
            onCompositionEnd={handleCompositionEnd}
            className="px-0.5 whitespace-pre-wrap outline-none [overflow-wrap:anywhere] data-[placeholder]:before:text-gray-400 data-[placeholder]:before:content-[attr(data-placeholder)]"
          />
        </div>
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
