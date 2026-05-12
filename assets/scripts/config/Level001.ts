import { LevelConfig } from '../core/Types';

export const Level001: LevelConfig = {
  levelId: 1,
  width: 7,
  height: 8,
  targetRescueCount: 5,
  seed: 20260512,
  layout: [
    [1, 1, 0, 2, 0, 1, 1],
    [1, 0, 2, 2, 2, 0, 1],
    [0, 1, 1, 'R', 3, 3, 0],
    [1, 1, 0, 2, 0, 3, 1],
    [0, 2, 2, 2, 1, 1, 0],
    [4, 4, 0, 1, 1, 0, 1],
    [0, 1, 1, 0, 2, 2, 2],
    [1, 0, 1, 1, 0, 0, 1],
  ],
  disciples: [
    { x: 0, y: 0, count: 1 },
    { x: 1, y: 3, count: 1 },
    { x: 5, y: 2, count: 1 },
    { x: 6, y: 6, count: 2 },
  ],
  shelters: [{ x: 6, y: 0 }],
};

