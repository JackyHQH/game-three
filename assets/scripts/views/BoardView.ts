import { _decorator, Color, Component, EventTouch, Graphics, Node, tween, Tween, UITransform, Vec2, Vec3 } from 'cc';
import { TILE_SIZE, WATER_COLOR, WATER_GAP } from '../core/Constants';
import { keyOf } from '../core/BoardState';
import { BoardState, Position, ResolveStepAnimation } from '../core/Types';
import { TileView } from './TileView';

const { ccclass } = _decorator;

type SwapHandler = (from: Position, to: Position) => void;

function colorFromHex(hex: string): Color {
  const normalized = hex.replace('#', '');
  const value = parseInt(normalized, 16);
  return new Color((value >> 16) & 255, (value >> 8) & 255, value & 255, 255);
}

@ccclass('BoardView')
export class BoardView extends Component {
  private tileNodes: Record<string, Node> = {};
  private swapHandler: SwapHandler | null = null;
  private board: BoardState | null = null;
  private nodeByTileId: Record<string, Node> = {};
  private touchStartCell: Position | null = null;
  private touchStartLocation: Vec2 | null = null;

  onLoad(): void {
    this.node.on(Node.EventType.TOUCH_START, this.onBoardTouchStart, this);
    this.node.on(Node.EventType.TOUCH_END, this.onBoardTouchEnd, this);
    this.node.on(Node.EventType.TOUCH_CANCEL, this.onBoardTouchEnd, this);
  }

  onDestroy(): void {
    this.node.off(Node.EventType.TOUCH_START, this.onBoardTouchStart, this);
    this.node.off(Node.EventType.TOUCH_END, this.onBoardTouchEnd, this);
    this.node.off(Node.EventType.TOUCH_CANCEL, this.onBoardTouchEnd, this);
  }

  setSwapHandler(handler: SwapHandler): void {
    this.swapHandler = handler;
  }

  render(board: BoardState): void {
    this.board = board;
    const activeTileIds = new Set<string>();
    const width = board.width * TILE_SIZE + (board.width - 1) * WATER_GAP + 32;
    const height = board.height * TILE_SIZE + (board.height - 1) * WATER_GAP + 32;
    const transform = this.node.getComponent(UITransform) || this.node.addComponent(UITransform);
    transform.setContentSize(width, height);

    let background = this.node.getChildByName('BoardBackground');
    if (!background) {
      background = new Node('BoardBackground');
      this.node.addChild(background);
      background.setSiblingIndex(0);
    }
    const bgGraphics = background.getComponent(Graphics) || background.addComponent(Graphics);
    bgGraphics.clear();
    bgGraphics.fillColor = colorFromHex(WATER_COLOR);
    bgGraphics.roundRect(-width / 2, -height / 2, width, height, 28);
    bgGraphics.fill();

    for (let y = 0; y < board.height; y += 1) {
      for (let x = 0; x < board.width; x += 1) {
        const tile = board.tiles[y][x];
        const tileKey = tile.id;
        const cellKey = keyOf({ x, y });
        activeTileIds.add(tileKey);
        const node = this.getOrCreateTileNode(tileKey, { x, y });
        this.nodeByTileId[tile.id] = node;
        node.setPosition(this.positionFor(board, { x, y }));
        const tileView = node.getComponent(TileView) || node.addComponent(TileView);
        tileView.render(tile, TILE_SIZE, board.fusionConnections[cellKey]);
      }
    }

    Object.keys(this.tileNodes).forEach((tileId) => {
      if (activeTileIds.has(tileId)) {
        return;
      }
      const node = this.tileNodes[tileId];
      node.removeFromParent();
      node.destroy();
      delete this.tileNodes[tileId];
    });

    this.nodeByTileId = {};
    Object.keys(this.tileNodes).forEach((tileId) => {
      this.nodeByTileId[tileId] = this.tileNodes[tileId];
    });
  }

  animateToBoard(board: BoardState, animation?: ResolveStepAnimation, done?: () => void): void {
    const oldNodes = { ...this.nodeByTileId };
    this.render(board);
    const motionByTile = new Map<string, ResolveStepAnimation['motions'][number]>();
    animation?.motions.forEach((motion) => {
      motionByTile.set(motion.tileId, motion);
    });

    let activeAnimations = 0;
    const finishOne = (): void => {
      activeAnimations -= 1;
      if (activeAnimations <= 0 && done) {
        done();
      }
    };

    for (let y = 0; y < board.height; y += 1) {
      for (let x = 0; x < board.width; x += 1) {
        const tile = board.tiles[y][x];
        const node = this.nodeByTileId[tile.id];
        if (!node) {
          continue;
        }
        const target = this.positionFor(board, { x, y });
        const motion = motionByTile.get(tile.id);
        if (motion) {
          node.setPosition(this.positionFor(board, motion.from));
        } else if (oldNodes[tile.id]) {
          node.setPosition(oldNodes[tile.id].position.clone());
        } else {
          node.setPosition(this.positionFor(board, { x, y: y - board.height }));
          node.setScale(new Vec3(0.2, 0.2, 1));
        }
        Tween.stopAllByTarget(node);
        activeAnimations += 1;
        const duration = motion?.kind === 'spawn' ? 0.34 : motion?.kind === 'fall' ? 0.28 : 0.2;
        tween(node)
          .delay(motion?.kind === 'spawn' ? 0.08 : 0)
          .to(duration, { position: target, scale: new Vec3(1, 1, 1) }, { easing: 'quadOut' })
          .to(0.08, { scale: new Vec3(1.04, 1.04, 1) })
          .to(0.08, { scale: new Vec3(1, 1, 1) })
          .call(finishOne)
          .start();
      }
    }

    if (activeAnimations === 0 && done) {
      done();
    }
  }

  animateSwapPreview(board: BoardState, from: Position, to: Position, done: () => void): void {
    const fromTile = board.tiles[from.y][from.x];
    const toTile = board.tiles[to.y][to.x];
    const fromNode = this.nodeByTileId[fromTile.id];
    const toNode = this.nodeByTileId[toTile.id];
    if (!fromNode || !toNode) {
      done();
      return;
    }
    const fromPosition = this.positionFor(board, from);
    const toPosition = this.positionFor(board, to);
    let completed = 0;
    const onOneDone = (): void => {
      completed += 1;
      if (completed === 2) {
        done();
      }
    };
    Tween.stopAllByTarget(fromNode);
    Tween.stopAllByTarget(toNode);
    tween(fromNode).to(0.12, { position: toPosition }, { easing: 'quadOut' }).call(onOneDone).start();
    tween(toNode).to(0.12, { position: fromPosition }, { easing: 'quadOut' }).call(onOneDone).start();
  }

  animateInvalidSwap(board: BoardState, from: Position, to: Position): void {
    const fromTile = board.tiles[from.y][from.x];
    const toTile = board.tiles[to.y][to.x];
    const fromNode = this.nodeByTileId[fromTile.id];
    const toNode = this.nodeByTileId[toTile.id];
    if (!fromNode || !toNode) {
      return;
    }
    const fromPosition = this.positionFor(board, from);
    const toPosition = this.positionFor(board, to);
    Tween.stopAllByTarget(fromNode);
    Tween.stopAllByTarget(toNode);
    tween(fromNode).to(0.08, { position: toPosition }).to(0.1, { position: fromPosition }, { easing: 'backOut' }).start();
    tween(toNode).to(0.08, { position: fromPosition }).to(0.1, { position: toPosition }, { easing: 'backOut' }).start();
  }

  animateMatchedCells(board: BoardState, cells: Position[], done: () => void): void {
    if (cells.length === 0) {
      done();
      return;
    }

    let completed = 0;
    const finishOne = (): void => {
      completed += 1;
      if (completed >= cells.length) {
        done();
      }
    };

    cells.forEach((cell) => {
      const tile = board.tiles[cell.y][cell.x];
      const node = this.nodeByTileId[tile.id];
      if (!node) {
        finishOne();
        return;
      }
      Tween.stopAllByTarget(node);
      tween(node)
        .to(0.08, { scale: new Vec3(1.12, 1.12, 1) }, { easing: 'quadOut' })
        .to(0.08, { scale: new Vec3(0.72, 0.72, 1) }, { easing: 'quadIn' })
        .call(finishOne)
        .start();
    });
  }

  private getOrCreateTileNode(key: string, _position: Position): Node {
    let node = this.tileNodes[key];
    if (!node) {
      node = new Node(`Tile_${key}`);
      node.addComponent(UITransform);
      node.addComponent(TileView);
      this.node.addChild(node);
      this.tileNodes[key] = node;
    }
    node.name = `Tile_${key}`;
    return node;
  }

  private onBoardTouchStart(event: EventTouch): void {
    if (!this.board) {
      return;
    }
    this.touchStartLocation = event.getUILocation();
    this.touchStartCell = this.cellFromUILocation(this.touchStartLocation);
  }

  private onBoardTouchEnd(event: EventTouch): void {
    if (!this.touchStartCell || !this.touchStartLocation || !this.board || !this.swapHandler) {
      return;
    }
    const current = event.getUILocation();
    const delta = new Vec2(current.x - this.touchStartLocation.x, current.y - this.touchStartLocation.y);
    const absX = Math.abs(delta.x);
    const absY = Math.abs(delta.y);
    if (Math.max(absX, absY) < 16) {
      this.touchStartCell = null;
      this.touchStartLocation = null;
      return;
    }

    const target = { ...this.touchStartCell };
    if (absX > absY) {
      target.x += delta.x > 0 ? 1 : -1;
    } else {
      target.y += delta.y > 0 ? -1 : 1;
    }

    if (target.x >= 0 && target.y >= 0 && target.x < this.board.width && target.y < this.board.height) {
      this.swapHandler(this.touchStartCell, target);
    }
    this.touchStartCell = null;
    this.touchStartLocation = null;
  }

  private positionFor(board: BoardState, position: Position): Vec3 {
    const totalWidth = board.width * TILE_SIZE + (board.width - 1) * WATER_GAP;
    const totalHeight = board.height * TILE_SIZE + (board.height - 1) * WATER_GAP;
    const x = -totalWidth / 2 + TILE_SIZE / 2 + position.x * (TILE_SIZE + WATER_GAP);
    const y = totalHeight / 2 - TILE_SIZE / 2 - position.y * (TILE_SIZE + WATER_GAP);
    return new Vec3(x, y, 0);
  }

  private cellFromUILocation(location: Vec2): Position | null {
    if (!this.board) {
      return null;
    }
    const transform = this.node.getComponent(UITransform);
    if (!transform) {
      return null;
    }
    const local = transform.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0));
    const totalWidth = this.board.width * TILE_SIZE + (this.board.width - 1) * WATER_GAP;
    const totalHeight = this.board.height * TILE_SIZE + (this.board.height - 1) * WATER_GAP;
    const x = Math.floor((local.x + totalWidth / 2) / (TILE_SIZE + WATER_GAP));
    const y = Math.floor((totalHeight / 2 - local.y) / (TILE_SIZE + WATER_GAP));
    if (x < 0 || y < 0 || x >= this.board.width || y >= this.board.height) {
      return null;
    }
    return { x, y };
  }
}
