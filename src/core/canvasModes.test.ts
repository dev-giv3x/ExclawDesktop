import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_PRESETS,
  canUseCanvasTool,
  normalizeBackground,
  type CanvasMode,
} from './canvasModes'

describe('canvas modes', () => {
  it('allows only the laser pointer while the sheet is locked', () => {
    expect(canUseCanvasTool({ locked: true, presentation: false }, 'laser')).toBe(true)
    expect(canUseCanvasTool({ locked: true, presentation: false }, 'rectangle')).toBe(false)
    expect(canUseCanvasTool({ locked: true, presentation: false }, 'selection')).toBe(false)
  })

  it('allows only the laser pointer in presentation mode', () => {
    expect(canUseCanvasTool({ locked: false, presentation: true }, 'laser')).toBe(true)
    expect(canUseCanvasTool({ locked: false, presentation: true }, 'hand')).toBe(false)
  })

  it('accepts only known background colors and falls back to white', () => {
    expect(BACKGROUND_PRESETS).toContain('#e5f3ff')
    expect(normalizeBackground('#fce8e6')).toBe('#fce8e6')
    expect(normalizeBackground('#not-a-color')).toBe('#ffffff')
  })

  it('keeps normal tools available in the default mode', () => {
    const mode: CanvasMode = { locked: false, presentation: false }
    expect(canUseCanvasTool(mode, 'rectangle')).toBe(true)
  })
})
