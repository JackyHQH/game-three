import { _decorator, Component, Label, Node } from 'cc';

const { ccclass, property } = _decorator;

@ccclass('ResultDialog')
export class ResultDialog extends Component {
  @property(Label)
  titleLabel: Label | null = null;

  showWin(): void {
    this.node.active = true;
    if (this.titleLabel) {
      this.titleLabel.string = '通关';
    }
  }

  hide(): void {
    this.node.active = false;
  }
}

