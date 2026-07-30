import type { ExcalidrawElement } from '@/elements/types'

export interface PageCanvasState { scrollX:number; scrollY:number; zoom:number; gridEnabled:boolean; gridSize:number; backgroundColor:string }
export interface ProjectPage {
  id:string
  name:string
  elements:ExcalidrawElement[]
  files:Record<string,{dataURL:string;mimeType:string;created:number}>
  canvas:PageCanvasState
}
export interface ProjectData {
  type:'excalidraw-desktop-project'
  version:3
  source:string
  activePageId:string
  pages:ProjectPage[]
  appState:Record<string,unknown>
}

const id = () => `page_${Date.now()}_${Math.random().toString(36).slice(2,8)}`
export function createPage(name='Page 1'):ProjectPage {
  return { id:id(), name, elements:[], files:{}, canvas:{scrollX:0,scrollY:0,zoom:1,gridEnabled:false,gridSize:20,backgroundColor:'#ffffff'} }
}
export function createProject():ProjectData {
  const page=createPage()
  return {type:'excalidraw-desktop-project',version:3,source:'excalidraw-desktop',activePageId:page.id,pages:[page],appState:{}}
}
export function duplicatePage(page:ProjectPage):ProjectPage {
  const copy=structuredClone(page); copy.id=id(); copy.name=`${page.name} copy`; return copy
}
export function basenameWithoutExtension(filePath:string):string {
  const base=filePath.replace(/\\/g,'/').split('/').pop() || 'Untitled'
  return base.replace(/\.[^.]+$/,'') || 'Untitled'
}
export function normalizeProject(data:any):ProjectData {
  if(data?.type==='excalidraw-desktop-project' && Array.isArray(data.pages)) return data
  const project=createProject()
  project.pages[0].elements=structuredClone(data?.elements || [])
  project.pages[0].files=structuredClone(data?.files || {})
  project.pages[0].canvas={scrollX:data?.appState?.scrollX ?? 0,scrollY:data?.appState?.scrollY ?? 0,zoom:data?.appState?.zoom ?? 1,gridEnabled:data?.appState?.gridEnabled ?? false,gridSize:data?.appState?.gridSize ?? 20,backgroundColor:data?.appState?.backgroundColor ?? '#ffffff'}
  project.appState=structuredClone(data?.appState || {})
  return project
}
