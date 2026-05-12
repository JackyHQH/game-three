import { cloneBoardState, getTile, isAdjacent, setTile } from '../core/BoardState';
import { BoardState, MatchGroup, Position, ResolveResult, ResolveStepAnimation, SwapContext, Tile } from '../core/Types';
import { FusionResolver } from './FusionResolver';
import { GravityResolver } from './GravityResolver';
import { Match3Resolver } from './Match3Resolver';
import { MoveResolver } from './MoveResolver';
import { RescueResolver } from './RescueResolver';

function directionFromSwap(from: Position, to: Position): SwapContext['direction'] {
  if (to.x > from.x) {
    return 'right';
  }
  if (to.x < from.x) {
    return 'left';
  }
  if (to.y > from.y) {
    return 'down';
  }
  return 'up';
}

function canSwap(tileA?: Tile, tileB?: Tile): boolean {
  if (!tileA || !tileB) {
    return false;
  }
  return tileA.kind !== 'empty' && tileB.kind !== 'empty';
}

export class LevelManager {
  static previewSwap(board: BoardState, from: Position, to: Position): BoardState | null {
    if (!isAdjacent(from, to)) {
      return null;
    }

    const nextBoard = cloneBoardState(board);
    const tileA = getTile(nextBoard, from);
    const tileB = getTile(nextBoard, to);
    if (!canSwap(tileA, tileB)) {
      return null;
    }

    setTile(nextBoard, to, tileA as Tile);
    setTile(nextBoard, from, tileB as Tile);
    return nextBoard;
  }

  static swapAndResolve(board: BoardState, from: Position, to: Position): ResolveResult {
    if (!isAdjacent(from, to)) {
      return { board, accepted: false, matches: [], chainCount: 0, rescuedThisTurn: 0 };
    }

    const nextBoard = cloneBoardState(board);
    const tileA = getTile(nextBoard, from);
    const tileB = getTile(nextBoard, to);
    if (!canSwap(tileA, tileB)) {
      return { board, accepted: false, matches: [], chainCount: 0, rescuedThisTurn: 0 };
    }

    const swap: SwapContext = { from: { ...from }, to: { ...to }, direction: directionFromSwap(from, to) };
    setTile(nextBoard, to, tileA as Tile);
    setTile(nextBoard, from, tileB as Tile);
    nextBoard.lastSwap = swap;

    const initialMatches = MoveResolver.matchesCreatedBySwap(board, from, to);
    if (initialMatches.length === 0) {
      FusionResolver.resolve(board);
      return { board, accepted: false, matches: [], chainCount: 0, rescuedThisTurn: 0 };
    }

    let chainCount = 0;
    let rescuedThisTurn = 0;
    const allMatches = [];
    let currentMatches = initialMatches;

    while (currentMatches.length > 0 && chainCount < 20) {
      chainCount += 1;
      allMatches.push(...currentMatches);
      Match3Resolver.apply(nextBoard, currentMatches);
      FusionResolver.resolve(nextBoard);
      rescuedThisTurn += RescueResolver.resolve(nextBoard);
      GravityResolver.collapseAndSpawn(nextBoard);
      FusionResolver.resolve(nextBoard);
      currentMatches = Match3Resolver.detect(nextBoard, swap);
    }

    nextBoard.moves += 1;
    FusionResolver.resolve(nextBoard);
    return {
      board: nextBoard,
      accepted: true,
      matches: allMatches,
      chainCount,
      rescuedThisTurn,
    };
  }

  static beginSwap(board: BoardState, from: Position, to: Position): { board: BoardState; accepted: boolean; matches: MatchGroup[]; swap?: SwapContext } {
    if (!isAdjacent(from, to)) {
      return { board, accepted: false, matches: [] };
    }

    const nextBoard = cloneBoardState(board);
    const tileA = getTile(nextBoard, from);
    const tileB = getTile(nextBoard, to);
    if (!canSwap(tileA, tileB)) {
      return { board, accepted: false, matches: [] };
    }

    const swap: SwapContext = { from: { ...from }, to: { ...to }, direction: directionFromSwap(from, to) };
    setTile(nextBoard, to, tileA as Tile);
    setTile(nextBoard, from, tileB as Tile);
    nextBoard.lastSwap = swap;

    const matches = MoveResolver.matchesCreatedBySwap(board, from, to);
    if (matches.length === 0) {
      FusionResolver.resolve(board);
      return { board, accepted: false, matches: [], swap };
    }

    return { board: nextBoard, accepted: true, matches, swap };
  }

  static resolveMatchStep(board: BoardState, matches: MatchGroup[], swap?: SwapContext): { board: BoardState; nextMatches: MatchGroup[]; rescued: number; animation: ResolveStepAnimation } {
    const nextBoard = cloneBoardState(board);
    const consumedCells = matches.reduce<Position[]>((cells, match) => {
      match.cells.forEach((cell) => cells.push({ ...cell }));
      return cells;
    }, []);
    const outputCells = matches.reduce<Position[]>((cells, match) => {
      match.outputCells.forEach((cell) => cells.push({ ...cell }));
      return cells;
    }, []);
    Match3Resolver.apply(nextBoard, matches);
    FusionResolver.resolve(nextBoard);
    const rescued = RescueResolver.resolve(nextBoard);
    const motions = GravityResolver.collapseAndSpawn(nextBoard);
    FusionResolver.resolve(nextBoard);
    const nextMatches = Match3Resolver.detect(nextBoard, swap);
    return { board: nextBoard, nextMatches, rescued, animation: { consumedCells, outputCells, motions } };
  }
}
