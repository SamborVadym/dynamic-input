import { afterEach, describe, expect, it } from '@jest/globals'
import { fitHeight, sanitizeInput, supportsFieldSizing } from './textarea'

const originalCSS = globalThis.CSS

afterEach(() => {
  globalThis.CSS = originalCSS
})

describe('supportsFieldSizing', () => {
  it('is false without the CSS global (jsdom)', () => {
    // @ts-expect-error simulate an environment without CSS
    delete globalThis.CSS
    expect(supportsFieldSizing()).toBe(false)
  })

  it('asks CSS.supports when available', () => {
    globalThis.CSS = { supports: (property: string, value: string) => property === 'field-sizing' && value === 'content' } as typeof CSS
    expect(supportsFieldSizing()).toBe(true)
    globalThis.CSS = { supports: () => false } as unknown as typeof CSS
    expect(supportsFieldSizing()).toBe(false)
  })
})

describe('sanitizeInput', () => {
  it('turns line breaks into spaces', () => {
    expect(sanitizeInput('a\nb\r\nc')).toBe('a b c')
    expect(sanitizeInput('plain')).toBe('plain')
  })
})

describe('fitHeight', () => {
  it('sets the height to the content height', () => {
    const textarea = document.createElement('textarea')
    Object.defineProperty(textarea, 'scrollHeight', { value: 72 })
    fitHeight(textarea)
    expect(textarea.style.height).toBe('72px')
  })
})
