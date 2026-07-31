export const WORLD_NAMES = ['First Contact','Crossfire','Broken Ground','Pressure Lines','Outer Orbit','Brickworks','Pipe Maze','Live Circuit','Shifting Walls','Dark Matter','Split Field','Siege Grid','Crossed Signals','Fracture Zone','Overload','Dead Space','Collapse','Event Horizon','The Last Divide','Containment'] as const;
export const getWorld = (level: number): number => Math.ceil(level / 25);
export const getWorldName = (level: number): string => WORLD_NAMES[getWorld(level) - 1];
