import { createEmptyTile, setTile, updateTilePosition } from '../core/BoardState';
import { SeededRandom } from '../core/Random';
import { BoardState, Tile, TileMotion } from '../core/Types';
import { SpawnResolver } from './SpawnResolver';

export class GravityResolver {
  static collapseAndSpawn(board: BoardState): TileMotion[] {
    const random = new SeededRandom(board.seed);
    const motions: TileMotion[] = [];

    for (let x = 0; x < board.width; x += 1) {
      const falling: Tile[] = [];
      for (let y = board.height - 1; y >= 0; y -= 1) {
        const tile = board.tiles[y][x];
        if (tile.kind !== 'empty') {
          falling.push(tile);
        }
      }

      let targetY = board.height - 1;
      for (let y = 0; y < board.height; y += 1) {
        setTile(board, { x, y }, createEmptyTile(x, y));
      }

      falling.forEach((tile) => {
        if (tile.y !== targetY || tile.x !== x) {
          motions.push({
            tileId: tile.id,
            from: { x: tile.x, y: tile.y },
            to: { x, y: targetY },
            kind: 'fall',
          });
        }
        setTile(board, { x, y: targetY }, updateTilePosition(tile, x, targetY));
        targetY -= 1;
      });
    }

    for (let y = board.height - 1; y >= 0; y -= 1) {
      for (let x = 0; x < board.width; x += 1) {
        if (board.tiles[y][x].kind === 'empty') {
          const tile = SpawnResolver.createSafeRandomTile(board, x, y, random);
          motions.push({
            tileId: tile.id,
            from: { x, y: y - board.height },
            to: { x, y },
            kind: 'spawn',
          });
          setTile(board, { x, y }, tile);
        }
      }
    }

    board.seed = random.getSeed();
    return motions;
  }
}
