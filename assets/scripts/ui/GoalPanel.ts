import { _decorator, Component, Label } from 'cc';

const { ccclass, property } = _decorator;

@ccclass('GoalPanel')
export class GoalPanel extends Component {
  @property(Label)
  label: Label | null = null;

  setGoal(rescued: number, target: number): void {
    if (this.label) {
      this.label.string = `救援目标 ${rescued}/${target}`;
    }
  }
}

