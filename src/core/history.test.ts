import { describe, expect, it } from 'vitest'
import { BoundedHistory } from './history'

describe('bounded history', () => {
  it('bounds entries and preserves undo/redo', () => {
    const history = new BoundedHistory<number>(3)
    history.push(1); history.push(2); history.push(3); history.push(4)
    expect(history.size).toBe(3)
    expect(history.undo()).toBe(3)
    expect(history.undo()).toBe(2)
    expect(history.redo()).toBe(3)
  })

  it('does not store identical consecutive states', () => {
    const history = new BoundedHistory<{x:number}>(10)
    history.push({x:1}); history.push({x:1})
    expect(history.size).toBe(1)
  })
})