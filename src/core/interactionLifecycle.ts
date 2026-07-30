export class PointerLifecycle {
  private active:number|null=null
  begin(pointerId:number){if(this.active!==null)return false;this.active=pointerId;return true}
  owns(pointerId:number){return this.active===pointerId}
  finish(pointerId:number){if(!this.owns(pointerId))return false;this.active=null;return true}
  cancel(){const active=this.active!==null;this.active=null;return active}
  get isActive(){return this.active!==null}
}