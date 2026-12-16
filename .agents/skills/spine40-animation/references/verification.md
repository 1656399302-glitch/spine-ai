# 诊断与回归

## 先复现，再修改

记录旧包版本、动作名、角色、左右侧约定、具体槽位、首个问题时刻、最大摆幅时刻和相邻帧。对提示“肩膀穿帮”“大腿根断开”的反馈，先分辨画稿缺口、骨骼枢轴错误、权重过硬、层级交错或纹理串色。

在仓库根目录运行。以下是独立可运行的示例，使用新的临时目录，不覆盖前次结果。实际项目替换输入和取样参数。

```sh
WORK=$(mktemp -d)
npm run spine40 -- build --rig gallery/walk/rig.json --motion gallery/walk/motion.json \
  --name Walker --loop --review --out "$WORK/v01"
FILE="$WORK/v01/UnityLinear/Walker.json"
npm run spine40 -- check "$FILE" --loop --bounds
npm run spine40 -- seams "$FILE" --anim walk --pairs torso:arm_f \
  --times 0,.225,.45,.675 --out "$WORK/contact"
npm run spine40 -- review "$FILE" --times 0,.225,.45,.675 \
  --point 120,80@hip --out "$WORK/poses"
```

已有 4.0 三件套可从 `check` 开始。确保 atlas 与同批次的 JSON 和 PNG 在同目录。`review` 上的点和 `--box x,y,w,h --scale 2` 用回读模型的画布坐标。时间单位为秒。四个等分点只供初筛，峰值、触地、换层、眨眼、粒子复位还需单独取样。多动作的 `review` 会对所有动作应用同一组时间，超出短动作时改用默认分解图或分开审查。

## 看图与测量

1. 打开 `Review/setup.png` 对照构图，打开 `rig.png` 看骨架和三角网格，逐段查看 `sheet-*.png` 和可用的播放预览。必要时在亮暗两种背景上看描边。用同角度、同画布、同时间重渲后，运行 `npm run spine40 -- diff before.png after.png --out "$WORK/diff"` 观察非目标区域。重排后的图集坐标已变，直接比较整张图集会误报。
2. 看 `Review/review.json` 的导入提示和 `analysis-*.txt` 的接点、越界等。Rev2D 可能近似可变 IK 柔度，疑点用目标运行时复核。查 `check --bounds` 的 `geometryFrames` 和 `visibleFrames`。仅透明网格角越界时，不挪动角色。可见越界时复核画布、镜头和用户是否要求出画。
3. `seams` 使用槽位名，输出 `seams.json`。检查 `status`、`drawn`、`banded`、`gapOpen.worst` 与 `ghost.worst`，在最差时刻局部放大。如果接触带不可测或目标槽位未绘制，换配对或使用标记点与画面确认。退出码为零只说明测量完成。
4. 对固定站位、关节和条纹连续性，在 `build` 中按需传 `--checks checks.json`。以下仅展示结构，实际骨名、槽位、网格点及容差必须取自本项目。只保留适用字段。

```json
{
  "anchors": ["RunnerAnchor"],
  "pairs": [["UpperArm", "Torso"], ["Thigh", "Hips", "Coat"]],
  "markers": [[["Thigh", 43, 3], ["Hips", 80, 364], 0.5]]
}
```

`anchors` 固定骨骼世界变换，不能填本应起伏的骨盆。要检查相对间距且整组需要移动时，用单独的相对位置测量，不能把随组移动的骨设为世界固定。`pairs` 的首槽位与其余槽位并集需在每个采样姿势保有重叠，只选始终应相接的部位。`markers` 是两个网格点及允许距离，点使用槽位名和原部件局部像素坐标。后两项自动调用 C#，要求相关动作全程有效。具体格式见 `tools/spine40/recipes/sprint-checks.json`。非零重叠无法证明整条边都没有裂缝。

## 逐类修复

| 现象 | 优先调整 | 回归检查 |
| --- | --- | --- |
| 抬手时肩头开口或袖口滑走 | 检查肩点、袖口与躯干遮挡顺序。贴躯干的一侧固定到胸骨，沿上臂逐渐增加摆臂权重。参考 `shoulder` 的过渡骨，内外侧分别调伸缩 | 最大前摆与后摆、超越躯干的中途、袖口内侧。看轮廓和接缝，确认手腕幅度未丢失 |
| 抬腿时裤腰露底或饰边断开 | 以髋点和膝方向建立局部坐标。腰线跟随骨盆，裤腿向膝逐步放开。参考 `hipField` 和 `cloth`，给裙装、短裤、前后腿分别定过渡 | 抬膝、蹬地、交叉换侧，查近远腿与衣摆。用两侧对应标记点验证条纹，不整体平移角色掩盖问题 |
| 手脚关节塌陷、翻折 | 查权重总和、骨链、枢轴、伸直极值和扭曲三角形。增加局部有效网格或中间骨。实际缺图时补足原始遮挡余量 | 回看全过程的内侧挤压和外侧拉长，复测相邻骨与其他动作 |
| 呼吸拖动整队、循环突然顿一下 | 把位移下移到角色子骨。检查周期重复次数、初末姿态、切线、附件和透明度，尤其是最后一个关键帧 | 以关闭时间回绕的方式对比 0 与 D，再观察 D 前后一帧的速度。端点重合仍可能有速度跳变 |
| 黑边、邻层色线、局部闪烁 | 先查 PNG、atlas、材质的 Alpha 模式，再查保护边、透明 RGB 补色、纹理缩放和 draw order | 同一动作对比 PMA、Straight 与实际材质。区分纹理问题与真正的几何开口 |

修复只改与证据相关的变量。重新执行原来的取样与最差帧检查，再全周期复测。记录“哪一处、哪个时间、修改前后读数、哪些效果保持不变”，无法测量时写明依据与限制。

## 双版本成品审计

使用本 Skill 的 [audit-delivery.mjs](../scripts/audit-delivery.mjs)，参数为包含两个 ZIP 和 `verification.json` 的本工具输出根目录。上面的示例可直接继续。

```sh
tools/spine40/node_modules/.bin/bun .agents/skills/spine40-animation/scripts/audit-delivery.mjs \
  "$WORK/v01" --loop walk --expect walk=0.9
```

脚本的 `--loop` 后面要跟动作名，可重复传入。构建命令的同名开关则对全包生效。一次性动作仅用 `--expect 名称=秒数` 检查时长。混合包在构建时省略全包循环开关，审计时指定循环动作。未指定的时长不强加约束。

脚本逐项核对 ZIP 与目录文件，检查版本、Alpha 模式、部件位置、动作、固定锚点、循环和画布，输出 JSON。非零退出时修正并重新导出。读取 warnings，逐项处理或解释。`recordedCsharp` 仅表示构建报告中有 C# 记录，脚本不重新运行 C# 或 Unity。已有第三方三件套不具备本工具报告时使用独立 `check`。
