import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
describe('UI structure',()=>{
  it('renders the semantic level title outside the canvas',()=>{const source=readFileSync(new URL('../main.ts',import.meta.url),'utf8');expect(source.indexOf('current-level-title')).toBeLessThan(source.indexOf('game-canvas'));expect(source).toContain('game-stage__header');});
  it('keeps gameplay controls configured',()=>{const source=readFileSync(new URL('../game/InputManager.ts',import.meta.url),'utf8');for(const key of ['arrowup','arrowdown','arrowleft','arrowright','enter','escape'])expect(source).toContain(key);});
});
