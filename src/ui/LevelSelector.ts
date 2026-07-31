import type { VoidlineSaveData } from '../core/Types';
export interface LevelSelectorOptions { mode:'campaign'|'practice';world:number;highestUnlockedLevel:number;selectedLevel?:number; }
export const clampWorld=(world:number):number=>Math.max(1,Math.min(20,world));
export function getLevelStatus(level:number,save:VoidlineSaveData):'gold'|'silver'|'bronze'|'completed'|'open'|'locked'{
  const unlocked=level<=save.highestUnlockedLevel;if(!unlocked)return'locked';
  const medal=save.medalsByLevel[level];if(medal)return medal;
  return level<save.highestUnlockedLevel||Boolean(save.bestScoreByLevel[level])?'completed':'open';
}
export function renderLevelSelector(container:HTMLElement,options:LevelSelectorOptions,save:VoidlineSaveData):void{
  const world=clampWorld(options.world),start=(world-1)*25+1;
  const tiles=Array.from({length:25},(_,i)=>{const level=start+i,status=getLevelStatus(level,save),locked=status==='locked',selected=options.selectedLevel===level;return `<button class="level-tile level-tile--${status}${selected?' level-tile--selected':''}" data-action="level-${level}" data-level="${level}" ${locked?'disabled':''}><span class="level-tile__number">${level}</span><span class="level-tile__status">${status.toUpperCase()}</span></button>`;}).join('');
  container.replaceChildren();
  container.innerHTML=`<div class="level-selector" data-selector-mode="${options.mode}"><h3>${options.mode==='practice'?'PRACTICE':'LEVEL SELECT'} · WORLD ${world}</h3><nav class="level-selector__nav" aria-label="World navigation"><button data-action="world-prev" ${world===1?'disabled':''}>‹ PREVIOUS</button><span>WORLD ${world} / 20</span><button data-action="world-next" ${world===20?'disabled':''}>NEXT ›</button></nav><div class="level-selector__body"><div class="level-grid">${tiles}</div></div><button data-action="menu">BACK</button></div>`;
}
