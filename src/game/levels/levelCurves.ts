export const getCaptureTarget = (level: number): number => {
  if (level <= 10) return 72 + Math.floor((level - 1) * 0.7);
  if (level <= 50) return 78 + Math.floor((level - 10) / 14);
  if (level <= 150) return 81 + Math.floor((level - 50) / 35);
  if (level <= 300) return 84 + Math.floor((level - 150) / 60);
  if (level <= 450) return 86 + Math.floor((level - 300) / 75);
  return 88;
};
export const getBaseEnemySpeed = (level: number): number => 0.95 + Math.log2(1 + level / 15) * 0.18;
export const getParTime = (level: number): number => Math.max(70, Math.round(108 - Math.log2(1 + level) * 4));
