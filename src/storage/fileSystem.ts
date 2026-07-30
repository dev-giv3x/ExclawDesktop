import { save, open } from '@tauri-apps/plugin-dialog'
import { invoke } from '@tauri-apps/api/core'
import type { SceneData } from '@/elements/types'
import { useSceneStore } from '@/state/sceneStore'
import { useAppStateStore } from '@/state/appStateStore'
import { useHistoryStore } from '@/history/historyStore'
import { usePagesStore } from '@/state/pagesStore'
import { basenameWithoutExtension, normalizeProject, type ProjectData } from '@/core/project'
import { prepareRecentFile } from '@/core/recentFile'

function serializeScene(scene: ReturnType<typeof useSceneStore>, app: ReturnType<typeof useAppStateStore>) {
  const pages=usePagesStore();pages.captureCurrent()
  const data:ProjectData={type:'excalidraw-desktop-project',version:3,source:'excalidraw-desktop',activePageId:pages.activePageId,pages:JSON.parse(JSON.stringify(pages.pages)),appState:{theme:app.theme,name:app.name}}
  return JSON.stringify(data,null,2)
}

export async function saveFile(scene: ReturnType<typeof useSceneStore>, app: ReturnType<typeof useAppStateStore>): Promise<boolean> {
  try {
    let filePath = app.filePath
    if (!filePath) {
      filePath = await save({ filters: [{ name: 'Excalidraw', extensions: ['excalidraw'] }], defaultPath: `${app.name}.excalidraw` })
      if (!filePath) return false
      app.filePath = filePath
      app.name = basenameWithoutExtension(filePath)
    }
    await invoke('write_text_file_native', { path: filePath, contents: serializeScene(scene, app) })
    app.isDirty = false
    app.lastSavedAt = Date.now()
    app.addRecentFile(filePath)
    app.statusMessage = ''
    return true
  } catch (error) {
    app.statusMessage = `Save failed: ${String(error)}`
    console.error(error)
    return false
  }
}

export async function saveFileAs(scene: ReturnType<typeof useSceneStore>, app: ReturnType<typeof useAppStateStore>) {
  const previous = app.filePath
  app.filePath = null
  const result = await saveFile(scene, app)
  if (!result) app.filePath = previous
  return result
}

export async function openFile(scene: ReturnType<typeof useSceneStore>, app: ReturnType<typeof useAppStateStore>, history: ReturnType<typeof useHistoryStore>) {
  try {
    const filePath = await open({ filters: [{ name: 'Excalidraw', extensions: ['excalidraw', 'json'] }], multiple: false })
    if (!filePath || typeof filePath !== 'string') return false
    const bytes = await invoke<number[]>('read_binary_file_native', { path: filePath })
    const raw = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes)))
    const project=normalizeProject(raw);usePagesStore().load(project.pages,project.activePageId)
    if (project.appState?.theme) app.setTheme(project.appState.theme as any)
    app.name=basenameWithoutExtension(filePath)
    app.filePath = filePath; app.isDirty = false; history.clear(); history.snapshot(scene.elements)
    app.addRecentFile(filePath)
    app.statusMessage = ''
    return true
  } catch (error) {
    app.statusMessage = `Open failed: ${String(error)}`
    return false
  }
}

export async function openRecentFile(filePath:string,scene:ReturnType<typeof useSceneStore>,app:ReturnType<typeof useAppStateStore>,history:ReturnType<typeof useHistoryStore>){
  try{
    const bytes=await invoke<number[]>('read_binary_file_native',{path:filePath})
    const prepared=prepareRecentFile(filePath,bytes)
    usePagesStore().load(prepared.project.pages,prepared.project.activePageId)
    if(prepared.project.appState?.theme)app.setTheme(prepared.project.appState.theme as any)
    app.name=prepared.name;app.filePath=prepared.path;app.isDirty=false;app.addRecentFile(prepared.path)
    history.clear();history.snapshot(scene.elements);app.statusMessage='';return true
  }catch(error){app.recentFiles=app.recentFiles.filter(path=>path!==filePath);localStorage.setItem('excalidraw-recent-files',JSON.stringify(app.recentFiles));app.statusMessage=`Open failed: ${String(error)}`;return false}
}

export type RasterFormat = 'png' | 'jpg' | 'jpeg'
export async function exportRaster(canvas: HTMLCanvasElement, app: ReturnType<typeof useAppStateStore>, format: RasterFormat): Promise<boolean> {
  try {
    const jpeg = format === 'jpg' || format === 'jpeg'
    const extension = jpeg ? format : 'png'
    const filePath = await save({
      filters: [{ name: jpeg ? 'JPEG Image' : 'PNG Image', extensions: jpeg ? ['jpg', 'jpeg'] : ['png'] }],
      defaultPath: `${app.name}.${extension}`,
    })
    if (!filePath) return false
    const exportCanvas = document.createElement('canvas')
    exportCanvas.width = canvas.width; exportCanvas.height = canvas.height
    const context = exportCanvas.getContext('2d')!
    if (jpeg) { context.fillStyle = app.theme === 'dark' ? '#12121a' : '#ffffff'; context.fillRect(0, 0, exportCanvas.width, exportCanvas.height) }
    context.drawImage(canvas, 0, 0)
    const mime = jpeg ? 'image/jpeg' : 'image/png'
    const blob = await new Promise<Blob | null>(resolve => exportCanvas.toBlob(resolve, mime, jpeg ? 0.92 : undefined))
    if (!blob) throw new Error('Canvas encoding failed')
    await invoke('write_binary_file_native', { path: filePath, contents: Array.from(new Uint8Array(await blob.arrayBuffer())) })
    app.statusMessage = `Exported: ${filePath}`
    return true
  } catch (error) {
    app.statusMessage = `Export failed: ${String(error)}`
    return false
  }
}

export async function pickImage(): Promise<{ dataURL: string; mime: string } | null> {
  const filePath = await open({ filters: [{ name: 'Images', extensions: ['png','jpg','jpeg','webp','gif','bmp'] }], multiple: false })
  if (!filePath || typeof filePath !== 'string') return null
  const bytes = new Uint8Array(await invoke<number[]>('read_binary_file_native', { path: filePath }))
  const ext = filePath.split('.').pop()?.toLowerCase()
  const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'svg' ? 'image/svg+xml' : `image/${ext || 'png'}`
  let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte)
  return { dataURL: `data:${mime};base64,${btoa(binary)}`, mime }
}
