import type { Point, ExcalidrawElement, LinearElement } from '@/elements/types'

export interface Bounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function getElementBounds(el: ExcalidrawElement): Bounds {
  if (el.type === 'freedraw') {
    if (el.points.length === 0) return { minX: el.x, minY: el.y, maxX: el.x, maxY: el.y }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (const p of el.points) {
      minX = Math.min(minX, el.x + p.x)
      minY = Math.min(minY, el.y + p.y)
      maxX = Math.max(maxX, el.x + p.x)
      maxY = Math.max(maxY, el.y + p.y)
    }
    return { minX, minY, maxX, maxY }
  }
  if (el.type === 'arrow' || el.type === 'line') {
    if (el.points.length === 0) return { minX: el.x, minY: el.y, maxX: el.x, maxY: el.y }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (const p of el.points) {
      minX = Math.min(minX, el.x + p.x)
      minY = Math.min(minY, el.y + p.y)
      maxX = Math.max(maxX, el.x + p.x)
      maxY = Math.max(maxY, el.y + p.y)
    }
    return { minX, minY, maxX, maxY }
  }
  return {
    minX: el.x,
    minY: el.y,
    maxX: el.x + el.width,
    maxY: el.y + el.height,
  }
}

export function distance(p1: Point, p2: Point): number {
  return Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2)
}

export function midpoint(p1: Point, p2: Point): Point {
  return { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }
}

export function rotatePoint(point: Point, center: Point, angle: number): Point {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const dx = point.x - center.x
  const dy = point.y - center.y
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  }
}

export function isPointInElement(px: number, py: number, el: ExcalidrawElement, padding = 5): boolean {
  if (el.type === 'freedraw') {
    const pts = el.points
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = el.x + pts[i].x, ay = el.y + pts[i].y
      const bx = el.x + pts[i + 1].x, by = el.y + pts[i + 1].y
      if (distToSegment({ x: px, y: py }, { x: ax, y: ay }, { x: bx, y: by }) < padding + el.strokeWidth) {
        return true
      }
    }
    return false
  }
  if (el.type === 'arrow' || el.type === 'line') {
    const pts = el.points
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = el.x + pts[i].x, ay = el.y + pts[i].y
      const bx = el.x + pts[i + 1].x, by = el.y + pts[i + 1].y
      if (distToSegment({ x: px, y: py }, { x: ax, y: ay }, { x: bx, y: by }) < padding + el.strokeWidth) {
        return true
      }
    }
    return false
  }

  const cx = el.x + el.width / 2
  const cy = el.y + el.height / 2
  const angle = -el.angle
  const lx = cx + (px - cx) * Math.cos(angle) - (py - cy) * Math.sin(angle)
  const ly = cy + (px - cx) * Math.sin(angle) + (py - cy) * Math.cos(angle)

  if (el.type === 'ellipse') {
    const rx = el.width / 2 + padding
    const ry = el.height / 2 + padding
    const dx = lx - cx
    const dy = ly - cy
    return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1
  }
  if (el.type === 'diamond') {
    const hw = el.width / 2 + padding
    const hh = el.height / 2 + padding
    const dx = Math.abs(lx - cx) / hw
    const dy = Math.abs(ly - cy) / hh
    return dx + dy <= 1
  }
  return (
    lx >= el.x - padding &&
    lx <= el.x + el.width + padding &&
    ly >= el.y - padding &&
    ly <= el.y + el.height + padding
  )
}

export function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return distance(p, a)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq))
  return distance(p, { x: a.x + t * dx, y: a.y + t * dy })
}

export function isElementInBox(el: ExcalidrawElement, x1: number, y1: number, x2: number, y2: number): boolean {
  const bounds = getElementBounds(el)
  const minX = Math.min(x1, x2), maxX = Math.max(x1, x2)
  const minY = Math.min(y1, y2), maxY = Math.max(y1, y2)
  return bounds.minX >= minX && bounds.maxX <= maxX && bounds.minY >= minY && bounds.maxY <= maxY
}

export function normalizeAngle(angle: number): number {
  return ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
}

export function snapToGrid(val: number, gridSize: number): number {
  return Math.round(val / gridSize) * gridSize
}

export function getElementCenter(el: ExcalidrawElement): Point {
  return { x: el.x + el.width / 2, y: el.y + el.height / 2 }
}

export function getLinearElementPoints(el: LinearElement): Point[] {
  return el.points.map(p => ({ x: el.x + p.x, y: el.y + p.y }))
}
