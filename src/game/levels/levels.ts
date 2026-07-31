import type { LevelConfig } from './levelTypes';
import { generateLevels, TOTAL_LEVELS } from './levelGenerator';
const levels = generateLevels();
export { TOTAL_LEVELS };
export const getLevels = (): LevelConfig[] => levels;
export const getLevel = (levelNumber:number):LevelConfig => { const level=levels[levelNumber-1]; if(!level||level.level!==levelNumber) throw new Error(`Invalid Voidline level lookup: ${levelNumber}`); return level; };
export const getNextLevel = (current:number):LevelConfig|null => current>=TOTAL_LEVELS?null:getLevel(current+1);
export const getLevelByNumber = getLevel;
