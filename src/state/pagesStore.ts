import { defineStore } from 'pinia'
import { ref } from 'vue'
import { createPage, duplicatePage, type ProjectPage } from '@/core/project'
import { useSceneStore } from './sceneStore'
import { useAppStateStore } from './appStateStore'
import { useHistoryStore } from '@/history/historyStore'

export const usePagesStore=defineStore('pages',()=>{
 const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value))
 const first=createPage()
 const pages=ref<ProjectPage[]>([first])
 const activePageId=ref(first.id)
 function captureCurrent(){const page=pages.value.find(p=>p.id===activePageId.value);if(!page)return;const scene=useSceneStore(),app=useAppStateStore();page.elements=clone(scene.elements);page.files=clone(scene.files);page.canvas={scrollX:app.scrollX,scrollY:app.scrollY,zoom:app.zoom,gridEnabled:app.gridEnabled,gridSize:app.gridSize,backgroundColor:app.canvasBackground}}
 function restore(page:ProjectPage){const scene=useSceneStore(),app=useAppStateStore(),history=useHistoryStore();scene.replaceElements(clone(page.elements));scene.replaceFiles(clone(page.files));app.scrollX=page.canvas.scrollX;app.scrollY=page.canvas.scrollY;app.zoom=page.canvas.zoom;app.gridEnabled=page.canvas.gridEnabled;app.gridSize=page.canvas.gridSize;app.setCanvasBackground(page.canvas.backgroundColor||'#ffffff');app.clearSelection();history.clear();history.snapshot(scene.elements)}
 function switchPage(id:string){if(id===activePageId.value)return;captureCurrent();const p=pages.value.find(p=>p.id===id);if(p){activePageId.value=id;restore(p)}}
 function addPage(){captureCurrent();const p=createPage(`Page ${pages.value.length+1}`);pages.value.push(p);activePageId.value=p.id;restore(p)}
 function renamePage(id:string,name:string){const p=pages.value.find(p=>p.id===id);if(p&&name.trim())p.name=name.trim()}
 function removePage(id:string){if(pages.value.length===1)return;const i=pages.value.findIndex(p=>p.id===id);pages.value.splice(i,1);if(activePageId.value===id){activePageId.value=pages.value[Math.max(0,i-1)].id;restore(pages.value[Math.max(0,i-1)])}}
 function copyPage(id:string){captureCurrent();const i=pages.value.findIndex(p=>p.id===id);if(i<0)return;const p=duplicatePage(pages.value[i]);pages.value.splice(i+1,0,p);activePageId.value=p.id;restore(p)}
 function movePage(id:string,delta:number){const i=pages.value.findIndex(p=>p.id===id),j=i+delta;if(i<0||j<0||j>=pages.value.length)return;[pages.value[i],pages.value[j]]=[pages.value[j],pages.value[i]]}
 function load(newPages:ProjectPage[],active:string){pages.value=clone(newPages);activePageId.value=pages.value.some(p=>p.id===active)?active:pages.value[0].id;restore(pages.value.find(p=>p.id===activePageId.value)!)}
 function reset(){const p=createPage();pages.value=[p];activePageId.value=p.id;restore(p)}
 return{pages,activePageId,captureCurrent,switchPage,addPage,renamePage,removePage,copyPage,movePage,load,reset}
})
