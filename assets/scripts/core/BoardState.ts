import { BoardState, Disciple, FusionConnection, Position, Tile } from './Types';

let tileIdCounter = 1;
let discipleIdCounter = 1;

export function createTileId(): string {
  const id = `tile-${tileIdCounter}`;
  tileIdCounter += 1;
  return id;
}

export function createDisciple(type: Disciple['type'] = 'normal'): Disciple {
  const id = `disciple-${discipleIdCounter}`;
  discipleIdCounter += 1;
  return { id, type };
}

export function createEmptyTile(x: number, y: number): Tile {
  return {
    id: createTileId(),
    x,
    y,
    kind: 'empty',
    level: 0,
    disciples: [],
    hasShelter: false,
  };
}

export function createIslandTile(x: number, y: number, level: number): Tile {
  return {
    id: createTileId(),
    x,
    y,
    kind: 'island',
    level,
    disciples: [],
    hasShelter: false,
  };
}

export function createRockTile(x: number, y: number): Tile {
  return {
    id: createTileId(),
    x,
    y,
    kind: 'obstacle',
    level: 0,
    obstacleType: 'rock',
    disciples: [],
    hasShelter: false,
  };
}

export function clonePosition(position: Position): Position {
  return { x: position.x, y: position.y };
}

export function cloneTile(tile: Tile): Tile {
  return {
    ...tile,
    disciples: tile.disciples.map((disciple) => ({ ...disciple })),
  };
}

export function cloneBoardState(board: BoardState): BoardState {
  const connections: Record<string, FusionConnection> = {};
  Object.keys(board.fusionConnections).forEach((key) => {
    connections[key] = { ...board.fusionConnections[key] };
  });

  return {
    ...board,
    tiles: board.tiles.map((row) => row.map(cloneTile)),
    fusionGroups: board.fusionGroups.map((group) => ({
      ...group,
      cells: group.cells.map(clonePosition),
      disciples: group.disciples.map((disciple) => ({ ...disciple })),
    })),
    fusionConnections: connections,
    lastSwap: board.lastSwap
      ? {
          from: clonePosition(board.lastSwap.from),
          to: clonePosition(board.lastSwap.to),
          direction: board.lastSwap.direction,
        }
      : undefined,
  };
}

export function keyOf(position: Position): string {
  return `${position.x},${position.y}`;
}

export function isInside(board: BoardState, position: Position): boolean {
  return position.x >= 0 && position.y >= 0 && position.x < board.width && position.y < board.height;
}

export function getTile(board: BoardState, position: Position): Tile | undefined {
  if (!isInside(board, position)) {
    return undefined;
  }
  return board.tiles[position.y][position.x];
}

export function setTile(board: BoardState, position: Position, tile: Tile): void {
  tile.x = position.x;
  tile.y = position.y;
  board.tiles[position.y][position.x] = tile;
}

export function isAdjacent(a: Position, b: Position): boolean {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
}

export function updateTilePosition(tile: Tile, x: number, y: number): Tile {
  tile.x = x;
  tile.y = y;
  return tile;
}

export function boardToMatrix(board: BoardState): string {
  return board.tiles
    .map((row) =>
      row
        .map((tile) => {
          if (tile.kind === 'empty') {
            return '0';
          }
          if (tile.kind === 'obstacle') {
            return 'R';
          }
          const shelter = tile.hasShelter ? 'H' : '';
          const disciples = tile.disciples.length > 0 ? `D${tile.disciples.length}` : '';
          return `${tile.level}${shelter}${disciples}`;
        })
        .join('\t'),
    )
    .join('\n');
}

