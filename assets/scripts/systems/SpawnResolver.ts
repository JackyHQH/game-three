import { MAX_LEVEL, SPAWN_DISCIPLE_CHANCE, SPAWN_LEVEL2_CHANCE, SPAWN_ROCK_CHANCE } from '../core/Constants';
import { createDisciple, createIslandTile, createRockTile } from '../core/BoardState';
import { SeededRandom } from '../core/Random';
import { BoardState, Tile } from '../core/Types';

export class SpawnResolver {
  static createRandomTile(x: number, y: number, random: SeededRandom): Tile {
    if (random.chance(SPAWN_ROCK_CHANCE)) {
      return createRockTile(x, y);
    }

    const level = random.chance(SPAWN_LEVEL2_CHANCE) ? 2 : 1;
    const tile = createIslandTile(x, y, level);
    if (random.chance(SPAWN_DISCIPLE_CHANCE)) {
      tile.disciples.push(createDisciple());
    }
    return tile;
  }

  static createSafeRandomTile(board: BoardState, x: number, y: number, random: SeededRandom, allowRock = true): Tile {
    if (allowRock && random.chance(SPAWN_ROCK_CHANCE)) {
      return createRockTile(x, y);
    }

    const levels = this.shuffledLevels(random);
    for (let index = 0; index < levels.length; index += 1) {
      const level = levels[index];
      if (!this.wouldCreateLine(board, x, y, level)) {
        const tile = createIslandTile(x, y, level);
        if (random.chance(SPAWN_DISCIPLE_CHANCE)) {
          tile.disciples.push(createDisciple());
        }
        return tile;
      }
    }

    return createRockTile(x, y);
  }

  private static shuffledLevels(random: SeededRandom): number[] {
    const preferred = random.chance(SPAWN_LEVEL2_CHANCE) ? [2, 1, 3, 4, 5] : [1, 2, 3, 4, 5];
    for (let index = preferred.length - 1; index > 0; index -= 1) {
      const swapIndex = random.int(0, index);
      const current = preferred[index];
      preferred[index] = preferred[swapIndex];
      preferred[swapIndex] = current;
    }
    return preferred.filter((level) => level < MAX_LEVEL);
  }

  private static wouldCreateLine(board: BoardState, x: number, y: number, level: number): boolean {
    const horizontal = 1 + this.countLevel(board, x, y, -1, 0, level) + this.countLevel(board, x, y, 1, 0, level);
    const vertical = 1 + this.countLevel(board, x, y, 0, -1, level) + this.countLevel(board, x, y, 0, 1, level);
    return horizontal >= 3 || vertical >= 3;
  }

  private static countLevel(board: BoardState, x: number, y: number, dx: number, dy: number, level: number): number {
    let count = 0;
    let cursorX = x + dx;
    let cursorY = y + dy;
    while (cursorX >= 0 && cursorY >= 0 && cursorX < board.width && cursorY < board.height) {
      const tile = board.tiles[cursorY][cursorX];
      if (tile.kind !== 'island' || tile.level !== level) {
        break;
      }
      count += 1;
      cursorX += dx;
      cursorY += dy;
    }
    return count;
  }
}
