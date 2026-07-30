import { describe, expect, it } from 'vitest'
import { gridColorForBackground } from './rendererColors'

describe('grid contrast', () => {
  it('uses a dark grid on a white sheet even in dark UI theme', () => {
    expect(gridColorForBackground('#ffffff', 'dark')).toBe('rgba(30,30,46,0.14)')
  })

  it('uses a dark grid on light preset sheet colors', () => {
    expect(gridColorForBackground('#e5f3ff', 'dark')).toBe('rgba(30,30,46,0.14)')
  })

  it('uses a light grid on a dark custom sheet', () => {
    expect(gridColorForBackground('#1e1e2e', 'light')).toBe('rgba(255,255,255,0.16)')
  })
})
