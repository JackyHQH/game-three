import { _decorator, Component, Label } from 'cc';

const { ccclass, property } = _decorator;

@ccclass('TopBar')
export class TopBar extends Component {
  @property(Label)
  levelLabel: Label | null = null;

  @property(Label)
  goalLabel: Label | null = null;

  updateText(levelId: number, rescued: number, target: number, moves: number): void {
    if (this.levelLabel) {
      this.levelLabel.string = `Spirit Isles  ${levelId}`;
    }
    if (this.goalLabel) {
      this.goalLabel.string = `救援 ${rescued}/${target}  步数 ${moves}`;
    }
  }
}

