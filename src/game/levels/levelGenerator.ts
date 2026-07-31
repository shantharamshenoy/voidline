import { EnemyBehavior, ExteriorEnemyBehavior, ObstacleType } from '../../core/Types';
import type { EnemySpawnConfig, ExteriorEnemySpawnConfig, LevelConfig, ObstacleConfig } from './levelTypes';
import { getBaseEnemySpeed, getCaptureTarget, getParTime } from './levelCurves';
import { getWorld, getWorldName } from './worldDefinitions';

export const TOTAL_LEVELS = 500;
const milestoneNames: Record<number, string> = { 1:'First Cut',2:'Open Space',10:'First Trial',20:'Momentum Trial',25:'First Contact Trial',50:'Crossfire Trial',75:'Broken Ground Trial',100:'Pressure Lines Trial',125:'Outer Orbit Trial',150:'Brickworks Trial',175:'Pipe Maze Trial',200:'Live Circuit Trial',225:'Shifting Walls Trial',250:'Dark Matter Trial',275:'Split Field Trial',300:'Siege Grid Trial',325:'Crossed Signals Trial',350:'Fracture Zone Trial',375:'Overload Trial',400:'Dead Space Trial',425:'Collapse Trial',450:'Event Horizon Trial',475:'The Last Divide Trial',500:'Containment' };

const createEnemies = (level: number, speed: number): EnemySpawnConfig[] => {
  const early: Array<[number,number,number]> = [[2,0,0],[2,0,0],[2,1,0],[3,0,0],[2,1,0],[3,1,0],[2,2,0],[4,0,0],[3,2,0],[3,2,1]];
  if(level<=10){const [standard,fast,heavy]=early[level-1];const result:EnemySpawnConfig[]=[{behavior:EnemyBehavior.Standard,count:standard,speed,radius:1.4}];if(fast)result.push({behavior:EnemyBehavior.Fast,count:fast,speed:speed*1.13,radius:1.2});if(heavy)result.push({behavior:EnemyBehavior.Heavy,count:heavy,speed:speed*.85,radius:2.1});return result;}
  const count = Math.min(12, 2 + Math.floor(level / 45));
  const enemies: EnemySpawnConfig[] = [{ behavior: EnemyBehavior.Standard, count: Math.max(1, count - Math.floor(count / 3)), speed, radius: 1.4 }];
  if (level >= 3) enemies.push({ behavior: EnemyBehavior.Fast, count: Math.max(1, Math.floor(count / 3)), speed: speed * 1.13, radius: 1.2 });
  if (level >= 50 && level % 4 === 0) enemies.push({ behavior: EnemyBehavior.Heavy, count: 1, speed: speed * .82, radius: 2.1 });
  if (level >= 75 && level % 3 === 0) enemies.push({ behavior: EnemyBehavior.Erratic, count: 1, speed, radius: 1.4 });
  if (level >= 250 && level % 5 === 0) enemies.push({ behavior: EnemyBehavior.Splitter, count: 1, speed: speed * .9, radius: 1.2 });
  if (level >= 325 && level % 4 === 0) enemies.push({ behavior: EnemyBehavior.Hunter, count: 1, speed, radius: 1.3 });
  return enemies;
};
const createExterior = (level: number, speed: number): ExteriorEnemySpawnConfig[] => {
  if (level <= 100) return [];
  const behavior = level >= 326 ? ExteriorEnemyBehavior.Seeker : level >= 226 ? ExteriorEnemyBehavior.Ricochet : level >= 111 ? ExteriorEnemyBehavior.Patrol : ExteriorEnemyBehavior.Orbiter;
  return [{ behavior, count: level >= 151 ? 2 : 1, speed: speed * .72 }];
};
const createObstacles = (level: number): ObstacleConfig[] => {
  if (level <= 25) return [];
  const type = level >= 326 ? ObstacleType.MovingBarrier : level >= 276 ? ObstacleType.BreakableWall : level >= 226 ? ObstacleType.HazardWall : level >= 201 ? ObstacleType.Gate : level >= 176 ? ObstacleType.Bumper : level >= 151 ? ObstacleType.Pipe : level >= 51 ? ObstacleType.Brick : ObstacleType.SolidBlock;
  const count = Math.min(5, 1 + Math.floor((level - 26) / 100));
  return Array.from({length:count},(_,i)=>({ id:`${type}-${level}-${i}`, type, x:18 + (i * 17) % 58, y:18 + (i * 11) % 30, width:type===ObstacleType.Pipe?18:6, height:type===ObstacleType.Pipe?3:6 }));
};
export const generateLevel = (level: number): LevelConfig => {
  const speed = getBaseEnemySpeed(level), isTrial = level % 25 === 0;
  const enemies = createEnemies(level, speed);
  const earlyTargets=[72,73,74,75,76,76,77,78,78,79];
  return { level, name: milestoneNames[level] ?? `${getWorldName(level)} ${((level - 1) % 25) + 1}`, captureTarget: level === 500 ? 90 : level<=10?earlyTargets[level-1]:getCaptureTarget(level), parTimeSeconds: getParTime(level), playerSpeed: speed * 1.28, enemyCollisionEnabled: level >= 75, enemies, obstacles:createObstacles(level), modifiers:[...(level>=76&&level%4===0?['speed-pulse']:[]),...(level>=226?['low-visibility']:[]),...(level>=300?['timed-pressure']:[])], world:getWorld(level), isTrial, enemyCap:enemies.reduce((n,e)=>n+e.count,0)+4, exteriorEnemies:createExterior(level,speed) };
};
export const generateLevels = (): LevelConfig[] => Array.from({length:TOTAL_LEVELS},(_,i)=>generateLevel(i+1));
