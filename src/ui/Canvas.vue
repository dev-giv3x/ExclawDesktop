<template>
  <div class="canvas-wrapper" ref="wrapperRef"
    @contextmenu.prevent="onContextMenu"
    @dragover.prevent
    @drop.prevent="onDrop"
  >
    <canvas ref="canvasRef"
      class="main-canvas"
      :style="{ cursor: cursorStyle }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="cancelInteraction"
      @lostpointercapture="onLostPointerCapture"
      @wheel.prevent="onWheel"
      @dblclick="onDblClick"
    />

    <TextEditor
      v-if="editingElement"
      :element="editingElement as TextElement"
      :zoom="app.zoom"
      :scrollX="app.scrollX"
      :scrollY="app.scrollY"
      @update="onTextUpdate"
      @done="onTextDone"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import type { ExcalidrawElement, TextElement, ToolType } from '@/elements/types'
import { useSceneStore } from '@/state/sceneStore'
import { useAppStateStore } from '@/state/appStateStore'
import { useHistoryStore } from '@/history/historyStore'
import { ExcalidrawRenderer } from '@/renderer/ExcalidrawRenderer'
import { CanvasController } from '@/canvas/CanvasController'
import { duplicateElement } from '@/elements/factory'
import TextEditor from './TextEditor.vue'
import { pickImage } from '@/storage/fileSystem'
import { useI18n } from '@/i18n'

const wrapperRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

const scene = useSceneStore()
const app = useAppStateStore()
const history = useHistoryStore()
const { t } = useI18n()

let renderer: ExcalidrawRenderer | null = null
let controller: CanvasController | null = null
let rafId: number | null = null
let dirty = false

const imageCache = new Map<string, HTMLImageElement>()
const laserPoints:{x:number;y:number;alpha:number}[]=[]
let laserRaf:number|null=null

async function insertImageFromDialog() {
  const picked = await pickImage()
  if (!picked) { app.setTool('selection'); return }
  const img = new Image()
  img.onload = () => {
    const pixels = img.width * img.height
    if (pixels > 100_000_000) { app.statusMessage = t('imageTooLarge'); app.setTool('selection'); return }
    if (pixels > 25_000_000 && !window.confirm(t('largeImageWarning'))) { app.setTool('selection'); return }
    const fileId = `img_${Date.now()}`
    scene.addFile(fileId, picked.dataURL, picked.mime)
    imageCache.set(fileId, img)
    const width = Math.min(img.width, 640)
    const height = width * img.height / img.width
    const center = app.screenToCanvas((wrapperRef.value?.clientWidth || 800) / 2, (wrapperRef.value?.clientHeight || 600) / 2)
    const el: ExcalidrawElement = {
      id: `${Date.now()}`, type:'image', x:center.x-width/2, y:center.y-height/2, width, height, angle:0,
      strokeColor:'transparent', backgroundColor:'transparent', fillStyle:'none', strokeWidth:0,
      strokeStyle:'solid', roughness:0, opacity:100, seed:Math.random()*1e9|0, version:1,
      isDeleted:false, locked:false, groupIds:[], boundElements:null, fileId, status:'loaded', scale:[1,1],
    }
    scene.addElement(el); app.setSelection([el.id]); app.setTool('selection'); app.isDirty=true; history.snapshot(scene.elements); scheduleRender()
  }
  img.src = picked.dataURL
}

const editingElement = computed(() => {
  if (!app.editingElementId) return null
  const el = scene.getElement(app.editingElementId)
  return el?.type === 'text' ? el : null
})

const selectedElement = computed(() => {
  const ids = app.getSelectedIds()
  if (ids.length === 1) return scene.getElement(ids[0]) ?? null
  return null
})

const cursorStyle = computed(() => {
  const tool = app.activeTool
  if (tool === 'hand') return 'grab'
  if (tool === 'laser') return 'crosshair'
  if (tool === 'eraser') return 'crosshair'
  if (tool === 'selection') {
    if (app.hasSelection()) return 'default'
    return 'default'
  }
  if (['rectangle', 'ellipse', 'diamond', 'arrow', 'line', 'freedraw'].includes(tool)) return 'crosshair'
  if (tool === 'text') return 'text'
  return 'default'
})

function scheduleRender() {
  dirty = true
  if (!rafId) {
    rafId = requestAnimationFrame(doRender)
  }
}

function doRender() {
  rafId = null
  if (!renderer || !dirty) return
  dirty = false

  renderer.render(scene.visibleElements, {
    zoom: app.zoom,
    scrollX: app.scrollX,
    scrollY: app.scrollY,
    theme: app.theme,
    gridEnabled: app.gridEnabled,
    gridSize: app.gridSize,
    backgroundColor: app.canvasBackground,
  }, imageCache)
  renderer.renderLaserTrail(laserPoints)

  renderer.renderSelectionBox(
    scene.visibleElements,
    new Set(app.getSelectedIds()),
    app.zoom,
    app.scrollX,
    app.scrollY,
    app.theme
  )

  const selBox = controller?.getSelectionBox()
  if (selBox) {
    renderer.renderSelectionRect(selBox.x1, selBox.y1, selBox.x2, selBox.y2, app.zoom, app.scrollX, app.scrollY)
  }
}

function onPointerDown(e: PointerEvent) {
  if(app.activeTool==='laser'){addLaserPoint(e);return}
  if(app.screenLocked||app.presentationMode)return
  controller?.onPointerDown(e, canvasRef.value!)
  scheduleRender()
}

function onPointerMove(e: PointerEvent) {
  if(app.activeTool==='laser'){addLaserPoint(e);return}
  if(app.screenLocked||app.presentationMode)return
  controller?.onPointerMove(e, canvasRef.value!)
  if (controller?.isDragging()) scheduleRender()
}

function onPointerUp(e: PointerEvent) {
  if(app.activeTool==='laser'||app.screenLocked||app.presentationMode)return
  controller?.onPointerUp(e, canvasRef.value!)
  app.isDirty = true
  scheduleRender()
}

function addLaserPoint(e:PointerEvent){const rect=canvasRef.value!.getBoundingClientRect();laserPoints.push({x:e.clientX-rect.left,y:e.clientY-rect.top,alpha:1});if(laserPoints.length>50)laserPoints.shift();if(laserRaf===null)laserRaf=requestAnimationFrame(fadeLaser);scheduleRender()}
function fadeLaser(){for(const p of laserPoints)p.alpha-=.045;while(laserPoints.length&&laserPoints[0].alpha<=0)laserPoints.shift();scheduleRender();laserRaf=laserPoints.length?requestAnimationFrame(fadeLaser):null}

function cancelInteraction() {
  controller?.cancelInteraction(canvasRef.value!)
  scheduleRender()
}

function onLostPointerCapture() { if (controller?.isDragging()) cancelInteraction() }


function onWheel(e: WheelEvent) {
  controller?.onWheel(e, canvasRef.value!)
  scheduleRender()
}

function onDblClick(e: MouseEvent) {
  if(app.screenLocked||app.presentationMode)return
  const pt = eventToCanvas(e)
  const els = [...scene.visibleElements].reverse()
  for (const el of els) {
    if (el.type === 'text' && !el.locked) {
      const dx = pt.x - (el.x + el.width / 2)
      const dy = pt.y - (el.y + el.height / 2)
      if (Math.abs(dx) <= el.width / 2 + 4 && Math.abs(dy) <= el.height / 2 + 4) {
        app.setSelection([el.id])
        app.editingElementId = el.id
        scheduleRender()
        return
      }
    }
  }
}

function onContextMenu(e: MouseEvent) {
  if(app.screenLocked||app.presentationMode)return
  const selectedIds = app.getSelectedIds()
  const items: any[] = []
  if (selectedIds.length) {
    items.push({ labelKey:'copy', shortcut:'Ctrl+C', action:copySelected })
    items.push({ labelKey:'paste', shortcut:'Ctrl+V', action:pasteCopied })
    items.push({ labelKey:'duplicate', shortcut:'Ctrl+D', action:duplicateSelected }, { divider:true })
    items.push({ labelKey:'bringForward', action:()=>{scene.bringForward(selectedIds);commit()} })
    items.push({ labelKey:'sendBackward', action:()=>{scene.sendBackward(selectedIds);commit()} })
    items.push({ labelKey:'bringToFront', action:()=>{scene.bringToFront(selectedIds);commit()} })
    items.push({ labelKey:'sendToBack', action:()=>{scene.sendToBack(selectedIds);commit()} }, { divider:true })
    const selected=selectedIds.map(id=>scene.getElement(id)).filter(Boolean) as ExcalidrawElement[]
    const locked=selected.every(el=>el.locked)
    items.push({ labelKey:locked?'unlock':'lock', action:()=>{for(const el of selected)scene.updateElement(el.id,{locked:!locked});commit()} })
    items.push({ labelKey:selected.some(el=>el.groupIds.length)?'ungroup':'group', disabled:selected.length<2&&!selected.some(el=>el.groupIds.length), action:()=>{toggleGroup(selected);commit()} })
    items.push({ divider:true }, { labelKey:'delete', shortcut:'Del', disabled:selected.every(el=>el.locked), danger:true, action:()=>{scene.deleteElements(new Set(selected.filter(el=>!el.locked).map(el=>el.id)));app.clearSelection();commit()} })
  } else {
    items.push({ labelKey:'paste', shortcut:'Ctrl+V', disabled:copied.length===0, action:pasteCopied })
    items.push({ labelKey:'selectAll', shortcut:'Ctrl+A', action:()=>{app.setSelection(scene.visibleElements.map(el=>el.id));scheduleRender()} })
  }
  app.showContextMenu(e.clientX,e.clientY,items)
}

function duplicateSelected() {
  const duped=app.getSelectedIds().map(id=>scene.getElement(id)).filter(Boolean).map(el=>duplicateElement(el!))
  for(const element of duped)scene.addElement(element)
  app.setSelection(duped.map(element=>element.id));commit()
}
let copied:ExcalidrawElement[]=[]
function copySelected(){copied=app.getSelectedIds().map(id=>scene.getElement(id)).filter(Boolean).map(el=>structuredClone(el!))}
function pasteCopied(){const added=copied.map(el=>duplicateElement(el));for(const el of added)scene.addElement(el);app.setSelection(added.map(el=>el.id));commit()}
function toggleGroup(selected:ExcalidrawElement[]){if(selected.some(el=>el.groupIds.length)){for(const el of selected)scene.updateElement(el.id,{groupIds:[]})}else if(selected.length>1){const group=`group_${Date.now()}`;for(const el of selected)scene.updateElement(el.id,{groupIds:[...el.groupIds,group]})}}
function commit(){history.snapshot(scene.elements);app.isDirty=true;scheduleRender()}

function onDrop(e: DragEvent) {
  if(app.screenLocked||app.presentationMode)return
  const files = e.dataTransfer?.files
  if (!files?.length) return
  const file = files[0]
  if (!file.type.startsWith('image/')) return

  const reader = new FileReader()
  reader.onload = (ev) => {
    const dataURL = ev.target?.result as string
    const img = new Image()
    img.onload = () => {
      const pt = eventToCanvas(e)
      const fileId = `img_${Date.now()}`
      scene.addFile(fileId, dataURL, file.type)
      imageCache.set(fileId, img)

      const el: ExcalidrawElement = {
        id: `${Date.now()}`,
        type: 'image',
        x: pt.x - img.width / 4,
        y: pt.y - img.height / 4,
        width: img.width / 2,
        height: img.height / 2,
        angle: 0,
        strokeColor: 'transparent',
        backgroundColor: 'transparent',
        fillStyle: 'none',
        strokeWidth: 0,
        strokeStyle: 'solid',
        roughness: 0,
        opacity: 100,
        seed: Math.random() * 1e9 | 0,
        version: 1,
        isDeleted: false,
        locked: false,
        groupIds: [],
        boundElements: null,
        fileId,
        status: 'loaded',
        scale: [1, 1],
      }
      scene.addElement(el)
      app.setSelection([el.id])
      history.snapshot(scene.elements)
      scheduleRender()
    }
    img.src = dataURL
  }
  reader.readAsDataURL(file)
}

function eventToCanvas(e: MouseEvent | DragEvent) {
  const rect = canvasRef.value!.getBoundingClientRect()
  return app.screenToCanvas(e.clientX - rect.left, e.clientY - rect.top)
}

function onTextUpdate(text: string) {
  if (!app.editingElementId) return
  const el = scene.getElement(app.editingElementId)
  if (!el || el.type !== 'text') return

  if (renderer && canvasRef.value) {
    const measured = renderer.measureText(text, (el as TextElement).fontSize, (el as TextElement).fontFamily)
    scene.updateElement(app.editingElementId, {
      text,
      originalText: text,
      width: Math.max(measured.width + 8, 20),
      height: Math.max(measured.height + 4, 20),
    } as any)
  } else {
    scene.updateElement(app.editingElementId, { text, originalText: text } as any)
  }
  scheduleRender()
}

function onTextDone() {
  if (app.editingElementId) {
    const el = scene.getElement(app.editingElementId)
    if (el && el.type === 'text' && !(el as TextElement).text.trim()) {
      scene.updateElement(app.editingElementId, { isDeleted: true })
    }
    history.snapshot(scene.elements)
  }
  app.editingElementId = null
  app.setTool('selection')
  scheduleRender()
}

function resize() {
  if (!wrapperRef.value || !renderer) return
  const { clientWidth, clientHeight } = wrapperRef.value
  renderer.resize(clientWidth, clientHeight)
  scheduleRender()
}

watch([() => app.scrollX, () => app.scrollY, () => app.zoom, () => app.theme, () => app.gridEnabled, () => app.canvasBackground,
  () => scene.elements, () => app.selectedElementIds, () => app.editingElementId], scheduleRender)
watch(() => app.activeTool, tool => { if (tool === 'image') void insertImageFromDialog() })

watch(() => scene.files, (files) => {
  for (const [id, file] of Object.entries(files)) {
    if (!imageCache.has(id)) {
      const img = new Image()
      img.onload = () => { imageCache.set(id, img); scheduleRender() }
      img.src = file.dataURL
    }
  }
}, { deep: true, immediate: true })

onMounted(async () => {
  await nextTick()
  if (!canvasRef.value || !wrapperRef.value) return

  renderer = new ExcalidrawRenderer(canvasRef.value)
  controller = new CanvasController(scene, app, history, scheduleRender)
  window.addEventListener('blur', cancelInteraction)


  resize()

  const ro = new ResizeObserver(resize)
  ro.observe(wrapperRef.value)

  onUnmounted(() => {
    ro.disconnect()
    if (rafId) cancelAnimationFrame(rafId)
    if (laserRaf) cancelAnimationFrame(laserRaf)
    for (const image of imageCache.values()) image.src = ''
    imageCache.clear()
    window.removeEventListener('blur', cancelInteraction)

  })

  scheduleRender()

  history.snapshot(scene.elements)
})

defineExpose({ scheduleRender, cancelInteraction, renderer: () => renderer, canvasRef })
</script>

<style scoped>
.canvas-wrapper {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.main-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
}
</style>
