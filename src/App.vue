<template>
  <div class="app" :data-theme="app.theme" tabindex="0" ref="appRef">
    <TitleBar
      :title="app.name"
      :isDirty="app.isDirty"
      :isMaximized="app.isWindowMaximized"
      :locale="app.locale"
      :theme="app.theme"

      @minimize="windowMinimize"
      @maximize="windowMaximize"
      @close="windowClose"
      @set-locale="app.setLocale"
      @toggle-theme="app.toggleTheme(); scheduleRender()"

    />

    <div class="app-body">
      <CanvasView ref="canvasViewRef" />

      <Toolbar
        v-if="!app.presentationMode"
        :activeTool="app.activeTool"
        :canUndo="history.canUndo"
        :canRedo="history.canRedo"
        :gridEnabled="app.gridEnabled"
        :theme="app.theme"
        :zoom="app.zoom"
        :screenLocked="app.screenLocked"
        :presentationMode="app.presentationMode"
        :canvasBackground="app.canvasBackground"
        @select-tool="app.setTool"
        @undo="doUndo"
        @redo="doRedo"
        @toggle-grid="app.gridEnabled = !app.gridEnabled"
        @reset-view="app.resetView"
        @toggle-theme="app.toggleTheme"
        @zoom-in="app.setZoom(app.zoom * 1.2)"
        @zoom-out="app.setZoom(app.zoom / 1.2)"
        @toggle-screen-lock="app.setScreenLocked(!app.screenLocked); scheduleRender()"
        @toggle-presentation="app.setPresentationMode(true); scheduleRender()"
        @set-background="setPageBackground"
      />

      <MenuBar v-if="!app.presentationMode" :menus="fileMenus" />

      <PropertiesPanel v-if="!app.presentationMode && !app.screenLocked"
        :selectedElement="selectedElement"

        @update="onElementUpdate"
        @delete="deleteSelected"
        @duplicate="duplicateSelected"
        @bring-to-front="scene.bringToFront(app.getSelectedIds()); scheduleRender()"
        @send-to-back="scene.sendToBack(app.getSelectedIds()); scheduleRender()"
      />

      <ContextMenu />
      <PageBar v-if="!app.presentationMode" @changed="onPageChanged" />
      <button v-if="app.presentationMode" class="presentation-exit" @click="app.setPresentationMode(false); scheduleRender()">{{ t('exitPresentation') }}</button>

      <div v-if="!app.presentationMode" class="bottom-actions panel">
        <label class="autosave-control" :title="!app.filePath ? t('autosaveNeedsFile') : t('autosave')">
          <span>{{ t('autosave') }}</span>
          <input type="checkbox" :checked="app.autoSaveEnabled" @change="toggleAutoSave" />
          <span class="switch" />
        </label>
        <div class="help-hover" tabindex="0"><span class="help-mark">?</span><div class="help-card">{{ t('help') }} — <a href="#" @click.prevent="openProjectPage">https://github.com/dev-giv3x/ExclawDesktop</a></div></div>
      </div>
      <div v-if="app.statusMessage" class="status-toast">{{ app.statusMessage }}</div>

      <div v-if="app.showStats" class="stats-panel panel">
        <div class="stat">Elements: {{ scene.visibleElements.length }}</div>
        <div class="stat">Selected: {{ app.getSelectedIds().length }}</div>
        <div class="stat">Zoom: {{ Math.round(app.zoom * 100) }}%</div>
        <div class="stat">Scroll: {{ Math.round(app.scrollX) }}, {{ Math.round(app.scrollY) }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { listen } from '@tauri-apps/api/event'
import { invoke } from '@tauri-apps/api/core'
import { open as openExternal } from '@tauri-apps/plugin-shell'
import TitleBar from '@/ui/TitleBar.vue'
import Toolbar from '@/ui/Toolbar.vue'
import MenuBar from '@/ui/MenuBar.vue'
import PropertiesPanel from '@/ui/PropertiesPanel.vue'
import ContextMenu from '@/ui/ContextMenu.vue'
import PageBar from '@/ui/PageBar.vue'
import CanvasView from '@/ui/Canvas.vue'
import { useSceneStore } from '@/state/sceneStore'
import { useAppStateStore } from '@/state/appStateStore'
import { useHistoryStore } from '@/history/historyStore'
import { usePagesStore } from '@/state/pagesStore'
import { useKeyboardShortcuts } from '@/canvas/keyboardShortcuts'
import { duplicateElement } from '@/elements/factory'
import type { ExcalidrawElement } from '@/elements/types'
import { useI18n } from '@/i18n'
import {
  saveFile, saveFileAs, openFile, openRecentFile, exportRaster, type RasterFormat
} from '@/storage/fileSystem'

const appRef = ref<HTMLDivElement | null>(null)
const canvasViewRef = ref<InstanceType<typeof CanvasView> | null>(null)

const scene = useSceneStore()
const app = useAppStateStore()
const history = useHistoryStore()
const pages = usePagesStore()
const { t } = useI18n()

const { onKeyDown: kbOnKeyDown, onKeyUp: kbOnKeyUp } = useKeyboardShortcuts(scheduleRender)

function scheduleRender() {
  canvasViewRef.value?.scheduleRender()
}

const selectedElement = computed(() => {
  const ids = app.getSelectedIds()
  if (ids.length === 1) return scene.getElement(ids[0]) ?? null
  return null
})

function onKeyDown(e: KeyboardEvent) {
  if (app.presentationMode && e.key === 'Escape') { e.preventDefault(); app.setPresentationMode(false); scheduleRender(); return }
  if (e.key === 'Escape') {
    canvasViewRef.value?.cancelInteraction(); app.setTool('selection'); app.editingElementId = null; app.spacePressed = false; scheduleRender(); return
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault(); void (e.shiftKey ? saveFileAs(scene, app) : saveFile(scene, app)); return
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') { e.preventDefault(); newDrawing(); return }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') { e.preventDefault(); void openFile(scene, app, history).then(scheduleRender); return }
  kbOnKeyDown(e)
}
function onKeyUp(e: KeyboardEvent) { kbOnKeyUp(e) }

function doUndo() {
  const elements = history.undo()
  if (elements) { scene.replaceElements(elements); scheduleRender() }
}

function doRedo() {
  const elements = history.redo()
  if (elements) { scene.replaceElements(elements); scheduleRender() }
}

function onElementUpdate(id: string, updates: Partial<ExcalidrawElement>) {
  scene.updateElement(id, updates)
  history.snapshot(scene.elements)
  app.isDirty = true
  scheduleRender()
}

function deleteSelected() {
  scene.deleteElements(new Set(app.getSelectedIds().filter(id => !scene.getElement(id)?.locked)))
  app.clearSelection()
  history.snapshot(scene.elements)
  app.isDirty = true
  scheduleRender()
}

function duplicateSelected() {
  const ids = app.getSelectedIds()
  const duped: ExcalidrawElement[] = []
  for (const id of ids) {
    const el = scene.getElement(id)
    if (el) { const d = duplicateElement(el); scene.addElement(d); duped.push(d) }
  }
  app.setSelection(duped.map(e => e.id))
  history.snapshot(scene.elements)
  app.isDirty = true
  scheduleRender()
}

async function windowMinimize() {
  await invoke('window_action', { action: 'hide' })
}
async function windowMaximize() {
  try {
    appRef.value?.classList.add('window-resizing')
    const maximized = await getCurrentWindow().isMaximized()
    await invoke('window_action', { action: maximized ? 'unmaximize' : 'maximize' })
    app.isWindowMaximized = !maximized
    window.setTimeout(() => appRef.value?.classList.remove('window-resizing'), 180)
  } catch (error) { app.statusMessage = String(error) }
}
async function windowClose() {
  if (app.isDirty) {
    const saved = await saveFile(scene, app)
    if (!saved) {
    }
  }
  try { await invoke('window_action', { action: 'close' }) } catch (error) { app.statusMessage = String(error) }
}

onMounted(async () => {
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  try {
    const win = getCurrentWindow()
    await win.onResized(async () => {
      app.isWindowMaximized = await win.isMaximized()
    })
    await win.setFocus()
  } catch {}

  appRef.value?.focus()


  document.documentElement.setAttribute('data-theme', app.theme)
  document.documentElement.lang = app.locale
  await listen('tray-new', newDrawing)
  await listen('tray-toggle-locale', app.toggleLocale)
})
onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
})

function newDrawing() {
  pages.reset(); app.name = 'Untitled'; app.filePath = null; app.isDirty = false; scheduleRender()
}
function onPageChanged(dirty:boolean) { if(dirty) app.isDirty=true; scheduleRender() }
function setPageBackground(color:string){app.setCanvasBackground(color);app.isDirty=true;pages.captureCurrent();scheduleRender()}

const fileMenus = computed(() => [
  {
    label: t('file'),
    items: [
      { label: t('new'), shortcut: 'Ctrl+N', action: newDrawing },
      { label: t('open'), shortcut: 'Ctrl+O', action: () => openFile(scene, app, history).then(() => scheduleRender()) },
      ...app.recentFiles.map(path => ({ label: `↳ ${path.replace(/\\/g,'/').split('/').pop()}`, action: () => openRecentFile(path,scene,app,history).then(() => scheduleRender()) })),
      { label: t('save'), shortcut: 'Ctrl+S', action: () => saveFile(scene, app) },
      { label: t('saveAs'), shortcut: 'Ctrl+Shift+S', action: () => saveFileAs(scene, app) },
      { divider: true },
      { label: t('exportPng'), shortcut: 'Ctrl+Shift+E', action: exportPNG },
      { label: t('exportJpg'), action: () => exportImage('jpg') },
      { divider: true },
      { label: t('close'), shortcut: 'Alt+F4', action: windowClose },
    ],
  },
  {
    label: t('edit'),
    items: [
      { label: t('undo'), shortcut: 'Ctrl+Z', action: doUndo, disabled: !history.canUndo },
      { label: t('redo'), shortcut: 'Ctrl+Y', action: doRedo, disabled: !history.canRedo },
      { divider: true },
      { label: t('selectAll'), shortcut: 'Ctrl+A', action: () => { app.setSelection(scene.visibleElements.map(e => e.id)); scheduleRender() } },
      { label: t('duplicate'), shortcut: 'Ctrl+D', action: () => { duplicateSelected(); scheduleRender() } },
      { label: t('delete'), shortcut: 'Del', action: () => { deleteSelected(); scheduleRender() }, disabled: !app.hasSelection() },
    ],
  },

])

async function exportPNG() {
  await exportImage('png')
}
function fitAll() {
  const elements=scene.visibleElements
  if(!elements.length){app.resetView();scheduleRender();return}
  const minX=Math.min(...elements.map(el=>el.x)),minY=Math.min(...elements.map(el=>el.y))
  const maxX=Math.max(...elements.map(el=>el.x+el.width)),maxY=Math.max(...elements.map(el=>el.y+el.height))
  const width=window.innerWidth-320,height=window.innerHeight-140
  const zoom=Math.min(width/Math.max(maxX-minX,1),height/Math.max(maxY-minY,1),2)*.85
  app.zoom=zoom;app.scrollX=140-minX*zoom+Math.max(0,(width-(maxX-minX)*zoom)/2);app.scrollY=70-minY*zoom+Math.max(0,(height-(maxY-minY)*zoom)/2);scheduleRender()
}
async function exportImage(format: RasterFormat) {
  const canvas = canvasViewRef.value?.canvasRef
  if (canvas) await exportRaster(canvas, app, format)
}
async function toggleAutoSave(event: Event) {
  const enabled = (event.target as HTMLInputElement).checked
  if (enabled && !app.filePath && !(await saveFile(scene, app))) return
  app.setAutoSave(enabled)
  if (enabled && app.isDirty) await saveFile(scene, app)
}
async function openProjectPage() { await openExternal('https://github.com/dev-giv3x/ExclawDesktop') }

let autoSaveTimer: number | undefined
watch([() => scene.elements, () => scene.files], () => {
  app.isDirty = true
  if (!app.autoSaveEnabled || !app.filePath) return
  window.clearTimeout(autoSaveTimer)
  autoSaveTimer = window.setTimeout(() => void saveFile(scene, app), 350)
}, { deep: true })
watch(() => app.statusMessage, message => {
  if (message) window.setTimeout(() => { if (app.statusMessage === message) app.statusMessage = '' }, 4000)
})

watch(() => app.name, (name) => {
  document.title = name
})
</script>

<style>
@import './styles/main.css';

.app {
  display: flex;
  flex-direction: column;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  outline: none;
  background: var(--color-bg);
  color: var(--color-text);
}

.app-body {
  flex: 1;
  position: relative;
  overflow: hidden;
  display: flex;
}

.stats-panel {
  position: absolute;
  bottom: 62px;
  left: 12px;
  padding: 8px 12px;
  font-size: 11px;
  font-family: monospace;
  line-height: 1.8;
  z-index: 100;
  color: var(--color-text-2);
  pointer-events: none;
}

.stat { white-space: nowrap; }
.presentation-exit{position:absolute;top:14px;right:16px;z-index:300;padding:9px 14px;border:1px solid rgba(255,255,255,.3);border-radius:9px;background:rgba(25,25,32,.82);backdrop-filter:blur(8px);color:#fff;font:600 12px var(--font-ui);cursor:pointer;box-shadow:var(--shadow-lg)}.presentation-exit:hover{background:#6965db}
.bottom-actions{position:absolute;bottom:12px;left:12px;z-index:110;display:flex;align-items:center;gap:8px;padding:6px 8px}.autosave-control{display:flex;align-items:center;gap:7px;font-size:11px;font-weight:600;cursor:pointer}.autosave-control input{position:absolute;opacity:0}.switch{width:30px;height:18px;border-radius:10px;background:var(--color-border);position:relative;transition:.15s}.switch:after{content:'';position:absolute;width:14px;height:14px;left:2px;top:2px;border-radius:50%;background:white;transition:.15s}.autosave-control input:checked+.switch{background:var(--color-primary)}.autosave-control input:checked+.switch:after{transform:translateX(12px)}.help-hover{position:relative;width:28px;height:28px;display:grid;place-items:center}.help-mark{color:var(--color-primary);font-weight:900;font-size:17px;cursor:help}.help-card{display:none;position:absolute;left:0;bottom:34px;width:310px;padding:10px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-surface);box-shadow:var(--shadow-lg);font-size:12px}.help-hover:hover .help-card,.help-hover:focus-within .help-card{display:block}.help-card a{color:var(--color-primary);user-select:text}.status-toast{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);z-index:130;padding:8px 14px;border-radius:8px;background:var(--color-surface);box-shadow:var(--shadow-lg);font-size:12px}.window-resizing .app-body{opacity:.985;transition:opacity .12s ease}.window-resizing *{animation:none!important}
</style>
