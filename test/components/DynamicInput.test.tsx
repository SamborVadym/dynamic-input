import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, jest } from '@jest/globals'
import { App } from '../../src/App'
import { getSelectionOffsets } from '../../src/lib/caret'
import { toTemplate } from '../../src/lib/segments'
import type { Segment } from '../../src/types/segment'
import { DynamicInput } from '../../src/components/DynamicInput'

const setup = () => {
  const user = userEvent.setup()
  render(<App />)
  const input = screen.getByRole('textbox', { name: 'Text' })
  // The Value line is hidden while the field is empty.
  const value = () => screen.queryByTestId('value')?.textContent ?? ''
  return { user, input, value }
}

describe('DynamicInput', () => {
  it('inserts a tag at the cursor and keeps the rest editable', async () => {
    const { user, input, value } = setup()
    await user.type(input, 'Hello world')
    await user.keyboard('{ArrowLeft>5/}')
    await user.click(screen.getByRole('button', { name: 'React' }))

    expect(value()).toBe('Hello {{React}}world')
    expect(input).toHaveTextContent('world')
    expect(input).toHaveFocus()
    expect(getSelectionOffsets(input)).toEqual({ start: 0, end: 0 })
  })

  it('removes a tag with its × button', async () => {
    const { user, input, value } = setup()
    await user.type(input, 'a')
    await user.click(screen.getByRole('button', { name: 'CSS' }))
    await user.click(screen.getByRole('button', { name: 'Remove CSS' }))
    expect(value()).toBe('a')
  })

  it('backspace at the start deletes one character of committed text at a time', async () => {
    const { user, input, value } = setup()
    await user.type(input, 'Hi ')
    await user.click(screen.getByRole('button', { name: 'CSS' }))
    await user.keyboard('{Backspace}')
    expect(value()).toBe('Hi ')
    expect(input).toBeEmptyDOMElement()

    await user.keyboard('{Backspace}')
    expect(value()).toBe('Hi')
    expect(input).toHaveTextContent('Hi')
    expect(getSelectionOffsets(input)).toEqual({ start: 2, end: 2 })
  })

  it('tag buttons work from the keyboard', async () => {
    const { user, value } = setup()
    screen.getByRole('button', { name: 'Tailwind' }).focus()
    await user.keyboard('{Enter}')
    expect(value()).toBe('{{Tailwind}}')
  })

  it('clear all resets everything and is disabled when empty', async () => {
    const { user, input, value } = setup()
    const clear = screen.getByRole('button', { name: 'Clear all' })
    expect(clear).toBeDisabled()

    await user.type(input, 'x')
    await user.click(screen.getByRole('button', { name: 'React' }))
    await user.click(clear)
    expect(value()).toBe('')
    expect(input).toBeEmptyDOMElement()
    expect(clear).toBeDisabled()
  })

  it('accepts custom tags and reports changes', async () => {
    const onChange = jest.fn<(value: Segment[]) => void>()
    const user = userEvent.setup()
    render(<DynamicInput tags={['Foo']} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Foo' }))
    expect(screen.queryByRole('button', { name: 'React' })).not.toBeInTheDocument()
    expect(toTemplate(onChange.mock.lastCall?.[0] ?? [])).toBe('{{Foo}}')
  })

  it('focuses the input on mount and when the field area is clicked', async () => {
    const { user, input } = setup()
    expect(input).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Clear all' }))
    input.blur()
    await user.click(screen.getByText('Dynamic Input Component'))
    expect(input).not.toHaveFocus()
    await user.click(input.parentElement as HTMLElement)
    expect(input).toHaveFocus()
  })

  it('keeps a selection made over the field instead of collapsing it on click', async () => {
    const { user, input } = setup()
    await user.type(input, 'Hello')
    await user.click(screen.getByRole('button', { name: 'React' }))
    input.blur()
    const field = input.parentElement as HTMLElement
    window.getSelection()?.selectAllChildren(field)
    fireEvent.click(field)
    expect(input).not.toHaveFocus()
    expect(window.getSelection()?.isCollapsed).toBe(false)
  })

  it('does not rewrite the span while an IME composes, only after the composition ends', () => {
    const { input, value } = setup()
    input.textContent = 'ni'
    input.append(document.createElement('b'))
    fireEvent.input(input, { isComposing: true })
    expect(input.querySelector('b')).not.toBeNull()
    expect(value()).toBe('ni')
    fireEvent.compositionEnd(input)
    expect(input.querySelector('b')).toBeNull()
    expect(input.textContent).toBe('ni')
  })

  it('shows the placeholder only while there are no segments', async () => {
    const { user, input } = setup()
    expect(input).toHaveAttribute('aria-placeholder', 'Type text here...')
    expect(input).toHaveAttribute('data-placeholder', 'Type text here...')
    await user.click(screen.getByRole('button', { name: 'React' }))
    expect(input).not.toHaveAttribute('aria-placeholder')
    expect(input).not.toHaveAttribute('data-placeholder')
  })

  it('hides both placeholders once text is typed', async () => {
    const { user, input } = setup()
    await user.type(input, 'a')
    expect(input).not.toHaveAttribute('aria-placeholder')
    expect(input).not.toHaveAttribute('data-placeholder')
  })

  it('uses a custom placeholder', () => {
    render(<DynamicInput placeholder="Write a message" />)
    expect(screen.getByRole('textbox', { name: 'Text' })).toHaveAttribute('aria-placeholder', 'Write a message')
  })

  it('renders the default tags', () => {
    render(<DynamicInput />)
    const group = screen.getByRole('group', { name: 'Insert tag' })
    expect(Array.from(group.querySelectorAll('button')).map((button) => button.textContent)).toEqual([
      'React',
      'Next.js',
      'Tailwind',
      'JavaScript',
      'CSS',
    ])
  })

  it('keeps whitespace around tags', async () => {
    const { user, input, value } = setup()
    await user.type(input, 'a  ')
    await user.click(screen.getByRole('button', { name: 'CSS' }))
    await user.type(input, '  b')
    expect(value()).toBe('a  {{CSS}}  b')
  })

  it('removing a tag between texts merges them into one chunk', async () => {
    const { user, input, value } = setup()
    await user.type(input, 'one ')
    await user.click(screen.getByRole('button', { name: 'React' }))
    await user.type(input, 'two')
    await user.click(screen.getByRole('button', { name: 'CSS' }))
    await user.click(screen.getByRole('button', { name: 'Remove React' }))
    expect(value()).toBe('one two{{CSS}}')
    expect(screen.getByText('one two')).toBeInTheDocument()
  })

  it('backspace in the middle of the text edits text normally', async () => {
    const { user, input, value } = setup()
    await user.click(screen.getByRole('button', { name: 'React' }))
    await user.type(input, 'abc')
    await user.keyboard('{Backspace}')
    expect(value()).toBe('{{React}}ab')
    expect(screen.getByRole('button', { name: 'Remove React' })).toBeInTheDocument()
  })

  it('inserts several tags in a row', async () => {
    const { user, value } = setup()
    await user.click(screen.getByRole('button', { name: 'React' }))
    await user.click(screen.getByRole('button', { name: 'React' }))
    await user.click(screen.getByRole('button', { name: 'CSS' }))
    expect(value()).toBe('{{React}}{{React}}{{CSS}}')
    expect(screen.getAllByRole('button', { name: 'Remove React' })).toHaveLength(2)
  })

  it('renders committed text so that it wraps inside the field', async () => {
    const { user, input } = setup()
    const long = 'a'.repeat(300)
    await user.type(input, `${long} `)
    await user.click(screen.getByRole('button', { name: 'CSS' }))
    const text = screen.getByText(long, { exact: false, selector: 'span' })
    expect(text).toHaveClass('whitespace-pre-wrap')
    expect(text).not.toHaveClass('whitespace-pre')
  })

  it('caps the field height and scrolls instead of growing forever', () => {
    render(<DynamicInput />)
    const content = screen.getByRole('textbox', { name: 'Text' }).parentElement
    expect(content).toHaveClass('py-3')
    expect(content?.parentElement).toHaveClass('max-h-60', 'overflow-y-auto')
  })

  describe('auto-scroll', () => {
    // jsdom has no layout: the field is a 200px viewport and the caret sits at `line`
    // (content coordinates, 20px tall); its on-screen rect moves with scrollTop like in a browser.
    const layout = (line: { top: number }) => {
      const input = screen.getByRole('textbox', { name: 'Text' })
      const field = input.parentElement?.parentElement as HTMLElement
      field.getBoundingClientRect = () => ({ top: 0, bottom: 200 }) as DOMRect
      input.getClientRects = () => {
        const top = line.top - field.scrollTop
        return { length: 1, 0: { top, bottom: top + 20, height: 20 } } as unknown as DOMRectList
      }
      return field
    }

    it('scrolls when a tag pushes the caret below the view', async () => {
      const { user } = setup()
      const field = layout({ top: 260 })
      await user.click(screen.getByRole('button', { name: 'React' }))
      // 280 (caret bottom) + 16 (padding room) - 200 (view bottom), right away, not on the next keystroke
      expect(field.scrollTop).toBe(96)
    })

    it('does not scroll for tags added on a visible line, even three in a row', async () => {
      const { user } = setup()
      const field = layout({ top: 100 })
      field.scrollTop = 30
      for (const name of ['React', 'CSS', 'Tailwind']) await user.click(screen.getByRole('button', { name }))
      expect(field.scrollTop).toBe(30)
    })

    it('while typing, scrolls only when the caret moves to a new line', async () => {
      const { user, input } = setup()
      const line = { top: 150 }
      const field = layout(line)
      await user.type(input, 'a')
      expect(field.scrollTop).toBe(0)

      // Caret wraps to a new line below the view: scroll it into view.
      line.top = 210
      await user.type(input, 'b')
      expect(field.scrollTop).toBe(46)

      // More typing on that same line never scrolls, even if the user scrolled away.
      field.scrollTop = 0
      await user.type(input, 'cd')
      expect(field.scrollTop).toBe(0)
    })
  })


  it('types into an inline editable span that ignores Enter and pasted line breaks', async () => {
    const { user, input, value } = setup()
    expect(input.tagName).toBe('SPAN')
    expect(input).toHaveAttribute('contenteditable', 'true')
    await user.type(input, 'one{Enter}two')
    expect(input).toHaveTextContent('onetwo')
    await user.paste('\nthree')
    expect(value()).toBe('onetwo three')
  })

  it('turns markup from rich edits (Ctrl+B, dropped HTML) back into plain text and keeps the caret', async () => {
    const { user, input, value } = setup()
    await user.type(input, 'ab')
    // What the browser leaves behind after Ctrl+B or a drop of HTML; the caret is after "cd".
    input.innerHTML = 'ab<b>cd</b><img alt="pic">'
    const bold = input.querySelector('b')?.firstChild as Text
    const range = document.createRange()
    range.setStart(bold, 2)
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
    fireEvent.input(input)

    expect(input.innerHTML).toBe('abcd')
    expect(value()).toBe('abcd')
    expect(getSelectionOffsets(input)).toEqual({ start: 4, end: 4 })
    await user.keyboard('e')
    expect(value()).toBe('abcde')
  })
})
