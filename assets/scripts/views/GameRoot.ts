import { _decorator, AudioClip, AudioSource, Button, Color, Component, Graphics, Label, Node, UITransform, Vec3 } from 'cc';
import { BoardFactory } from '../core/BoardFactory';
import { boardToMatrix } from '../core/BoardState';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../core/Constants';
import { BoardState, MatchGroup, Position, SwapContext } from '../core/Types';
import { Level001 } from '../config/Level001';
import { FusionResolver } from '../systems/FusionResolver';
import { LevelManager } from '../systems/LevelManager';
import { MoveResolver } from '../systems/MoveResolver';
import { Match3Resolver } from '../systems/Match3Resolver';
import { RuleTests } from '../tests/RuleTests';
import { BoardView } from './BoardView';

const { ccclass, property } = _decorator;

function makeLabel(parent: Node, name: string, text: string, fontSize: number, position: Vec3): Label {
  const node = new Node(name);
  const label = node.addComponent(Label);
  label.string = text;
  label.fontSize = fontSize;
  label.lineHeight = fontSize + 4;
  label.color = new Color(54, 81, 89, 255);
  node.setPosition(position);
  parent.addChild(node);
  return label;
}

function makeButton(parent: Node, name: string, text: string, position: Vec3, onClick: () => void): Node {
  const node = new Node(name);
  const transform = node.addComponent(UITransform);
  transform.setContentSize(164, 52);
  const graphics = node.addComponent(Graphics);
  graphics.fillColor = new Color(255, 255, 255, 230);
  graphics.roundRect(-82, -26, 164, 52, 14);
  graphics.fill();
  graphics.strokeColor = new Color(112, 190, 204, 255);
  graphics.lineWidth = 3;
  graphics.roundRect(-82, -26, 164, 52, 14);
  graphics.stroke();
  node.addComponent(Button);
  makeLabel(node, `${name}Label`, text, 22, Vec3.ZERO);
  node.setPosition(position);
  node.on(Node.EventType.TOUCH_END, onClick);
  parent.addChild(node);
  return node;
}

@ccclass('GameRoot')
export class GameRoot extends Component {
  @property(Node)
  boardRoot: Node | null = null;

  @property(Label)
  levelLabel: Label | null = null;

  @property(Label)
  goalLabel: Label | null = null;

  @property(Node)
  resultDialog: Node | null = null;

  @property(AudioClip)
  bgmClip: AudioClip | null = null;

  @property
  bgmVolume = 0.45;

  private board: BoardState | null = null;
  private boardView: BoardView | null = null;
  private resolving = false;

  start(): void {
    this.ensureLayout();
    this.playBgm();
    this.resetBoard();
  }

  resetBoard(): void {
    this.board = BoardFactory.createFromLevel(Level001);
    FusionResolver.resolve(this.board);
    this.refresh();
    this.logDebug('重置棋盘');
  }

  spawnDiscipleForDebug(): void {
    if (!this.board) {
      return;
    }
    for (let y = 0; y < this.board.height; y += 1) {
      for (let x = 0; x < this.board.width; x += 1) {
        const tile = this.board.tiles[y][x];
        if (tile.kind === 'island' && !tile.hasShelter) {
          tile.disciples.push({ id: `debug-disciple-${Date.now()}`, type: 'normal' });
          FusionResolver.resolve(this.board);
          this.refresh();
          this.logDebug(`调试生成弟子 (${x},${y})`);
          return;
        }
      }
    }
  }

  runRuleTests(): void {
    const results = RuleTests.runAll();
    const passed = results.filter((result) => result.passed).length;
    console.log(`[Spirit Isles] 规则测试 ${passed}/${results.length}`);
    results.forEach((result) => {
      const prefix = result.passed ? 'PASS' : 'FAIL';
      console.log(`[${prefix}] ${result.name}${result.details ? `: ${result.details}` : ''}`);
    });
  }

  private handleSwap(from: Position, to: Position): void {
    if (!this.board) {
      return;
    }
    if (this.resolving) {
      return;
    }

    console.log(`[Spirit Isles] 尝试交换 (${from.x},${from.y}) -> (${to.x},${to.y})`);
    const result = LevelManager.beginSwap(this.board, from, to);

    if (!result.accepted) {
      console.log('[Spirit Isles] 无匹配，交换回弹');
      const preview = LevelManager.previewSwap(this.board, from, to);
      if (preview) {
        console.log('[Spirit Isles] 交换预览矩阵\n' + boardToMatrix(preview));
        console.log('[Spirit Isles] 交换预览全盘 MatchGroup', Match3Resolver.detect(preview));
      }
      this.boardView?.animateInvalidSwap(this.board, from, to);
      return;
    }

    this.resolving = true;
    console.log('[Spirit Isles] 有效交换，开始逐步结算');
    console.log('[Spirit Isles] MatchGroup', result.matches);
    this.boardView?.animateSwapPreview(this.board, from, to, () => {
      this.board = result.board;
      this.playResolveStep(result.matches, result.swap, 1, 0);
    });
  }

  private playResolveStep(matches: MatchGroup[], swap: SwapContext | undefined, chainIndex: number, rescuedTotal: number): void {
    if (!this.board || !this.boardView) {
      this.resolving = false;
      return;
    }
    if (matches.length === 0) {
      this.board.moves += 1;
      FusionResolver.resolve(this.board);
      this.refresh();
      console.log(`[Spirit Isles] 连锁结束，共 ${chainIndex - 1} 轮，救援 ${rescuedTotal} 人`);
      this.logDebug('交换结算完成');
      this.resolving = false;
      return;
    }

    console.log(`[Spirit Isles] 连锁第 ${chainIndex} 轮`, matches);
    const matchedCells = matches.reduce<Array<{ x: number; y: number }>>((cells, match) => {
      match.cells.forEach((cell) => cells.push(cell));
      return cells;
    }, []);
    this.boardView.animateMatchedCells(this.board, matchedCells, () => {
      const step = LevelManager.resolveMatchStep(this.board as BoardState, matches, swap);
      this.board = step.board;
      this.updateHud();
      this.boardView?.animateToBoard(this.board, step.animation, () => {
        this.scheduleOnce(() => {
          this.playResolveStep(step.nextMatches, swap, chainIndex + 1, rescuedTotal + step.rescued);
        }, 0.18);
      });
    });
  }

  private updateHud(): void {
    if (!this.board) {
      return;
    }
    if (this.levelLabel) {
      this.levelLabel.string = `Spirit Isles  第 ${this.board.levelId} 关`;
    }
    if (this.goalLabel) {
      this.goalLabel.string = `救援 ${this.board.rescuedCount}/${this.board.targetRescueCount}  步数 ${this.board.moves}`;
    }
    if (this.resultDialog) {
      this.resultDialog.active = this.board.isWin;
    }
  }

  private refresh(animated = false): void {
    if (!this.board || !this.boardView) {
      return;
    }
    if (animated) {
      this.boardView.animateToBoard(this.board);
    } else {
      this.boardView.render(this.board);
    }
    if (this.levelLabel) {
      this.levelLabel.string = `Spirit Isles  第 ${this.board.levelId} 关`;
    }
    if (this.goalLabel) {
      this.goalLabel.string = `救援 ${this.board.rescuedCount}/${this.board.targetRescueCount}  步数 ${this.board.moves}`;
    }
    if (this.resultDialog) {
      this.resultDialog.active = this.board.isWin;
    }
  }

  private logDebug(reason: string): void {
    if (!this.board) {
      return;
    }
    console.log(`[Spirit Isles] ${reason}`);
    console.log('[Spirit Isles] 棋盘矩阵\n' + boardToMatrix(this.board));
    console.log('[Spirit Isles] FusionGroup', this.board.fusionGroups);
    console.log(`[Spirit Isles] rescuedCount=${this.board.rescuedCount}`);
    const legalMove = MoveResolver.findLegalMove(this.board);
    if (legalMove) {
      console.log(
        `[Spirit Isles] 推荐可交换 (${legalMove.from.x},${legalMove.from.y}) -> (${legalMove.to.x},${legalMove.to.y})`,
        legalMove.matches,
      );
    } else {
      console.warn('[Spirit Isles] 当前棋盘没有合法交换');
    }
  }

  private ensureLayout(): void {
    const rootTransform = this.node.getComponent(UITransform) || this.node.addComponent(UITransform);
    rootTransform.setContentSize(DESIGN_WIDTH, DESIGN_HEIGHT);

    if (!this.levelLabel) {
      this.levelLabel = makeLabel(this.node, 'LevelLabel', 'Spirit Isles', 30, new Vec3(0, 594, 0));
    }
    if (!this.goalLabel) {
      this.goalLabel = makeLabel(this.node, 'GoalLabel', '救援 0/0', 24, new Vec3(0, 550, 0));
    }

    if (!this.boardRoot) {
      this.boardRoot = new Node('BoardRoot');
      this.boardRoot.setPosition(new Vec3(0, 40, 0));
      this.node.addChild(this.boardRoot);
    }
    this.boardView = this.boardRoot.getComponent(BoardView) || this.boardRoot.addComponent(BoardView);
    this.boardView.setSwapHandler((from, to) => this.handleSwap(from, to));

    let bottomBar = this.node.getChildByName('BottomBar');
    if (!bottomBar) {
      bottomBar = new Node('BottomBar');
      bottomBar.setPosition(new Vec3(0, -570, 0));
      this.node.addChild(bottomBar);
    }

    if (!bottomBar.getChildByName('ResetButton')) {
      makeButton(bottomBar, 'ResetButton', '重置', new Vec3(-190, 0, 0), () => this.resetBoard());
      makeButton(bottomBar, 'SpawnButton', '生成弟子', new Vec3(0, 0, 0), () => this.spawnDiscipleForDebug());
      makeButton(bottomBar, 'TestButton', '跑测试', new Vec3(190, 0, 0), () => this.runRuleTests());
    }

    if (!this.resultDialog) {
      this.resultDialog = new Node('ResultDialog');
      this.resultDialog.active = false;
      const graphics = this.resultDialog.addComponent(Graphics);
      graphics.fillColor = new Color(255, 255, 255, 245);
      graphics.roundRect(-180, -74, 360, 148, 24);
      graphics.fill();
      makeLabel(this.resultDialog, 'ResultLabel', '通关', 42, Vec3.ZERO);
      this.resultDialog.setPosition(new Vec3(0, 0, 0));
      this.node.addChild(this.resultDialog);
    }
  }

  private playBgm(): void {
    if (!this.bgmClip) {
      console.warn('[Spirit Isles] 未绑定 BGM AudioClip，请将 assets/audio/bgm_spirit_isles_loop.mp3 拖到 GameRoot.bgmClip。');
      return;
    }

    const audioSource = this.node.getComponent(AudioSource) || this.node.addComponent(AudioSource);
    audioSource.clip = this.bgmClip;
    audioSource.loop = true;
    audioSource.volume = this.bgmVolume;
    audioSource.play();
  }
}
