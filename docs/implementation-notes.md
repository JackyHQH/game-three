# Spirit Isles 实现备忘

## 1. 当前工程事实
- 当前 Cocos Creator 版本：3.8.8。
- 当前 `assets/` 为空。
- 当前项目内未发现 `/workflows/git-commit.md`。
- 当前 git 仓库还没有初始提交。

## 2. 坐标与渲染转换
- 逻辑坐标使用左上角 `(0,0)`。
- Cocos 节点坐标按 BoardRoot 中心进行换算。
- 渲染时 `x` 对应列，`y` 对应行。
- 屏幕基准为 `750 x 1334`，棋盘应在竖屏中居中。

## 3. 数据结构扩展约定
- 允许在原始类型上做少量扩展。
- 推荐扩展：
  - `BoardState.seed`：固定随机种子。
  - `BoardState.lastSwap`：最近一次交换上下文。
  - `Tile.special`：预留特殊奖励标记。
  - `MatchGroup.length`：匹配长度。
  - `MatchGroup.outputCells`：支持 5 连双产物。
  - `MatchGroup.primaryOutputCell`：主产物位置。
- 不做大规模重构，保持核心数据可读、可测试。

## 4. 交换与回弹
- 玩家只能交换相邻两格。
- `island` 和 `rock` 都可交换。
- 如果交换后没有有效匹配，必须回弹。
- 纯粹让弟子和小屋连通但没有匹配，不算有效交换。

## 5. 匹配检测
- 只检测横向和竖向直线。
- 匹配长度为 `3+`。
- `rock`、空格、level 5 不参与匹配。
- L 型、T 型、2x2 不触发 MatchGroup。
- 同一轮多个非冲突 MatchGroup 可以一起处理。

## 6. 冲突优先级
- 如果 MatchGroup 共享格子，按以下顺序保留：
  1. 包含交换落点。
  2. 长度更长。
  3. 横向优先。
  4. 坐标更靠上、再更靠左。
- 被舍弃的冲突匹配可在下落补位后的下一轮重新检测。

## 7. 合成输出
- 3 连：一个 `level + 1`。
- 4 连：一个 `level + 1`，并生成接引小屋。
- 5 连及以上：两个 `level + 1`。
- 主产物优先放在交换落点。
- 5 连第二产物沿匹配线放在主产物旁边。
- 所有弟子和小屋都迁移到主产物。
- 如果主产物已经有小屋，4 连生成小屋只保持 `hasShelter = true`，不叠加多个小屋。

## 8. 下落与生成
- 所有空位固定向下补位。
- 顶部补入新棋子。
- `rock` 可下落，和普通棋子一起参与重力。
- SpawnResolver 不随机生成接引小屋。
- SpawnResolver 不直接在有小屋的格子生成弟子。
- 使用固定 seed 保证调试复现。

## 9. Fusion 与救援
- FusionResolver 每次合成后运行。
- RescueResolver 每次合成后运行。
- 新生成的小屋可在同一轮立刻救援。
- 救援后清空 FusionGroup 中所有弟子，并更新棋盘对应格子的 `disciples`。

## 10. 视图实现
- MVP 先不做 prefab。
- `GameRoot` 挂在编辑器创建的节点上。
- Board、Tile、Disciple、Shelter 运行时代码创建。
- `IslandBlobView` 使用 Graphics 绘制圆润融合块。
- 同等级连接方向不画水缝。
- 不同等级之间保留水缝。
- 小屋大小控制在单格宽度 50% 左右，最大不超过 55%。

## 11. 建议在编辑器中完成
【编辑器操作】
1. 创建 `assets/scenes/Game.scene`。
2. 创建 Canvas，并设置设计分辨率为 `750 x 1334`。
3. 在 Canvas 下创建 `SafeArea`。
4. 在 `SafeArea` 下创建 `GameRoot`。
5. 给 `GameRoot` 添加 `GameRoot.ts`。
6. 在 `GameRoot` 下创建 `BoardRoot`、`TopBar`、`BottomBar`、`ResultDialog`。
7. 将必要节点拖到 `GameRoot.ts` 暴露属性上。
8. 后续如需发布微信小游戏，在 Build 面板选择 `WeChat Game`，填写 appid 后构建，再用微信开发者工具打开构建目录。

## 12. 不建议代码化的内容
- Cocos Build 面板中的微信小游戏构建配置。
- Camera / Canvas 的基础场景绑定。
- 后续正式美术替换时的 SpriteFrame 绑定。
- AnimationClip 和 ParticleSystem2D 的精修表现。

