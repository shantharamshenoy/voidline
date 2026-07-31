import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Game } from '../game/Game';

describe('Game UI and level loading', () => {
  const overlay = { addEventListener: vi.fn(), querySelector: vi.fn(() => null), hidden: true, innerHTML: '' };
  const title = { textContent: '' };
  const subtitle = { textContent: '', hidden: true };
  beforeEach(() => {
    title.textContent=''; subtitle.textContent=''; subtitle.hidden=true;
    Object.assign(globalThis, {
      window:{addEventListener:vi.fn(),location:{href:'http://localhost/'},confirm:vi.fn(()=>false),setTimeout:vi.fn()},
      document:{getElementById:vi.fn((id:string)=>id==='current-level-title'?title:id==='current-level-subtitle'?subtitle:overlay),addEventListener:vi.fn(),hidden:false},
      history:{replaceState:vi.fn()}
    });
  });

  it('puts the requested level title outside the canvas and removes redundant HUD rows', () => {
    const context={clearRect:vi.fn(),fillRect:vi.fn(),beginPath:vi.fn(),arc:vi.fn(),fill:vi.fn(),fillText:vi.fn()};
    const canvas={width:0,height:0,getContext:vi.fn(()=>context),parentElement:{getBoundingClientRect:()=>({width:900,height:630})}};
    const status={innerHTML:''}; const menu={innerHTML:'',addEventListener:vi.fn()};
    const game=new Game(canvas as unknown as HTMLCanvasElement,status as unknown as HTMLDivElement,menu as unknown as HTMLDivElement);
    (game as unknown as {startLevel(level:number):void}).startLevel(2);
    expect((game as unknown as {level:number}).level).toBe(2);
    expect(title.textContent).toBe('LEVEL 2 — OPEN SPACE');
    expect(status.innerHTML).not.toMatch(/<dt>Level<\/dt>|State:/);
    expect(status.innerHTML).toContain('<dt>Mode</dt><dd>Campaign</dd>');
    expect(context.fillText).not.toHaveBeenCalled();
  });
});
