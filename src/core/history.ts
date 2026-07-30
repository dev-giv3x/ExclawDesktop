export class BoundedHistory<T> {
  private entries:T[]=[]
  private hashes:string[]=[]
  private index=-1
  constructor(private readonly limit=120) {}
  get size(){return this.entries.length}
  get canUndo(){return this.index>0}
  get canRedo(){return this.index<this.entries.length-1}
  push(state:T){
    const copy=structuredClone(state); const hash=JSON.stringify(copy)
    if(this.hashes[this.index]===hash)return
    if(this.index<this.entries.length-1){this.entries=this.entries.slice(0,this.index+1);this.hashes=this.hashes.slice(0,this.index+1)}
    this.entries.push(copy);this.hashes.push(hash)
    if(this.entries.length>this.limit){this.entries.shift();this.hashes.shift()} else this.index++
    if(this.index>=this.entries.length)this.index=this.entries.length-1
  }
  undo():T|null{if(!this.canUndo)return null;this.index--;return structuredClone(this.entries[this.index])}
  redo():T|null{if(!this.canRedo)return null;this.index++;return structuredClone(this.entries[this.index])}
  clear(){this.entries=[];this.hashes=[];this.index=-1}
}
