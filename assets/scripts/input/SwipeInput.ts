import { _decorator, Component } from 'cc';

const { ccclass } = _decorator;

@ccclass('SwipeInput')
export class SwipeInput extends Component {
  // MVP 中触摸交换由 BoardView 直接处理；保留此组件作为后续输入层扩展点。
}

