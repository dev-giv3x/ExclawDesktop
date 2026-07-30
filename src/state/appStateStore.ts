import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ToolType, StrokeStyle, FillStyle } from '@/elements/types'

export type Locale = 'en' | 'ru' | 'zh'

export interface ToolDefaults {
  strokeColor: string
  backgroundColor: string
  fillStyle: FillStyle
  strokeWidth: number
  strokeStyle: StrokeStyle
  roughness: number
  opacity: number
  fontSize: number
  fontFamily: 1 | 2 | 3
  textAlign: 'left' | 'center' | 'right'
  cornerRadius: number
}

export const useAppStateStore = defineStore('appState', () => {
  const activeTool = ref<ToolType>('selection')
  const editingElementId = ref<string | null>(null)
  const selectedElementIds = ref<Record<string, boolean>>({})
  const theme = ref<'light' | 'dark'>('light')
  const locale = ref<Locale>((localStorage.getItem('excalidraw-locale') as Locale) || 'en')
  const gridEnabled = ref(false)
  const gridSize = ref(20)
  const scrollX = ref(0)
  const scrollY = ref(0)
  const zoom = ref(1)
  const showStats = ref(false)
  const name = ref('Untitled')
  const isDirty = ref(false)
  const filePath = ref<string | null>(null)
  const isLoading = ref(false)
  const autoSaveEnabled = ref(localStorage.getItem('excalidraw-autosave') === 'true')
  const lastSavedAt = ref<number | null>(null)
  const statusMessage = ref('')
  const spacePressed = ref(false)
  const screenLocked = ref(false)
  const presentationMode = ref(false)
  const canvasBackground = ref('#ffffff')
  const recentFiles = ref<string[]>(JSON.parse(localStorage.getItem('excalidraw-recent-files') || '[]'))
  const recentColors = ref<string[]>(JSON.parse(localStorage.getItem('excalidraw-recent-colors') || '[]'))
  const favoriteColors = ref<string[]>(JSON.parse(localStorage.getItem('excalidraw-favorite-colors') || '[]'))
  const contextMenu = ref<{ x: number; y: number; items: ContextMenuItem[] } | null>(null)
  const isWindowMaximized = ref(false)
  const toolDefaults = ref<ToolDefaults>({
    strokeColor: '#1e1e2e',
    backgroundColor: 'transparent',
    fillStyle: 'hachure',
    strokeWidth: 2,
    strokeStyle: 'solid',
    roughness: 1,
    opacity: 100,
    fontSize: 20,
    fontFamily: 1,
    textAlign: 'left',
    cornerRadius: 0,
  })

  function setTool(tool: ToolType) {
    if ((screenLocked.value || presentationMode.value) && tool !== 'laser') return
    activeTool.value = tool
    editingElementId.value = null
    if (tool !== 'selection') clearSelection()
  }

  function updateToolDefaults(updates: Partial<ToolDefaults>) {
    toolDefaults.value = { ...toolDefaults.value, ...updates }
  }
  function setScreenLocked(locked: boolean) { screenLocked.value = locked; clearSelection(); setTool(locked ? 'laser' : 'selection') }
  function setPresentationMode(enabled: boolean) { presentationMode.value = enabled; clearSelection(); setTool(enabled ? 'laser' : 'selection') }
  function setCanvasBackground(color: string) { canvasBackground.value = /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : '#ffffff' }

  function setSelection(ids: string[]) {
    selectedElementIds.value = {}
    for (const id of ids) selectedElementIds.value[id] = true
  }
  function addToSelection(id: string) { selectedElementIds.value[id] = true }
  function removeFromSelection(id: string) { delete selectedElementIds.value[id] }
  function clearSelection() { selectedElementIds.value = {} }
  function getSelectedIds(): string[] { return Object.keys(selectedElementIds.value) }
  function hasSelection(): boolean { return Object.keys(selectedElementIds.value).length > 0 }

  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
    document.documentElement.setAttribute('data-theme', theme.value)
  }
  function setTheme(t: 'light' | 'dark') {
    theme.value = t
    document.documentElement.setAttribute('data-theme', t)
  }
  function setLocale(next: Locale) {
    locale.value = next
    localStorage.setItem('excalidraw-locale', next)
    document.documentElement.lang = next
  }
  function toggleLocale() { setLocale(locale.value === 'en' ? 'ru' : locale.value === 'ru' ? 'zh' : 'en') }
  function setAutoSave(enabled: boolean) {
    autoSaveEnabled.value = enabled
    localStorage.setItem('excalidraw-autosave', String(enabled))
  }
  function addRecentFile(path:string){ recentFiles.value=[path,...recentFiles.value.filter(p=>p!==path)].slice(0,8); localStorage.setItem('excalidraw-recent-files',JSON.stringify(recentFiles.value)) }
  function addRecentColor(color:string){ recentColors.value=[color,...recentColors.value.filter(c=>c!==color)].slice(0,10); localStorage.setItem('excalidraw-recent-colors',JSON.stringify(recentColors.value)) }
  function toggleFavoriteColor(color:string){ favoriteColors.value=favoriteColors.value.includes(color)?favoriteColors.value.filter(c=>c!==color):[...favoriteColors.value,color]; localStorage.setItem('excalidraw-favorite-colors',JSON.stringify(favoriteColors.value)) }

  function setZoom(z: number, pivotX?: number, pivotY?: number) {
    const clampedZ = Math.max(0.1, Math.min(30, z))
    if (pivotX !== undefined && pivotY !== undefined) {
      const scale = clampedZ / zoom.value
      scrollX.value = pivotX - (pivotX - scrollX.value) * scale
      scrollY.value = pivotY - (pivotY - scrollY.value) * scale
    }
    zoom.value = clampedZ
  }
  function panBy(dx: number, dy: number) { scrollX.value += dx; scrollY.value += dy }
  function resetView() { scrollX.value = 0; scrollY.value = 0; zoom.value = 1 }
  function showContextMenu(x: number, y: number, items: ContextMenuItem[]) { contextMenu.value = { x, y, items } }
  function hideContextMenu() { contextMenu.value = null }
  function canvasToScreen(cx: number, cy: number) { return { x: cx * zoom.value + scrollX.value, y: cy * zoom.value + scrollY.value } }
  function screenToCanvas(sx: number, sy: number) { return { x: (sx - scrollX.value) / zoom.value, y: (sy - scrollY.value) / zoom.value } }

  return {
    activeTool, editingElementId, selectedElementIds, theme, locale, gridEnabled, gridSize,
    scrollX, scrollY, zoom, showStats, name, isDirty, filePath, isLoading, contextMenu,
    isWindowMaximized, toolDefaults, autoSaveEnabled, lastSavedAt, statusMessage, spacePressed, screenLocked, presentationMode, canvasBackground, recentFiles, recentColors, favoriteColors,
    setTool, updateToolDefaults, setSelection, addToSelection, removeFromSelection,
    clearSelection, getSelectedIds, hasSelection, toggleTheme, setTheme, setLocale,
    toggleLocale, setAutoSave, setScreenLocked, setPresentationMode, setCanvasBackground, addRecentFile, addRecentColor, toggleFavoriteColor, setZoom, panBy, resetView, showContextMenu, hideContextMenu,
    canvasToScreen, screenToCanvas,
  }
})

export interface ContextMenuItem {
  label?: string
  labelKey?: import('@/i18n').TranslationKey
  shortcut?: string
  icon?: string
  action: () => void
  danger?: boolean
  divider?: boolean
  disabled?: boolean
}
