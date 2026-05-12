import { BoardState } from '../core/Types';

export class RescueResolver {
  static resolve(board: BoardState): number {
    let rescued = 0;

    board.fusionGroups.forEach((group) => {
      if (!group.hasShelter || group.disciples.length === 0) {
        return;
      }

      rescued += group.disciples.length;
      group.cells.forEach((cell) => {
        board.tiles[cell.y][cell.x].disciples = [];
      });
      group.disciples = [];
    });

    board.rescuedCount += rescued;
    board.isWin = board.rescuedCount >= board.targetRescueCount;
    return rescued;
  }
}
