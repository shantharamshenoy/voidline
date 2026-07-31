import { describe, expect, it } from 'vitest';
import { generateLevels } from '../game/levels/levelGenerator';
import { getLevel, getLevels } from '../game/levels/levels';

describe('500-level campaign generation', () => {
  it('generates exactly 20 worlds of 25 ordered levels', () => { const levels=getLevels();expect(levels).toHaveLength(500);for(let i=0;i<500;i++){expect(levels[i].level).toBe(i+1);expect(levels[i].world).toBe(Math.floor(i/25)+1);} });
  it('is deterministic', () => expect(generateLevels()).toEqual(generateLevels()));
  it('marks every 25th level as a Trial', () => { for(let level=1;level<=500;level++)expect(getLevel(level).isTrial).toBe(level%25===0); });
  it('introduces exterior threats only after Level 100', () => { expect(getLevel(100).exteriorEnemies).toHaveLength(0);expect(getLevel(101).exteriorEnemies[0].behavior).toBe('orbiter'); });
  it('defines final Containment without Level 501', () => { expect(getLevel(500)).toMatchObject({name:'Containment',captureTarget:90,isTrial:true});expect(()=>getLevel(501)).toThrow(); });
});
