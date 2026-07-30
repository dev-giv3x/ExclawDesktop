import { useSceneStore } from '@/state/sceneStore'
import { useAppStateStore } from '@/state/appStateStore'
import { useHistoryStore } from '@/history/historyStore'
import { duplicateElement } from '@/elements/factory'
import type { ExcalidrawElement } from '@/elements/types'

export function useKeyboardShortcuts(renderCb: () => void) {
  const scene = useSceneStore()
  const app = useAppStateStore()
  const history = useHistoryStore()

  const toolKeys: Record<string, string> = {
    '1': 'selection',
    'v': 'selection',
    '2': 'rectangle',
    'r': 'rectangle',
    '3': 'diamond',
    'd': 'diamond',
    '4': 'ellipse',
    'o': 'ellipse',
    '5': 'arrow',
    'a': 'arrow',
    '6': 'line',
    'l': 'line',
    '7': 'freedraw',
    'p': 'freedraw',
    '8': 'text',
    't': 'text',
    '9': 'image',
    'h': 'hand',
    'e': 'eraser',
    'escape': 'selection',
  }

  function onKeyDown(e: KeyboardEvent) {
    if (app.editingElementId) return // Let text editing handle keys

    const key = e.key.toLowerCase()
    if (app.screenLocked || app.presentationMode) {
      if (key === 'k') { e.preventDefault(); app.setTool('laser'); renderCb() }
      return
    }
    const ctrl = e.ctrlKey || e.metaKey

    if (e.code === 'Space' && !ctrl && !e.altKey) {
      e.preventDefault()
      app.spacePressed = true
      return
    }

    // Undo/redo
    if (ctrl && key === 'z' && !e.shiftKey) {
      e.preventDefault()
      const elements = history.undo()
      if (elements) { scene.replaceElements(elements); renderCb() }
      return
    }
    if (ctrl && (key === 'y' || (key === 'z' && e.shiftKey))) {
      e.preventDefault()
      const elements = history.redo()
      if (elements) { scene.replaceElements(elements); renderCb() }
      return
    }

    // Select all
    if (ctrl && key === 'a') {
      e.preventDefault()
      app.setSelection(scene.visibleElements.map(el => el.id))
      renderCb()
      return
    }

    // Copy/paste/duplicate
    if (ctrl && key === 'c') {
      e.preventDefault()
      copySelected()
      return
    }
    if (ctrl && key === 'v') {
      e.preventDefault()
      pasteClipboard(renderCb)
      return
    }
    if (ctrl && key === 'd') {
      e.preventDefault()
      duplicateSelected(renderCb)
      return
    }

    // Delete
    if ((key === 'delete' || key === 'backspace') && app.hasSelection()) {
      e.preventDefault()
      const unlocked = app.getSelectedIds().filter(id => !scene.getElement(id)?.locked)
      scene.deleteElements(new Set(unlocked))
      app.clearSelection()
      history.snapshot(scene.elements)
      renderCb()
      return
    }

    // Move with arrow keys
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key) && app.hasSelection()) {
      e.preventDefault()
      const step = e.shiftKey ? 10 : 1
      const dx = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0
      const dy = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0
      for (const id of app.getSelectedIds()) {
        const el = scene.getElement(id)
        if (el && !el.locked) scene.updateElement(id, { x: el.x + dx, y: el.y + dy })
      }
      history.snapshot(scene.elements)
      renderCb()
      return
    }

    // Zoom
    if (ctrl && (key === '=' || key === '+')) { e.preventDefault(); app.setZoom(app.zoom * 1.1); renderCb(); return }
    if (ctrl && key === '-') { e.preventDefault(); app.setZoom(app.zoom * 0.9); renderCb(); return }
    if (ctrl && key === '0') { e.preventDefault(); app.resetView(); renderCb(); return }

    // Group
    if (ctrl && e.shiftKey && key === 'g') { e.preventDefault(); ungroupSelected(); history.snapshot(scene.elements); renderCb(); return }
    if (ctrl && key === 'g') { e.preventDefault(); groupSelected(); history.snapshot(scene.elements); renderCb(); return }

    // Layer ordering
    if (ctrl && e.shiftKey && key === ']') { e.preventDefault(); scene.bringToFront(app.getSelectedIds()); renderCb(); return }
    if (ctrl && e.shiftKey && key === '[') { e.preventDefault(); scene.sendToBack(app.getSelectedIds()); renderCb(); return }

    // Tool shortcuts
    const tool = toolKeys[key]
    if (tool && !ctrl && !e.altKey) {
      app.setTool(tool as any)
      return
    }
  }

  let _clipboard: ExcalidrawElement[] = []

  function copySelected() {
    const ids = app.getSelectedIds()
    _clipboard = ids.map(id => scene.getElement(id)).filter(Boolean) as ExcalidrawElement[]
  }

  async function pasteClipboard(cb: () => void) {
    if (_clipboard.length > 0) {
      const duped = _clipboard.map(el => duplicateElement(el))
      for (const el of duped) scene.addElement(el)
      app.setSelection(duped.map(e => e.id))
      history.snapshot(scene.elements)
      cb()
    }
  }

  function duplicateSelected(cb: () => void) {
    const ids = app.getSelectedIds()
    const duped: ExcalidrawElement[] = []
    for (const id of ids) {
      const el = scene.getElement(id)
      if (el) { const d = duplicateElement(el); scene.addElement(d); duped.push(d) }
    }
    app.setSelection(duped.map(e => e.id))
    history.snapshot(scene.elements)
    cb()
  }

  function groupSelected() {
    const ids = app.getSelectedIds()
    if (ids.length < 2) return
    const groupId = `group_${Date.now()}`
    for (const id of ids) {
      const el = scene.getElement(id)
      if (el) scene.updateElement(id, { groupIds: [...el.groupIds, groupId] })
    }
  }

  function ungroupSelected() {
    const ids = app.getSelectedIds()
    for (const id of ids) {
      const el = scene.getElement(id)
      if (el) scene.updateElement(id, { groupIds: [] })
    }
  }

  function onKeyUp(e: KeyboardEvent) {
    if (e.code === 'Space') app.spacePressed = false
  }

  return { onKeyDown, onKeyUp }
}
