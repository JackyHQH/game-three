import { BoardState, MatchGroup, Tile } from '../core/Types';
import { BoardFactory } from '../core/BoardFactory';
import { createDisciple, createEmptyTile, createIslandTile, createRockTile } from '../core/BoardState';
import { Level001 } from '../config/Level001';
import { FusionResolver } from '../systems/FusionResolver';
import { GravityResolver } from '../systems/GravityResolver';
import { Match3Resolver } from '../systems/Match3Resolver';
import { MoveResolver } from '../systems/MoveResolver';
import { RescueResolver } from '../systems/RescueResolver';

type TestResult = {
  name: string;
  passed: boolean;
  details?: string;
};

function createBoard(rows: Array<Array<number | 'R' | 0>>): BoardState {
  const tiles: Tile[][] = rows.map((row, y) =>
    row.map((value, x) => {
      if (value === 'R') return createRockTile(x, y);
      if (value === 0) return createEmptyTile(x, y);
      return createIslandTile(x, y, value);
    }),
  );

  return {
    width: rows[0].length,
    height: rows.length,
    tiles,
    fusionGroups: [],
    fusionConnections: {},
    rescuedCount: 0,
    targetRescueCount: 5,
    moves: 0,
    levelId: 999,
    isWin: false,
    seed: 12345,
  };
}

function expect(name: string, condition: boolean, details?: string): TestResult {
  return { name, passed: condition, details };
}

function tileLevels(board: BoardState): string {
  return board.tiles
    .map((row) => row.map((tile) => (tile.kind === 'island' ? String(tile.level) : tile.kind === 'obstacle' ? 'R' : '0')).join(''))
    .join('|');
}

function applyFirstMatch(board: BoardState, matches: MatchGroup[]): void {
  Match3Resolver.apply(board, matches);
}

export class RuleTests {
  static runAll(): TestResult[] {
    const results: TestResult[] = [];

    {
      const board = createBoard([[1, 1]]);
      FusionResolver.resolve(board);
      const matches = Match3Resolver.detect(board);
      results.push(expect('两个相邻同级只 Fusion 不升级', board.fusionGroups.length === 1 && board.fusionGroups[0].cells.length === 2 && matches.length === 0));
    }

    {
      const board = createBoard([[1, 1, 1]]);
      const matches = Match3Resolver.detect(board, { from: { x: 1, y: 0 }, to: { x: 0, y: 0 }, direction: 'left' });
      applyFirstMatch(board, matches);
      results.push(expect('横向 3 连生成 1 个高一级产物', tileLevels(board) === '200', tileLevels(board)));
    }

    {
      const board = createBoard([[2], [2], [2]]);
      const matches = Match3Resolver.detect(board, { from: { x: 0, y: 1 }, to: { x: 0, y: 0 }, direction: 'up' });
      applyFirstMatch(board, matches);
      results.push(expect('竖向 3 连生成 1 个高一级产物', tileLevels(board) === '3|0|0', tileLevels(board)));
    }

    {
      const board = createBoard([
        [1, 1],
        [1, 1],
      ]);
      const matches = Match3Resolver.detect(board);
      FusionResolver.resolve(board);
      results.push(expect('2x2 不升级', matches.length === 0 && board.fusionGroups[0].cells.length === 4));
    }

    {
      const board = createBoard([
        [1, 0],
        [1, 1],
      ]);
      const matches = Match3Resolver.detect(board);
      FusionResolver.resolve(board);
      results.push(expect('L 型不升级', matches.length === 0 && board.fusionGroups[0].cells.length === 3));
    }

    {
      const board = createBoard([
        [0, 1, 0],
        [1, 1, 1],
      ]);
      const matches = Match3Resolver.detect(board);
      results.push(expect('T 型中存在直线三连时可合成', matches.length === 1 && matches[0].direction === 'horizontal'));
    }

    {
      const board = createBoard([[2, 2, 2, 2]]);
      const matches = Match3Resolver.detect(board, { from: { x: 2, y: 0 }, to: { x: 1, y: 0 }, direction: 'left' });
      applyFirstMatch(board, matches);
      const primary = board.tiles[0].find((tile) => tile.kind === 'island' && tile.level === 3);
      results.push(expect('4 连生成小屋', Boolean(primary?.hasShelter), tileLevels(board)));
    }

    {
      const board = createBoard([[2, 2, 2, 2, 2]]);
      const matches = Match3Resolver.detect(board, { from: { x: 3, y: 0 }, to: { x: 2, y: 0 }, direction: 'left' });
      applyFirstMatch(board, matches);
      const count = board.tiles[0].filter((tile) => tile.kind === 'island' && tile.level === 3).length;
      results.push(expect('5 连生成两个高一级产物', count === 2, tileLevels(board)));
    }

    {
      const board = createBoard([[2], [0], [1]]);
      GravityResolver.collapseAndSpawn(board);
      results.push(expect('固定向下补位会让已有棋子下落', board.tiles[2][0].level === 1 && board.tiles[1][0].level === 2, tileLevels(board)));
    }

    {
      const board = createBoard([
        [2, 0, 0],
        [2, 0, 0],
        [1, 1, 1],
        [0, 0, 0],
      ]);
      const first = Match3Resolver.detect(board, { from: { x: 1, y: 2 }, to: { x: 0, y: 2 }, direction: 'left' });
      Match3Resolver.apply(board, first);
      GravityResolver.collapseAndSpawn(board);
      const second = Match3Resolver.detect(board);
      results.push(expect('连锁合成', first.length === 1 && second.length >= 1, tileLevels(board)));
    }

    {
      const board = createBoard([[1, 1]]);
      board.tiles[0][0].disciples.push(createDisciple());
      board.tiles[0][1].disciples.push(createDisciple());
      FusionResolver.resolve(board);
      results.push(expect('弟子聚合', board.fusionGroups[0].disciples.length === 2));
    }

    {
      const board = createBoard([[1, 1]]);
      board.tiles[0][0].disciples.push(createDisciple());
      board.tiles[0][1].hasShelter = true;
      FusionResolver.resolve(board);
      const rescued = RescueResolver.resolve(board);
      results.push(expect('接引小屋即时救援', rescued === 1 && board.rescuedCount === 1 && board.tiles[0][0].disciples.length === 0));
    }

    {
      const board = createBoard([[1, 1, 1, 1]]);
      board.tiles[0][0].disciples.push(createDisciple());
      const matches = Match3Resolver.detect(board);
      Match3Resolver.apply(board, matches);
      FusionResolver.resolve(board);
      const rescued = RescueResolver.resolve(board);
      results.push(expect('四连新小屋会立刻救援参与合成的弟子', rescued === 1 && board.rescuedCount === 1));
    }

    {
      const board = createBoard([[5, 5, 5]]);
      const matches = Match3Resolver.detect(board);
      results.push(expect('level 5 封顶不合成', matches.length === 0));
    }

    {
      const board = BoardFactory.createFromLevel(Level001);
      const matches = Match3Resolver.detect(board);
      results.push(expect('Level001 初始化后没有现成三连', matches.length === 0, `${matches.length}`));
    }

    {
      const board = BoardFactory.createFromLevel(Level001);
      const legalMove = MoveResolver.findLegalMove(board);
      results.push(expect('Level001 初始化后至少有一个合法交换', Boolean(legalMove), legalMove ? `${legalMove.from.x},${legalMove.from.y}->${legalMove.to.x},${legalMove.to.y}` : 'none'));
    }

    {
      const board = createBoard([
        [1, 2, 4, 3, 4, 1, 1],
        [4, 4, 5, 3, 2, 1, 1],
        [4, 3, 1, 'R', 3, 3, 2],
        [1, 2, 3, 2, 4, 3, 1],
        [4, 2, 1, 2, 1, 1, 4],
        [4, 4, 3, 1, 1, 3, 1],
        [2, 1, 1, 4, 2, 3, 2],
        [1, 3, 1, 1, 4, 2, 1],
      ]);
      const matches = MoveResolver.matchesCreatedBySwap(board, { x: 2, y: 0 }, { x: 2, y: 1 });
      results.push(expect('用户反馈案例：4 与 5 交换后横向 444 可合成', matches.length === 1 && matches[0].level === 4, JSON.stringify(matches)));
    }

    return results;
  }
}
