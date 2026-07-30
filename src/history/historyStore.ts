import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ExcalidrawElement } from '@/elements/types'
interface HistoryEntry{elements:ExcalidrawElement[];hash:string}
const MAX_HISTORY=120
export const useHistoryStore=defineStore('history',()=>{
 const stack=ref<HistoryEntry[]>([]),pointer=ref(-1),canUndo=ref(false),canRedo=ref(false)
 const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value))
 function flags(){canUndo.value=pointer.value>0;canRedo.value=pointer.value<stack.value.length-1}
 function snapshot(elements:ExcalidrawElement[]){
  const clean=elements.filter(el=>!el.isDeleted),hash=JSON.stringify(clean)
  if(stack.value[pointer.value]?.hash===hash)return
  if(pointer.value<stack.value.length-1)stack.value=stack.value.slice(0,pointer.value+1)
  stack.value.push({elements:clone(clean),hash})
  if(stack.value.length>MAX_HISTORY)stack.value.shift();else pointer.value++
  if(pointer.value>=stack.value.length)pointer.value=stack.value.length-1;flags()
 }
 function undo(){if(pointer.value<=0)return null;pointer.value--;flags();return clone(stack.value[pointer.value].elements)}
 function redo(){if(pointer.value>=stack.value.length-1)return null;pointer.value++;flags();return clone(stack.value[pointer.value].elements)}
 function clear(){stack.value=[];pointer.value=-1;flags()}
 return{stack,pointer,canUndo,canRedo,snapshot,undo,redo,clear}
})
