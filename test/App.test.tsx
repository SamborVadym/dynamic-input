import { describe, expect, it } from '@jest/globals'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../src/App'

describe('App', () => {
  it('renders the heading and hides the Value line while the field is empty', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Dynamic Input Component' })).toBeInTheDocument()
    expect(screen.queryByText(/Value:/)).not.toBeInTheDocument()
  })

  it('shows the Value line once there is content and hides it again after Clear all', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByRole('textbox', { name: 'Text' }), 'a')
    expect(screen.getByText(/Value:/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear all' }))
    expect(screen.queryByText(/Value:/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'CSS' }))
    expect(screen.getByTestId('value')).toHaveTextContent('{{CSS}}')
  })

  it('shows the live value as a template', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByRole('textbox', { name: 'Text' }), 'Hi ')
    await user.click(screen.getByRole('button', { name: 'React' }))
    expect(screen.getByTestId('value').textContent).toBe('Hi {{React}}')
  })
})
