import { describe,expect,it,vi } from 'vitest';
import { createDefaultSave } from '../core/Storage';
import { clampWorld,getLevelStatus,renderLevelSelector } from '../ui/LevelSelector';
const render=(world:number,highest=1)=>{const save=createDefaultSave();save.highestUnlockedLevel=highest;const container={innerHTML:'stale',replaceChildren:vi.fn()} as unknown as HTMLElement;renderLevelSelector(container,{mode:'campaign',world,highestUnlockedLevel:highest},save);return{html:container.innerHTML,container,save};};
describe('level selector',()=>{
  it('renders exactly one ordered 5x5 world grid',()=>{const {html,container}=render(1);expect((html.match(/class="level-grid"/g)??[])).toHaveLength(1);expect((html.match(/class="level-tile /g)??[])).toHaveLength(25);expect(html).toContain('data-level="1"');expect(html).toContain('data-level="25"');expect(container.replaceChildren).toHaveBeenCalledOnce();});
  it('replaces prior content and renders World 2 as Levels 26–50',()=>{const {html}=render(2,50);expect(html).toContain('data-level="26"');expect(html).toContain('data-level="50"');expect(html).not.toContain('data-level="25"');});
  it('assigns mutually exclusive open, completed, medal, and locked states',()=>{const {save}=render(1,15);save.medalsByLevel[4]='gold';expect(getLevelStatus(4,save)).toBe('gold');expect(getLevelStatus(14,save)).toBe('completed');expect(getLevelStatus(15,save)).toBe('open');expect(getLevelStatus(16,save)).toBe('locked');});
  it('clamps world navigation to 1–20',()=>{expect(clampWorld(-2)).toBe(1);expect(clampWorld(21)).toBe(20);});
});
