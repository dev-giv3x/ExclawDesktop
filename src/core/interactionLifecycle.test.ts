import{describe,it,expect}from'vitest'
import{PointerLifecycle}from'./interactionLifecycle'
describe('PointerLifecycle',()=>{
 it('commits a pointer exactly once',()=>{const p=new PointerLifecycle();expect(p.begin(7)).toBe(true);expect(p.finish(7)).toBe(true);expect(p.finish(7)).toBe(false);expect(p.isActive).toBe(false)})
 it('does not let lost capture cancel a committed pointer',()=>{const p=new PointerLifecycle();p.begin(1);p.finish(1);expect(p.cancel()).toBe(false)})
})