import { cloneBoardState, getTile, isAdjacent, keyOf, setTile } from '../core/BoardState';
import { BoardState, MatchGroup, Position, Tile } from '../core/Types';
import { Match3Resolver } from './Match3Resolver';

function canSwap(tileA?: Tile, tileB?: Tile): boolean {
  return Boolean(tileA && tileB && tileA.kind !== 'empty' && tileB.kind !== 'empty');
}

export class MoveResolver {
  static matchesCreatedBySwap(board: BoardState, from: Position, to: Position): MatchGroup[] {
    if (!isAdjacent(from, to)) {
      return [];
    }

    const tileA = getTile(board, from);
    const tileB = getTile(board, to);
    if (!canSwap(tileA, tileB)) {
      return [];
    }

    const clone = cloneBoardState(board);
    const cloneA = getTile(clone, from);
    const cloneB = getTile(clone, to);
    if (!cloneA || !cloneB) {
      return [];
    }

    setTile(clone, to, cloneA);
    setTile(clone, from, cloneB);

    const swapKeys = new Set([keyOf(from), keyOf(to)]);
    return Match3Resolver.detect(clone, {
      from,
      to,
      direction: to.x > from.x ? 'right' : to.x < from.x ? 'left' : to.y > from.y ? 'down' : 'up',
    }).filter((match) => match.cells.some((cell) => swapKeys.has(keyOf(cell))));
  }

  static hasLegalMove(board: BoardState): boolean {
    for (let y = 0; y < board.height; y += 1) {
      for (let x = 0; x < board.width; x += 1) {
        const right = { x: x + 1, y };
        const down = { x, y: y + 1 };
        if (right.x < board.width && this.matchesCreatedBySwap(board, { x, y }, right).length > 0) {
          return true;
        }
        if (down.y < board.height && this.matchesCreatedBySwap(board, { x, y }, down).length > 0) {
          return true;
        }
      }
    }
    return false;
  }

  static findLegalMove(board: BoardState): { from: Position; to: Position; matches: MatchGroup[] } | null {
    for (let y = 0; y < board.height; y += 1) {
      for (let x = 0; x < board.width; x += 1) {
        const candidates = [
          { x: x + 1, y },
          { x, y: y + 1 },
        ];
        for (let index = 0; index < candidates.length; index += 1) {
          const to = candidates[index];
          if (to.x >= board.width || to.y >= board.height) {
            continue;
          }
          const matches = this.matchesCreatedBySwap(board, { x, y }, to);
          if (matches.length > 0) {
            return { from: { x, y }, to, matches };
          }
        }
      }
    }
    return null;
  }
}

