# Spirit Isles 协作规则

## 输出语言
- 默认使用中文进行沟通、总结和交付说明。
- 提交的 commit message 使用中文；目录名、组件名、API 名等无法自然翻译的内容可以保留英文。
- 提交前先检查项目内是否存在 `/workflows/git-commit.md`；如果存在，必须按照该文件规则提交。

## 项目定位
- 项目名：Spirit Isles。
- 类型：竖屏微信小游戏原型。
- 玩法基底：Q 版修仙主题的相邻交换消除合成与救援玩法。
- 目标平台：微信小游戏。

## 技术栈限制
- 使用 Cocos Creator 3.8.x 和 TypeScript。
- 不使用 Vite、PixiJS、DOM、HTML UI。
- 渲染优先使用 Cocos Node、Sprite、Graphics、UITransform、Tween。
- UI 和交互必须运行在 Cocos 场景体系内。

## 素材规则
- 当前没有外部游戏素材。
- 不要一次性生成全部素材。
- 优先使用 Cocos Graphics 程序化绘制。
- 确实需要图片时即时生成 PNG，并放入 `assets/textures/generated/`。
- 不依赖外部图片素材完成 MVP。

## Cocos 编辑器与代码分工
- 代码负责：棋盘数据、交换/合成/下落/生成/救援规则、关卡状态、调试输出、基础程序化渲染。
- 编辑器负责：场景搭建、Canvas / Camera、UI 节点位置、组件属性绑定、Prefab 制作、SpriteFrame 绑定、AnimationClip、ParticleSystem2D、图层和节点层级、微信小游戏构建配置。
- 如果某项更适合在 Cocos 编辑器中完成，直接说明“建议在编辑器中完成”，并给出明确步骤。

## 当前 MVP 决策
- 玩家操作为相邻交换，不是整盘滑动。
- 无匹配交换回弹。
- 只认横向或竖向连续 `3+` 同等级灵岛合成；L 型、T 型、2x2 只融合不升级。
- 合成后固定向下落格补位，从顶部补新。
- 4 连生成接引小屋。
- 5 连生成两个高一级产物。
- level 5 封顶，不再升级匹配。
- 使用固定随机种子，便于调试复现。

