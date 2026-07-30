import type { ExcalidrawElement, ToolType, Point } from '@/elements/types'
import { useSceneStore } from '@/state/sceneStore'
import { useAppStateStore } from '@/state/appStateStore'
import { useHistoryStore } from '@/history/historyStore'
import { createElement, duplicateElement } from '@/elements/factory'
import { isPointInElement, isElementInBox, getElementBounds, snapToGrid } from '@/utils/geometry'
import { generateId } from '@/utils/ids'
import { PointerLifecycle } from '@/core/interactionLifecycle'

export type HandleType =
  | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotation'

interface DragState {
  type: 'none' | 'pan' | 'draw' | 'move' | 'resize' | 'rotate' | 'select-box' | 'freedraw'
  startX: number
  startY: number
  lastX: number
  lastY: number
  elementId: string | null
  handle: HandleType | null
  selectionBox: { x1: number; y1: number; x2: number; y2: number } | null
  elementsAtStart: Map<string, { x: number; y: number; width: number; height: number; angle: number; points?: Point[] }>
  originCenter?: Point
}

type RenderCallback = () => void

export class CanvasController {
  private drag: DragState = {
    type: 'none',
    startX: 0, startY: 0, lastX: 0, lastY: 0,
    elementId: null, handle: null, selectionBox: null,
    elementsAtStart: new Map(),
  }
  private renderCb: RenderCallback
  private scene: ReturnType<typeof useSceneStore>
  private app: ReturnType<typeof useAppStateStore>
  private history: ReturnType<typeof useHistoryStore>
  private currentElementId: string | null = null
  private pointer = new PointerLifecycle()


  constructor(
    scene: ReturnType<typeof useSceneStore>,
    app: ReturnType<typeof useAppStateStore>,
    history: ReturnType<typeof useHistoryStore>,
    renderCb: RenderCallback
  ) {
    this.scene = scene
    this.app = app
    this.history = history
    this.renderCb = renderCb
  }


  private sc(sx: number, sy: number, canvas: HTMLCanvasElement): Point {
    const rect = canvas.getBoundingClientRect()
    return this.app.screenToCanvas(sx - rect.left, sy - rect.top)
  }

  onPointerDown(e: PointerEvent, canvas: HTMLCanvasElement) {
    if (e.button !== 0 && e.button !== 1) return
    if (!this.pointer.begin(e.pointerId)) return
    try { canvas.setPointerCapture(e.pointerId) } catch { this.pointer.cancel(); return }
    const { x, y } = this.sc(e.clientX, e.clientY, canvas)
    const tool = this.app.activeTool

    if (e.button === 1 || tool === 'hand' || this.app.spacePressed) {
      this.drag = { ...this.drag, type: 'pan', startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY, elementId: null, handle: null, selectionBox: null, elementsAtStart: new Map() }
      return
    }

    if (tool === 'eraser') {
      const hit = this.hitTest(x, y)
      if (hit && !hit.locked) {
        this.scene.deleteElements(new Set([hit.id]))
        this.history.snapshot(this.scene.elements)
        this.renderCb()
      }
      return
    }

    if (tool === 'selection') {
      // Check resize handles first
      const selIds = this.app.getSelectedIds()
      if (selIds.length === 1) {
        const el = this.scene.getElement(selIds[0])
        if (el) {
          const handle = this.getHandleAt(x, y, el)
          if (handle) {
            const snapshot = new Map<string, any>()
            const orig = this.scene.getElement(selIds[0])
            if (orig) snapshot.set(orig.id, { x: orig.x, y: orig.y, width: orig.width, height: orig.height, angle: orig.angle, points: (orig as any).points ? JSON.parse(JSON.stringify((orig as any).points)) : undefined })
            this.drag = { type: handle === 'rotation' ? 'rotate' : 'resize', startX: x, startY: y, lastX: x, lastY: y, elementId: selIds[0], handle, selectionBox: null, elementsAtStart: snapshot, originCenter: { x: el.x + el.width / 2, y: el.y + el.height / 2 } }
            return
          }
        }
      }

      const hit = this.hitTest(x, y)
      if (hit) {
        if (hit.locked) {
          this.app.setSelection([hit.id])
          this.renderCb()
          return
        }
        if (!e.shiftKey && !this.app.selectedElementIds[hit.id]) {
          const groupId = hit.groupIds[hit.groupIds.length - 1]
          this.app.setSelection(groupId ? this.scene.visibleElements.filter(el => el.groupIds.includes(groupId) && !el.locked).map(el => el.id) : [hit.id])
        } else if (e.shiftKey) {
          if (this.app.selectedElementIds[hit.id]) this.app.removeFromSelection(hit.id)
          else this.app.addToSelection(hit.id)
        } else {
          // already selected, just drag
        }

        let ids = this.app.getSelectedIds()
        if (e.altKey) {
          const copies = ids.map(id => this.scene.getElement(id)).filter(Boolean).map(el => duplicateElement(el!))
          for (const copy of copies) this.scene.addElement(copy)
          this.app.setSelection(copies.map(copy => copy.id))
          ids = this.app.getSelectedIds()
        }
        const snapshot = new Map<string, any>()
        for (const id of ids) {
          const el = this.scene.getElement(id)
          if (el) snapshot.set(id, { x: el.x, y: el.y, width: el.width, height: el.height, angle: el.angle, points: (el as any).points ? JSON.parse(JSON.stringify((el as any).points)) : undefined })
        }
        this.drag = { type: 'move', startX: x, startY: y, lastX: x, lastY: y, elementId: hit.id, handle: null, selectionBox: null, elementsAtStart: snapshot }
      } else {
        if (!e.shiftKey) this.app.clearSelection()
        this.drag = { type: 'select-box', startX: x, startY: y, lastX: x, lastY: y, elementId: null, handle: null, selectionBox: { x1: x, y1: y, x2: x, y2: y }, elementsAtStart: new Map() }
      }
      this.renderCb()
      return
    }

    if (tool === 'freedraw') {
      const el = createElement('freedraw', x, y, this.app.toolDefaults as any)
      ;(el as any).points = [{ x: 0, y: 0 }]
      this.scene.addElement(el)
      this.currentElementId = el.id
      this.drag = { type: 'freedraw', startX: x, startY: y, lastX: x, lastY: y, elementId: el.id, handle: null, selectionBox: null, elementsAtStart: new Map() }
      this.renderCb()
      return
    }

    if (tool === 'text') {
      this.app.editingElementId = null
      const existing = this.hitTest(x, y)
      if (existing && existing.type === 'text' && !existing.locked) {
        this.app.setSelection([existing.id])
        this.app.editingElementId = existing.id
        this.renderCb()
        return
      }
      const el = createElement('text', x, y, this.app.toolDefaults as any) as any
      el.text = ''
      el.width = 200
      el.height = 30
      this.scene.addElement(el)
      this.currentElementId = el.id
      this.app.setSelection([el.id])
      this.app.editingElementId = el.id
      this.app.setTool('selection')
      this.renderCb()
      return
    }

    // Drawing tools
    if (['rectangle', 'ellipse', 'diamond', 'arrow', 'line'].includes(tool)) {
      const el = createElement(tool as any, x, y, this.app.toolDefaults as any)
      this.scene.addElement(el)
      this.currentElementId = el.id
      this.app.setSelection([el.id])
      const snapshot = new Map<string, any>()
      snapshot.set(el.id, { x: el.x, y: el.y, width: el.width, height: el.height, angle: el.angle })
      this.drag = { type: 'draw', startX: x, startY: y, lastX: x, lastY: y, elementId: el.id, handle: null, selectionBox: null, elementsAtStart: snapshot }
      this.renderCb()
    }
  }

  onPointerMove(e: PointerEvent, canvas: HTMLCanvasElement) {
    if (!this.pointer.owns(e.pointerId)) return
    const { x, y } = this.sc(e.clientX, e.clientY, canvas)
    const { drag } = this

    if (drag.type === 'pan') {
      const dx = e.clientX - drag.lastX
      const dy = e.clientY - drag.lastY
      this.app.panBy(dx, dy)
      drag.lastX = e.clientX
      drag.lastY = e.clientY
      this.renderCb()
      return
    }

    if (drag.type === 'move') {
      const dx = x - drag.startX
      const dy = y - drag.startY
      for (const [id, orig] of drag.elementsAtStart) {
        const el = this.scene.getElement(id)
        if (!el) continue
        const newX = orig.x + dx
        const newY = orig.y + dy
        this.scene.updateElement(id, { x: newX, y: newY })
      }
      drag.lastX = x
      drag.lastY = y
      this.renderCb()
      return
    }

    if (drag.type === 'select-box' && drag.selectionBox) {
      drag.selectionBox.x2 = x
      drag.selectionBox.y2 = y
      drag.lastX = x
      drag.lastY = y
      // Update selection
      const { x1, y1, x2, y2 } = drag.selectionBox
      const ids = this.scene.visibleElements
        .filter(el => isElementInBox(el, x1, y1, x2, y2))
        .map(el => el.id)
      this.app.setSelection(ids)
      this.renderCb()
      return
    }

    if (drag.type === 'draw' && drag.elementId) {
      const el = this.scene.getElement(drag.elementId)
      if (!el) return
      let nx = Math.min(drag.startX, x), ny = Math.min(drag.startY, y)
      let nw = Math.abs(x - drag.startX), nh = Math.abs(y - drag.startY)
      if (e.shiftKey) { // square/circle constraint
        const s = Math.max(nw, nh)
        nw = s; nh = s
        nx = drag.startX < x ? drag.startX : drag.startX - s
        ny = drag.startY < y ? drag.startY : drag.startY - s
      }
      const updates: Partial<ExcalidrawElement> = { x: nx, y: ny, width: nw, height: nh }
      if (el.type === 'arrow' || el.type === 'line') {
        ;(updates as any).x = drag.startX
        ;(updates as any).y = drag.startY
        ;(updates as any).width = x - drag.startX
        ;(updates as any).height = y - drag.startY
        ;(updates as any).points = [{ x: 0, y: 0 }, { x: x - drag.startX, y: y - drag.startY }]
      }
      this.scene.updateElement(drag.elementId, updates)
      this.renderCb()
      return
    }

    if (drag.type === 'freedraw' && drag.elementId) {
      const el = this.scene.getElement(drag.elementId) as any
      if (!el) return
      const pts = [...el.points, { x: x - el.x, y: y - el.y }]
      this.scene.updateElement(drag.elementId, { points: pts } as any)
      this.renderCb()
      return
    }

    if (drag.type === 'resize' && drag.elementId) {
      this.handleResize(drag.elementId, drag.handle!, drag.startX, drag.startY, x, y, drag.elementsAtStart)
      this.renderCb()
      return
    }

    if (drag.type === 'rotate' && drag.elementId && drag.originCenter) {
      const el = this.scene.getElement(drag.elementId)
      if (!el) return
      const orig = drag.elementsAtStart.get(drag.elementId)
      if (!orig) return
      const cx = orig.x + orig.width / 2
      const cy = orig.y + orig.height / 2
      const angle = Math.atan2(y - cy, x - cx) + Math.PI / 2
      this.scene.updateElement(drag.elementId, { angle })
      this.renderCb()
      return
    }
  }

  onPointerUp(e?: PointerEvent, canvas?: HTMLCanvasElement) {
    if (e && !this.pointer.finish(e.pointerId)) return
    const { drag } = this
    if (drag.type !== 'none') {
      if (['move', 'resize', 'rotate', 'draw', 'freedraw'].includes(drag.type)) {
        const el = drag.elementId ? this.scene.getElement(drag.elementId) : null
        if (el && (el.type === 'rectangle' || el.type === 'ellipse' || el.type === 'diamond') && el.width === 0 && el.height === 0) {
          // Remove zero-size element
          this.scene.updateElement(el.id, { isDeleted: true })
        }
        this.history.snapshot(this.scene.elements)
      }
      // Reset to selection after drawing
      if (drag.type === 'draw' && !['selection', 'hand', 'freedraw'].includes(this.app.activeTool)) {
        // keep arrow/line selected, switch to selection
        this.app.setTool('selection')
      }
      this.resetDrag()
    }
    const pointerId = e?.pointerId ?? null
    if (canvas && pointerId !== null && canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId)
    this.renderCb()
  }

  cancelInteraction(canvas?: HTMLCanvasElement) {
    if (!this.pointer.cancel() && this.drag.type === 'none') return
    if (['move','resize','rotate'].includes(this.drag.type)) {
      for (const [id, original] of this.drag.elementsAtStart) this.scene.updateElement(id, original as any)
    } else if (['draw','freedraw'].includes(this.drag.type) && this.drag.elementId) {
      this.scene.updateElement(this.drag.elementId, { isDeleted: true })
      this.app.clearSelection()
    }
    this.resetDrag()
    this.app.spacePressed = false
    this.renderCb()
  }

  private resetDrag() {
    this.drag = { type: 'none', startX: 0, startY: 0, lastX: 0, lastY: 0, elementId: null, handle: null, selectionBox: null, elementsAtStart: new Map() }
  }

  onWheel(e: WheelEvent, canvas: HTMLCanvasElement) {
    e.preventDefault()
    if (e.ctrlKey || e.metaKey) {
      // Zoom
      const rect = canvas.getBoundingClientRect()
      const cx = e.clientX - rect.left
      const cy = e.clientY - rect.top
      const delta = -e.deltaY * 0.001
      const newZoom = Math.max(0.1, Math.min(30, this.app.zoom * (1 + delta)))
      this.app.setZoom(newZoom, cx, cy)
    } else {
      this.app.panBy(-e.deltaX, -e.deltaY)
    }
    this.renderCb()
  }

  private hitTest(x: number, y: number): ExcalidrawElement | null {
    const els = [...this.scene.visibleElements].reverse()
    for (const el of els) {
      if (isPointInElement(x, y, el)) return el
    }
    return null
  }

  getSelectionBox() {
    return this.drag.type === 'select-box' ? this.drag.selectionBox : null
  }

  isDragging() {
    return this.drag.type !== 'none'
  }

  private handleResize(
    id: string,
    handle: HandleType,
    startX: number, startY: number,
    curX: number, curY: number,
    origMap: Map<string, any>
  ) {
    const orig = origMap.get(id)
    if (!orig) return
    const dx = curX - startX
    const dy = curY - startY
    let { x, y, width, height } = orig

    switch (handle) {
      case 'se': width += dx; height += dy; break
      case 's': height += dy; break
      case 'sw': x += dx; width -= dx; height += dy; break
      case 'w': x += dx; width -= dx; break
      case 'nw': x += dx; y += dy; width -= dx; height -= dy; break
      case 'n': y += dy; height -= dy; break
      case 'ne': y += dy; width += dx; height -= dy; break
      case 'e': width += dx; break
    }
    if (width < 1) width = 1
    if (height < 1) height = 1
    this.scene.updateElement(id, { x, y, width, height })
  }

  private getHandleAt(x: number, y: number, el: ExcalidrawElement): HandleType | null {
    const pad = 4
    const hs = 10 / this.app.zoom
    const cx = el.x + el.width / 2
    const cy = el.y + el.height / 2
    const handles: Record<HandleType, Point> = {
      nw: { x: el.x - pad, y: el.y - pad },
      n: { x: cx, y: el.y - pad },
      ne: { x: el.x + el.width + pad, y: el.y - pad },
      e: { x: el.x + el.width + pad, y: cy },
      se: { x: el.x + el.width + pad, y: el.y + el.height + pad },
      s: { x: cx, y: el.y + el.height + pad },
      sw: { x: el.x - pad, y: el.y + el.height + pad },
      w: { x: el.x - pad, y: cy },
      rotation: { x: cx, y: el.y - pad - 20 },
    }
    for (const [name, pos] of Object.entries(handles)) {
      if (Math.abs(x - pos.x) <= hs && Math.abs(y - pos.y) <= hs) {
        return name as HandleType
      }
    }
    return null
  }
}
