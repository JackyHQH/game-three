import { BoardState, FusionConnection, FusionGroup, Position } from '../core/Types';
import { getTile, keyOf } from '../core/BoardState';

const NEIGHBORS: Array<{ dx: number; dy: number; key: keyof FusionConnection; opposite: keyof FusionConnection }> = [
  { dx: 0, dy: -1, key: 'top', opposite: 'bottom' },
  { dx: 1, dy: 0, key: 'right', opposite: 'left' },
  { dx: 0, dy: 1, key: 'bottom', opposite: 'top' },
  { dx: -1, dy: 0, key: 'left', opposite: 'right' },
];

function emptyConnection(): FusionConnection {
  return { top: false, right: false, bottom: false, left: false };
}

export class FusionResolver {
  static resolve(board: BoardState): FusionGroup[] {
    const visited = new Set<string>();
    const groups: FusionGroup[] = [];
    const connections: Record<string, FusionConnection> = {};

    for (let y = 0; y < board.height; y += 1) {
      for (let x = 0; x < board.width; x += 1) {
        const start = board.tiles[y][x];
        if (start.kind !== 'island' || visited.has(keyOf(start))) {
          continue;
        }

        const cells: Position[] = [];
        const stack: Position[] = [{ x, y }];
        visited.add(keyOf({ x, y }));

        while (stack.length > 0) {
          const current = stack.pop() as Position;
          const currentTile = getTile(board, current);
          if (!currentTile || currentTile.kind !== 'island') {
            continue;
          }

          cells.push({ x: current.x, y: current.y });
          const currentKey = keyOf(current);
          connections[currentKey] = connections[currentKey] || emptyConnection();

          NEIGHBORS.forEach((neighbor) => {
            const next = { x: current.x + neighbor.dx, y: current.y + neighbor.dy };
            const nextTile = getTile(board, next);
            if (!nextTile || nextTile.kind !== 'island' || nextTile.level !== currentTile.level) {
              return;
            }

            connections[currentKey][neighbor.key] = true;
            const nextKey = keyOf(next);
            connections[nextKey] = connections[nextKey] || emptyConnection();
            connections[nextKey][neighbor.opposite] = true;

            if (!visited.has(nextKey)) {
              visited.add(nextKey);
              stack.push(next);
            }
          });
        }

        const groupTiles = cells.map((cell) => board.tiles[cell.y][cell.x]);
        const disciples = groupTiles.reduce<FusionGroup['disciples']>((items, tile) => {
          tile.disciples.forEach((disciple) => items.push({ ...disciple }));
          return items;
        }, []);

        groups.push({
          id: `fusion-${groups.length + 1}`,
          level: start.level,
          cells,
          disciples,
          hasShelter: groupTiles.some((tile) => tile.hasShelter),
        });
      }
    }

    board.fusionGroups = groups;
    board.fusionConnections = connections;
    return groups;
  }
}
