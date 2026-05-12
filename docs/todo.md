# Spirit Isles TODO

## Phase 0：文档与结构
- [x] 创建项目协作规则 `AGENTS.md`。
- [x] 创建需求规格 `docs/requirements.md`。
- [x] 创建实施 TODO `docs/todo.md`。
- [x] 创建实现备忘 `docs/implementation-notes.md`。
- [x] 创建推荐代码目录结构。
- [x] 将 `package.json` 项目名从 `sliding` 改为 `spirit-isles`。

## Phase 1：核心数据层
- [x] 创建 `assets/scripts/core/Types.ts`。
- [x] 创建 `assets/scripts/core/Constants.ts`。
- [x] 创建 `assets/scripts/core/BoardState.ts`。
- [x] 创建 `assets/scripts/core/BoardFactory.ts`。
- [x] 创建 `assets/scripts/config/Level001.ts`。
- [x] 实现固定 seed 随机工具。
- [x] 实现 Level001 初始化和空水域补满。
- [x] 实现棋盘克隆、读写、边界判断、矩阵打印工具。

## Phase 2：交换、下落、生成
- [x] 创建交换输入上下文类型。
- [x] 实现相邻交换规则。
- [x] 实现无匹配交换回弹判定。
- [x] 实现固定向下落格补位。
- [x] 实现顶部补新格。
- [x] 创建 `SpawnResolver.ts`。
- [x] 实现 level 1 为主、少量 level 2、小概率弟子、极低概率 rock 的生成池。

## Phase 3：Fusion 与 Match
- [x] 创建 `FusionResolver.ts`。
- [x] 计算同等级上下左右连通 FusionGroup。
- [x] 为渲染输出每格 top/right/bottom/left 连接信息。
- [x] 创建 `Match3Resolver.ts`。
- [x] 检测横向/竖向连续 `3+` 匹配。
- [x] 排除 L 型、2x2、rock、level 5；T 型只消耗其中的直线三连。
- [x] 实现多匹配冲突优先级。
- [x] 实现 3 连、4 连、5 连产物规则。
- [x] 实现合成后内容迁移。
- [x] 实现下落补位后的连锁检测。

## Phase 4：弟子、小屋与救援
- [x] 创建 `RescueResolver.ts`。
- [x] 实现 FusionGroup 中弟子聚合。
- [x] 实现小屋跟随交换、下落、合成迁移。
- [x] 实现 4 连生成接引小屋。
- [x] 实现每次合成后的即时救援。
- [x] 实现 `rescuedCount` 和 `isWin` 更新。

## Phase 5：Cocos 视图与 UI
- [x] 创建 `assets/scripts/views/GameRoot.ts`。
- [x] 创建 `assets/scripts/views/BoardView.ts`。
- [x] 创建 `assets/scripts/views/TileView.ts`。
- [x] 创建 `assets/scripts/views/IslandBlobView.ts`。
- [x] 创建 `assets/scripts/views/DiscipleView.ts`。
- [x] 创建 `assets/scripts/views/ShelterView.ts`。
- [x] 创建 `assets/scripts/input/SwipeInput.ts` 或拖拽交换输入组件。
- [x] 创建 `assets/scripts/ui/TopBar.ts`。
- [x] 创建 `assets/scripts/ui/GoalPanel.ts`。
- [x] 创建 `assets/scripts/ui/ResultDialog.ts`。
- [x] 使用 Graphics 绘制水面、圆润灵岛、rock、弟子、小屋。
- [x] 使用 Tween 实现交换、回弹、消除、下落、救援淡出。
- [x] 实现底部调试按钮。

## Phase 6：测试与验证
- [x] 创建内置规则测试入口。
- [x] 验证相邻同级只 Fusion 不升级。
- [x] 验证横向 3 连生成 1 个高一级产物。
- [x] 验证竖向 3 连生成 1 个高一级产物。
- [x] 验证 2x2 不升级。
- [x] 验证 L 型不升级。
- [x] 验证 T 型中存在直线三连时可合成。
- [x] 验证 4 连生成小屋。
- [x] 验证 5 连生成两个高一级产物。
- [x] 验证合成后固定向下补位。
- [x] 验证连锁合成。
- [x] 验证弟子聚合。
- [x] 验证接引小屋即时救援。
- [x] 验证 4 连新小屋会立刻救援参与合成的弟子。
- [ ] 验证接引小屋渲染只占一个格子中心，宽度不超过单格 55%。
- [ ] 在 Cocos 预览中验证竖屏布局和交互。
- [ ] 在微信小游戏构建流程中验证可构建。
