import { describe, expect, it } from '@jest/globals'
import { insertAt, sanitizeInput } from '../../src/lib/text'

describe('sanitizeInput', () => {
  it('turns line breaks into spaces', () => {
    expect(sanitizeInput('a\nb\r\nc')).toBe('a b c')
    expect(sanitizeInput('plain')).toBe('plain')
  })
})

describe('insertAt', () => {
  it('inserts at a position', () => {
    expect(insertAt('abef', 'cd', 2)).toBe('abcdef')
  })

  it('replaces a selection', () => {
    expect(insertAt('abXXef', 'cd', 2, 4)).toBe('abcdef')
  })
})
