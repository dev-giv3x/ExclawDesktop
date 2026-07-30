import{beforeEach,describe,it,expect,vi}from'vitest'
import{createPinia,setActivePinia}from'pinia'
import{CanvasController}from'./CanvasController'
import{useSceneStore}from'@/state/sceneStore'
import{useAppStateStore}from'@/state/appStateStore'
import{useHistoryStore}from'@/history/historyStore'

const storage=new Map<string,string>()
Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>storage.get(k)??null,setItem:(k:string,v:string)=>storage.set(k,v)}})
function event(pointerId:number,x:number,y:number,button=0){return{pointerId,clientX:x,clientY:y,button,shiftKey:false,altKey:false}as PointerEvent}
function canvas(){let captured:number|null=null;return{setPointerCapture:(id:number)=>{captured=id},hasPointerCapture:(id:number)=>captured===id,releasePointerCapture:(id:number)=>{if(captured===id)captured=null},getBoundingClientRect:()=>({left:0,top:0})}as unknown as HTMLCanvasElement}

describe('CanvasController drawing completion',()=>{
 beforeEach(()=>{storage.clear();setActivePinia(createPinia())})
 it('keeps a rectangle after left-button release and ignores later lost capture cancellation',()=>{
  const scene=useSceneStore(),app=useAppStateStore(),history=useHistoryStore(),view=canvas();app.setTool('rectangle')
  const controller=new CanvasController(scene,app,history,vi.fn())
  controller.onPointerDown(event(1,10,10),view);controller.onPointerMove(event(1,110,70),view);controller.onPointerUp(event(1,110,70),view)
  expect(scene.visibleElements).toHaveLength(1);expect(scene.visibleElements[0]).toMatchObject({width:100,height:60,isDeleted:false})
  controller.cancelInteraction(view)
  expect(scene.visibleElements).toHaveLength(1)
 })
 it('keeps a line after left-button release',()=>{
  const scene=useSceneStore(),app=useAppStateStore(),history=useHistoryStore(),view=canvas();app.setTool('line')
  const controller=new CanvasController(scene,app,history,vi.fn())
  controller.onPointerDown(event(4,5,8),view);controller.onPointerMove(event(4,65,48),view);controller.onPointerUp(event(4,65,48),view)
  expect(scene.visibleElements).toHaveLength(1);expect(scene.visibleElements[0]).toMatchObject({type:'line',width:60,height:40,isDeleted:false})
 })
})
