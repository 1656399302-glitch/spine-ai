# 诊断与回归

## 先复现，再修改

保留基线。记录动作名、对象、骨骼或槽位、时间、观察框、应有状态和实测偏差。新建资产用已确认的构图与关键状态作基线。用同样的机位、背景、尺寸和时间复测。

根据目标选检查项。不把首尾相等、世界位置固定、接触不分离或所有内容都在画布内当成全局要求。

| 约束 | 如何取证 | 常见修正 |
| --- | --- | --- |
| 世界位置、组内关系或沿轴运动 | 对照目标空间内的点、方向及相对距离。组整体可动时，将点变回组局部空间比较 | 分离定位骨与动作骨，检查坐标方向、继承、父级缩放和重复位移 |
| 刚性连接或传动 | 比较转轴两侧对应点、杆件长度、传动比与行程端点。刻意留缝的部件按设计间隙判断 | 修正枢轴、父子关系或相位，避免让实心零件随意拉伸 |
| 连续表面或局部接缝 | 检查弯曲内外侧、极值及经过中性位时的轮廓与纹样。看开口、重影、网格折叠及饰边标记偏差 | 依次排查缺图、绘制层级、支点、权重和网格密度。局部释放权重，不整体挪动主体 |
| 临时接触、支撑或交接 | 只在约定时间窗测量接触点距离与滑移。另看接触前后及交接瞬间 | 调整目标、约束混合、父空间换算、层级和释放时间。不能强制全程相贴 |
| 显隐与信息可读性 | 在目标尺寸和亮暗背景上检查文字、轮廓、对比度、遮挡、附件和透明度 | 排除错误的 Alpha 模式、贴图缩放和串色，再调整变形区域、层级或曲线 |
| 单次与状态切换 | 触发前、变化峰值、停止后及下一动作起点分别取样。检查连续触发、中断和上一动作的残留 | 区分末姿保持、主动返回和宿主混合，补齐必要的初始键和复位键 |
| 周期运动 | 在关闭回绕时比较 0 与 D，再看 D 前与 0 后相邻时刻的速度、方向、亮度和可见附件 | 校正周期、相位、曲线切线和不可见复位点。一次性动作不要被强制闭环 |

至少复查初始图、运动关键时刻和最可能失败的过渡。均匀分解图只能用于初筛。对极短闪动、快速换层或接触冲击，在事件前后额外采样。每轮修复后检查原问题、非目标区域及其他复用该骨架的动作。报告修复依据和无法量化的部分。

## 使用 core 检测

在 [core 工具环境](core.md) 设定 `FILE` 为同批次 atlas 与 PNG 旁的 4.0 JSON。`TIMES` 为逗号分隔的秒数。按需执行。

```sh
npm run spine40 -- check "$FILE" --bounds
npm run spine40 -- review "$FILE" --out "$WORK/overview"
npm run spine40 -- review "$FILE" --times "$TIMES" --box "$VIEW_RECT" --scale 2 --out "$WORK/detail"
npm run spine40 -- seams "$FILE" --anim "$CLIP" --pairs "$SLOT_A:$SLOT_B" --times "$TIMES" --out "$WORK/contact"
npm run spine40 -- diff "$BEFORE" "$AFTER" --out "$WORK/diff"
```

- `review` 输出 `setup.png`、`rig.png`、`sheet-*.png`、`review.json` 和 `analysis-*.txt`。观察框为回读画布的 `x,y,w,h`，还可加 `--point x,y@bone`。多动作共用时间列表，时长不同优先用默认分解图。Rev2D 有近似处理，疑点应在目标运行时复核。
- `--bounds` 需要声明画布。区分 `geometryFrames` 与 `visibleFrames`。仅透明网格角越界时不移动主体。core 构建的 JSON 头部通常记录初始姿势包围盒，可能小于 rig 中的设计画布。可见像素超出该框时，先根据分解图和分析范围用 `review --box` 扩大观察区域，核对目标镜头或 UI 裁切范围。扩大预览只改变观察条件。确认目标画面确实意外裁切后再修正。
- `seams` 传槽位名。读 `seams.json` 的 `status`、`drawn`、`banded`、`gapOpen.worst` 和 `ghost.worst`。无可测接触带时换配对、点测或局部审图。命令成功和面积有重叠都无法证明整条接缝完好。
- 通用构建可传 `--checks checks.json`。`anchors` 为必须保持世界变换的骨名数组。`pairs` 每组的首槽位应与其余槽位并集持续重叠。`markers` 每项是两个网格点及允许距离，每个点由槽位名和原部件局部像素 x、y 构成。后两项启用 C# 检测，跨所有动作生效。仅写项目真正需要且全程成立的条件，容差根据显示尺寸和设计确定。

## 成品审计

[审计脚本](../scripts/audit-delivery.mjs) 支持两个入口。单套传入骨骼 JSON，可独立检查已有资产。完整构建传含两版目录、ZIP 和 `verification.json` 的根目录，还会核对归档字节、PMA 与 Straight 像素对应关系、图集位置及报告。

```sh
BUN=tools/spine40/node_modules/.bin/bun
AUDIT=.agents/skills/spine40-animation/scripts/audit-delivery.mjs
"$BUN" "$AUDIT" "$FILE"
"$BUN" "$AUDIT" "$OUTPUT_DIR" --loop "$LOOP_CLIP" --expect "$CLIP=$SECONDS_EXPECTED"
```

按约定选择参数。`--loop 动作名` 与 `--expect 动作名=秒数` 都可重复，只在明确要求时传入。构建和独立 `check` 的 `--loop` 则是全包开关。非零退出时定位原因，逐项处理或解释 warnings。`recordedCsharp` 只表示构建报告中存在 C# 记录。该脚本不重新执行 C# 或 Unity，也不能判断美术表现。
