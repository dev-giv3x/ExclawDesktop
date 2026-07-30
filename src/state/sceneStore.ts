import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ExcalidrawElement, AppState, ToolType, SceneData } from '@/elements/types'
import { generateId, generateSeed } from '@/utils/ids'
import { getElementBounds, isPointInElement, isElementInBox } from '@/utils/geometry'

export const useSceneStore = defineStore('scene', () => {
  const elements = ref<ExcalidrawElement[]>([])
  const files = ref<Record<string, { dataURL: string; mimeType: string; created: number }>>({})

  const visibleElements = computed(() =>
    elements.value.filter(el => !el.isDeleted)
  )

  function addElement(el: ExcalidrawElement) {
    elements.value.push(el)
  }

  function updateElement(id: string, updates: Partial<ExcalidrawElement>) {
    const idx = elements.value.findIndex(e => e.id === id)
    if (idx !== -1) {
      elements.value[idx] = { ...elements.value[idx], ...updates, version: elements.value[idx].version + 1 } as ExcalidrawElement
    }
  }

  function deleteElements(ids: Set<string>) {
    for (const id of ids) {
      const el = elements.value.find(e => e.id === id)
      if (el) el.isDeleted = true
    }
  }

  function replaceElements(newElements: ExcalidrawElement[]) {
    elements.value = newElements
  }

  function replaceFiles(newFiles: Record<string, { dataURL: string; mimeType: string; created: number }>) {
    files.value = newFiles
  }

  function getElement(id: string): ExcalidrawElement | undefined {
    return elements.value.find(e => e.id === id)
  }

  function bringToFront(ids: string[]) {
    const idSet = new Set(ids)
    const moved = elements.value.filter(e => idSet.has(e.id))
    const rest = elements.value.filter(e => !idSet.has(e.id))
    elements.value = [...rest, ...moved]
  }

  function sendToBack(ids: string[]) {
    const idSet = new Set(ids)
    const moved = elements.value.filter(e => idSet.has(e.id))
    const rest = elements.value.filter(e => !idSet.has(e.id))
    elements.value = [...moved, ...rest]
  }

  function bringForward(ids: string[]) {
    const set = new Set(ids)
    for (let i = elements.value.length - 2; i >= 0; i--) {
      if (set.has(elements.value[i].id) && !set.has(elements.value[i + 1].id)) {
        ;[elements.value[i], elements.value[i + 1]] = [elements.value[i + 1], elements.value[i]]
      }
    }
  }

  function sendBackward(ids: string[]) {
    const set = new Set(ids)
    for (let i = 1; i < elements.value.length; i++) {
      if (set.has(elements.value[i].id) && !set.has(elements.value[i - 1].id)) {
        ;[elements.value[i], elements.value[i - 1]] = [elements.value[i - 1], elements.value[i]]
      }
    }
  }

  function clearScene() {
    elements.value = []
    files.value = {}
  }

  function toSceneData(appState: Partial<AppState>): SceneData {
    return {
      type: 'excalidraw',
      version: 2,
      source: 'excalidraw-desktop',
      elements: elements.value,
      appState,
      files: files.value,
    }
  }

  function loadSceneData(data: SceneData) {
    elements.value = data.elements || []
    files.value = data.files || {}
  }

  function addFile(id: string, dataURL: string, mimeType: string) {
    files.value[id] = { dataURL, mimeType, created: Date.now() }
  }

  return {
    elements,
    visibleElements,
    files,
    addElement,
    updateElement,
    deleteElements,
    replaceElements,
    replaceFiles,
    getElement,
    bringToFront,
    sendToBack,
    bringForward,
    sendBackward,
    clearScene,
    toSceneData,
    loadSceneData,
    addFile,
  }
})
