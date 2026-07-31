import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('global input isolation',()=>{
  let keydown:(event:KeyboardEvent)=>void;
  beforeEach(()=>{
    class Element { isContentEditable=false; }
    class Input extends Element {} class Textarea extends Element {} class Select extends Element {}
    Object.assign(globalThis,{HTMLElement:Element,HTMLInputElement:Input,HTMLTextAreaElement:Textarea,HTMLSelectElement:Select,window:{addEventListener:vi.fn((type:string,handler:(event:KeyboardEvent)=>void)=>{if(type==='keydown')keydown=handler;})}});
  });
  it('does not capture R or WASD while an editable control has focus',async()=>{const {InputManager}=await import('../game/InputManager');const input=new (globalThis.HTMLInputElement as unknown as new()=>HTMLInputElement)();const manager=new InputManager();for(const key of ['r','w','a','s','d'])keydown({key,target:input,repeat:false,preventDefault:vi.fn()} as unknown as KeyboardEvent);expect(manager.consumePressed('r')).toBe(false);expect(manager.isDown('w')).toBe(false);});
  it('routes keys to an open modal instead of gameplay',async()=>{const {InputManager}=await import('../game/InputManager');const manager=new InputManager();const modal=vi.fn();manager.setModalHandlers(()=>true,modal);keydown({key:'r',target:new (globalThis.HTMLElement as unknown as new()=>HTMLElement)(),repeat:false} as unknown as KeyboardEvent);expect(modal).toHaveBeenCalledOnce();expect(manager.consumePressed('r')).toBe(false);});
});
