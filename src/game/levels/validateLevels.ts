import { EnemyBehavior } from '../../core/Types';
import type { LevelConfig } from './levelTypes';
import { getLevels } from './levels';
import { TOTAL_LEVELS } from './levelGenerator';

export const validateLevels = (): void => {
  const levels = getLevels();
  if (levels.length !== TOTAL_LEVELS) {
    throw new Error(`Expected ${TOTAL_LEVELS} levels, received ${levels.length}`);
  }

  const seen = new Set<number>();
  for (let levelNumber = 1; levelNumber <= TOTAL_LEVELS; levelNumber += 1) {
    const config = levels[levelNumber - 1];
    if (!config) throw new Error(`Missing level configuration for Level ${levelNumber}`);
    if (config.level !== levelNumber) throw new Error(`Level ordering mismatch at index ${levelNumber - 1}: expected ${levelNumber}, received ${config.level}`);
  }
  levels.forEach((level, index) => {
    if (level.level !== index + 1) {
      throw new Error(`Level numbers must be sequential; expected ${index + 1}, received ${level.level}`);
    }
    if (seen.has(level.level)) {
      throw new Error(`Duplicate level number ${level.level}`);
    }
    seen.add(level.level);
    if (level.captureTarget < 50 || level.captureTarget > 95) {
      throw new Error(`Level ${level.level} has invalid capture target ${level.captureTarget}`);
    }
    if (level.parTimeSeconds <= 0) {
      throw new Error(`Level ${level.level} has invalid par time`);
    }
    const enemyCount = level.enemies.reduce((count, enemy) => count + enemy.count, 0);
    if (enemyCount <= 0) {
      throw new Error(`Level ${level.level} must include at least one enemy`);
    }
    if (enemyCount > level.enemyCap) throw new Error(`Level ${level.level} exceeds its enemy cap`);
    if (level.world !== Math.ceil(level.level / 25)) throw new Error(`Level ${level.level} has invalid world`);
    if (level.isTrial !== (level.level % 25 === 0)) throw new Error(`Level ${level.level} has invalid Trial marker`);
    level.enemies.forEach((enemy) => {
      if (!Object.values(EnemyBehavior).includes(enemy.behavior)) {
        throw new Error(`Level ${level.level} uses unsupported behavior ${enemy.behavior}`);
      }
    });
  });
};
