export type Position = {
  x: number;
  y: number;
};

export type Direction = 'up' | 'down' | 'left' | 'right';

export type Disciple = {
  id: string;
  type: 'normal' | 'rare' | 'countdown';
  countdown?: number;
};

export type TileKind = 'empty' | 'island' | 'obstacle';

export type ObstacleType = 'rock' | 'whirlpool' | 'chest' | 'ice';

export type Tile = {
  id: string;
  x: number;
  y: number;
  kind: TileKind;
  level: number;
  obstacleType?: ObstacleType;
  disciples: Disciple[];
  hasShelter: boolean;
  special?: 'shelter-source' | 'bonus';
};

export type FusionConnection = {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
};

export type FusionGroup = {
  id: string;
  level: number;
  cells: Position[];
  disciples: Disciple[];
  hasShelter: boolean;
};

export type MatchGroup = {
  id: string;
  level: number;
  cells: Position[];
  direction: 'horizontal' | 'vertical';
  outputCell: Position;
  outputCells: Position[];
  primaryOutputCell: Position;
  length: number;
  createsShelter: boolean;
};

export type SwapContext = {
  from: Position;
  to: Position;
  direction: Direction;
};

export type BoardState = {
  width: number;
  height: number;
  tiles: Tile[][];
  fusionGroups: FusionGroup[];
  fusionConnections: Record<string, FusionConnection>;
  rescuedCount: number;
  targetRescueCount: number;
  moves: number;
  levelId: number;
  isWin: boolean;
  seed: number;
  lastSwap?: SwapContext;
};

export type LevelConfig = {
  levelId: number;
  width: number;
  height: number;
  targetRescueCount: number;
  seed: number;
  layout: Array<Array<number | 'R'>>;
  disciples: Array<{
    x: number;
    y: number;
    count: number;
  }>;
  shelters: Position[];
};

export type ResolveResult = {
  board: BoardState;
  accepted: boolean;
  matches: MatchGroup[];
  chainCount: number;
  rescuedThisTurn: number;
};

export type TileMotion = {
  tileId: string;
  from: Position;
  to: Position;
  kind: 'fall' | 'spawn' | 'merge-output';
};

export type ResolveStepAnimation = {
  consumedCells: Position[];
  outputCells: Position[];
  motions: TileMotion[];
};
