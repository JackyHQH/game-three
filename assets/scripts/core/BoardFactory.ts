import { SeededRandom } from './Random';
import { BoardState, LevelConfig } from './Types';
import { SPAWN_LEVEL2_CHANCE } from './Constants';
import { createDisciple, createIslandTile, createRockTile } from './BoardState';
import { SpawnResolver } from '../systems/SpawnResolver';
import { Match3Resolver } from '../systems/Match3Resolver';
import { MoveResolver } from '../systems/MoveResolver';

export class BoardFactory {
  static createFromLevel(level: LevelConfig): BoardState {
    const random = new SeededRandom(level.seed);
    const tiles = level.layout.map((row, y) =>
      row.map((value, x) => {
        if (value === 'R') {
          return createRockTile(x, y);
        }

        const levelValue = typeof value === 'number' && value > 0 ? value : random.chance(SPAWN_LEVEL2_CHANCE) ? 2 : 1;
        return createIslandTile(x, y, levelValue);
      }),
    );

    const board: BoardState = {
      width: level.width,
      height: level.height,
      tiles,
      fusionGroups: [],
      fusionConnections: {},
      rescuedCount: 0,
      targetRescueCount: level.targetRescueCount,
      moves: 0,
      levelId: level.levelId,
      isWin: false,
      seed: random.getSeed(),
    };

    for (let y = 0; y < level.height; y += 1) {
      for (let x = 0; x < level.width; x += 1) {
        if (level.layout[y][x] === 0) {
          board.tiles[y][x] = SpawnResolver.createSafeRandomTile(board, x, y, random, false);
        }
      }
    }

    this.preparePlayableBoard(board, random);

    level.disciples.forEach((entry) => {
      const tile = board.tiles[entry.y][entry.x];
      if (tile.kind !== 'island') {
        return;
      }
      for (let index = 0; index < entry.count; index += 1) {
        tile.disciples.push(createDisciple());
      }
    });

    level.shelters.forEach((position) => {
      const tile = board.tiles[position.y][position.x];
      if (tile.kind === 'island') {
        tile.hasShelter = true;
      }
    });

    return board;
  }

  private static preparePlayableBoard(board: BoardState, random: SeededRandom): void {
    let guard = 0;
    this.breakStartingMatches(board, random);
    while (!MoveResolver.hasLegalMove(board) && guard < 80) {
      guard += 1;
      this.injectSimpleMove(board, random);
      this.breakStartingMatches(board, random);
    }
    board.seed = random.getSeed();
  }

  private static breakStartingMatches(board: BoardState, random: SeededRandom): void {
    let guard = 0;
    let matches = Match3Resolver.detect(board);
    while (matches.length > 0 && guard < 50) {
      guard += 1;
      matches.forEach((match) => {
        const cell = match.cells[Math.floor(match.cells.length / 2)];
        board.tiles[cell.y][cell.x] = SpawnResolver.createSafeRandomTile(board, cell.x, cell.y, random, false);
      });
      matches = Match3Resolver.detect(board);
    }
    board.seed = random.getSeed();
  }

  private static injectSimpleMove(board: BoardState, random: SeededRandom): void {
    const y = random.int(0, board.height - 1);
    const x = random.int(0, board.width - 3);
    const level = random.int(1, 3);
    board.tiles[y][x] = createIslandTile(x, y, level);
    board.tiles[y][x + 1] = createIslandTile(x + 1, y, level);
    board.tiles[y][x + 2] = createIslandTile(x + 2, y, random.int(1, 4));

    const swapY = y + 1 < board.height ? y + 1 : y - 1;
    if (swapY >= 0 && board.tiles[swapY][x + 2].kind !== 'obstacle') {
      board.tiles[swapY][x + 2] = createIslandTile(x + 2, swapY, level);
    }
  }
}
