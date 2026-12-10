import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, jest } from '@jest/globals'
import { App } from '../App'
import { getSelectionOffsets } from '../lib/caret'
import { toTemplate } from '../lib/segments'
import type { Segment } from '../types'
import { DynamicInput } from './DynamicInput'

const setup = () => {
  const user = userEvent.setup()
  render(<App />)
  const input = screen.getByRole('textbox', { name: 'Text' })
  const value = () => screen.getByTestId('value').textContent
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

  it('shows the placeholder only while there are no segments', async () => {
    const { user, input } = setup()
    expect(input).toHaveAttribute('aria-placeholder', 'Type text here...')
    expect(input).toHaveAttribute('data-placeholder', 'Type text here...')
    await user.click(screen.getByRole('button', { name: 'React' }))
    expect(input).not.toHaveAttribute('aria-placeholder')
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
    const field = screen.getByRole('textbox', { name: 'Text' }).parentElement
    expect(field).toHaveClass('max-h-60', 'overflow-y-auto')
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
})
