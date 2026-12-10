import { describe, expect, it } from '@jest/globals'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../src/App'

describe('App', () => {
  it('renders the heading and an empty value', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Dynamic Input Component' })).toBeInTheDocument()
    expect(screen.getByTestId('value')).toHaveTextContent('')
  })

  it('shows the live value as a template', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByRole('textbox', { name: 'Text' }), 'Hi ')
    await user.click(screen.getByRole('button', { name: 'React' }))
    expect(screen.getByTestId('value').textContent).toBe('Hi {{React}}')
  })
})
