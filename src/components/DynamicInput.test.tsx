import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../App'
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
    expect(input).toHaveValue('world')
    expect(input).toHaveFocus()
    expect(input).toHaveProperty('selectionStart', 0)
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
    expect(input).toHaveValue('')

    await user.keyboard('{Backspace}')
    expect(value()).toBe('Hi')
    expect(input).toHaveValue('Hi')
    expect(input).toHaveProperty('selectionStart', 2)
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
    expect(input).toHaveValue('')
    expect(clear).toBeDisabled()
  })

  it('accepts custom tags and reports changes', async () => {
    const onChange = vi.fn<(value: Segment[]) => void>()
    const user = userEvent.setup()
    render(<DynamicInput tags={['Foo']} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Foo' }))
    expect(screen.queryByRole('button', { name: 'React' })).not.toBeInTheDocument()
    expect(toTemplate(onChange.mock.lastCall?.[0] ?? [])).toBe('{{Foo}}')
  })
})
