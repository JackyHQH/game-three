import { MAX_LEVEL } from '../core/Constants';
import { clonePosition, getTile, keyOf, setTile, createEmptyTile, createIslandTile } from '../core/BoardState';
import { BoardState, MatchGroup, Position, SwapContext, Tile } from '../core/Types';

type RunCandidate = {
  level: number;
  cells: Position[];
  direction: 'horizontal' | 'vertical';
};

function containsCell(cells: Position[], position?: Position): boolean {
  if (!position) {
    return false;
  }
  return cells.some((cell) => cell.x === position.x && cell.y === position.y);
}

function distance(a: Position, b: Position): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function sortCellsForOutput(cells: Position[], target?: Position): Position[] {
  if (!target) {
    return [...cells];
  }
  return [...cells].sort((a, b) => distance(a, target) - distance(b, target) || a.y - b.y || a.x - b.x);
}

function choosePrimaryCell(cells: Position[], swap?: SwapContext): Position {
  if (swap && containsCell(cells, swap.to)) {
    return clonePosition(swap.to);
  }
  if (swap && containsCell(cells, swap.from)) {
    return clonePosition(swap.from);
  }
  return clonePosition(sortCellsForOutput(cells, swap?.to)[0]);
}

function chooseOutputCells(cells: Position[], primary: Position, length: number): Position[] {
  if (length < 5) {
    return [clonePosition(primary)];
  }

  const second = [...cells]
    .filter((cell) => cell.x !== primary.x || cell.y !== primary.y)
    .sort((a, b) => distance(a, primary) - distance(b, primary) || a.y - b.y || a.x - b.x)[0];

  return second ? [clonePosition(primary), clonePosition(second)] : [clonePosition(primary)];
}

function candidateToMatch(candidate: RunCandidate, index: number, swap?: SwapContext): MatchGroup {
  const primary = choosePrimaryCell(candidate.cells, swap);
  const outputs = chooseOutputCells(candidate.cells, primary, candidate.cells.length);
  return {
    id: `match-${index + 1}`,
    level: candidate.level,
    cells: candidate.cells.map(clonePosition),
    direction: candidate.direction,
    outputCell: clonePosition(primary),
    primaryOutputCell: clonePosition(primary),
    outputCells: outputs,
    length: candidate.cells.length,
    createsShelter: candidate.cells.length === 4,
  };
}

function matchScore(match: MatchGroup, swap?: SwapContext): number {
  const includesSwap = containsCell(match.cells, swap?.to) || containsCell(match.cells, swap?.from);
  const directionScore = match.direction === 'horizontal' ? 1 : 0;
  return (includesSwap ? 100000 : 0) + match.length * 100 + directionScore * 10 - match.primaryOutputCell.y - match.primaryOutputCell.x / 10;
}

export class Match3Resolver {
  static detect(board: BoardState, swap?: SwapContext): MatchGroup[] {
    const candidates: RunCandidate[] = [];

    for (let y = 0; y < board.height; y += 1) {
      let x = 0;
      while (x < board.width) {
        const tile = board.tiles[y][x];
        if (tile.kind !== 'island' || tile.level >= MAX_LEVEL) {
          x += 1;
          continue;
        }

        const cells: Position[] = [{ x, y }];
        let nextX = x + 1;
        while (nextX < board.width) {
          const nextTile = board.tiles[y][nextX];
          if (nextTile.kind !== 'island' || nextTile.level !== tile.level || nextTile.level >= MAX_LEVEL) {
            break;
          }
          cells.push({ x: nextX, y });
          nextX += 1;
        }
        if (cells.length >= 3) {
          candidates.push({ level: tile.level, cells, direction: 'horizontal' });
        }
        x = nextX;
      }
    }

    for (let x = 0; x < board.width; x += 1) {
      let y = 0;
      while (y < board.height) {
        const tile = board.tiles[y][x];
        if (tile.kind !== 'island' || tile.level >= MAX_LEVEL) {
          y += 1;
          continue;
        }

        const cells: Position[] = [{ x, y }];
        let nextY = y + 1;
        while (nextY < board.height) {
          const nextTile = board.tiles[nextY][x];
          if (nextTile.kind !== 'island' || nextTile.level !== tile.level || nextTile.level >= MAX_LEVEL) {
            break;
          }
          cells.push({ x, y: nextY });
          nextY += 1;
        }
        if (cells.length >= 3) {
          candidates.push({ level: tile.level, cells, direction: 'vertical' });
        }
        y = nextY;
      }
    }

    const matches = candidates.map((candidate, index) => candidateToMatch(candidate, index, swap));
    const selected: MatchGroup[] = [];
    const consumed = new Set<string>();

    [...matches]
      .sort((a, b) => matchScore(b, swap) - matchScore(a, swap))
      .forEach((match) => {
        const overlaps = match.cells.some((cell) => consumed.has(keyOf(cell)));
        if (overlaps) {
          return;
        }
        selected.push(match);
        match.cells.forEach((cell) => consumed.add(keyOf(cell)));
      });

    return selected;
  }

  static apply(board: BoardState, matches: MatchGroup[]): void {
    matches.forEach((match) => {
      const sourceTiles = match.cells.map((cell) => getTile(board, cell)).filter((tile): tile is Tile => Boolean(tile));
      const disciples = sourceTiles.reduce<Tile['disciples']>((items, tile) => {
        tile.disciples.forEach((disciple) => items.push({ ...disciple }));
        return items;
      }, []);
      const hasShelter = sourceTiles.some((tile) => tile.hasShelter) || match.createsShelter;
      const outputKeys = new Set(match.outputCells.map(keyOf));

      match.cells.forEach((cell) => {
        if (!outputKeys.has(keyOf(cell))) {
          setTile(board, cell, createEmptyTile(cell.x, cell.y));
        }
      });

      match.outputCells.forEach((cell, index) => {
        const tile = createIslandTile(cell.x, cell.y, Math.min(match.level + 1, MAX_LEVEL));
        if (index === 0) {
          tile.disciples = disciples;
          tile.hasShelter = hasShelter;
          if (match.createsShelter) {
            tile.special = 'shelter-source';
          }
        }
        setTile(board, cell, tile);
      });
    });
  }
}
