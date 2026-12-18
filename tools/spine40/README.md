# Spine 4.0 骨骼动画交付

在 core 仓库根目录运行 `npm run spine40 -- …`。这个入口使用独立的 Spine 4.0 运行时，输出供 spine-unity 4.0 加载的 JSON、图集和纹理。原有 `rigc build`、`ingest` 和 npm 发布包仍以 4.3 为目标。工具随仓库源码提供。

Codex 可使用 [`$spine40-animation`](../../.agents/skills/spine40-animation/SKILL.md) 按素材结构、运动约束和播放方式设计并制作骨骼动画。可对一套运行时文件或完整双版本输出运行[成品审计](../../.agents/skills/spine40-animation/references/verification.md#成品审计)。

## 首次安装和试跑

需要 Node 22+、npm 和 core 的依赖。下面使用工具安装的本地 Bun，已安装 core 依赖时可跳过第二行。

```sh
npm ci --prefix tools/spine40
tools/spine40/node_modules/.bin/bun install --frozen-lockfile
npm test --prefix tools/spine40
npm run spine40 -- build --rig gallery/walk/rig.json --motion gallery/walk/motion.json \
  --name Walker --loop --review --out tools/spine40/out/Demo
npm run spine40 -- check tools/spine40/out/Demo/Unity/Walker.json --loop --bounds
```

用自己的 rig、motion 和部件 PNG 替换样例即可。名字支持英文字母、数字、下划线和连字符。每次选一个新的输出目录。构建先写临时目录，全部检查通过后再改名，遇到已有目录会停止。

## 交付给 Unity

新建 UI 和视频配方时，给 `createRig` 显式传 `origin: 'center'` 并将返回的 `bounds` 展开到骨架头部。旧配方省略参数时仍使用底边中点。见[居中与回读](../../.agents/skills/spine40-animation/references/core.md#居中与回读)。

| 文件 | 用途 |
| --- | --- |
| `Unity/` 和 `*-Spine4.0-PMA.zip` | 预乘 Alpha，适用于配置为 PMA 的材质 |
| `UnityLinear/` 和 `*-Spine4.0-Straight.zip` | 直通 Alpha，Linear 项目建议优先验证这版，并开启材质的 Straight Alpha Texture |
| `verification.json` | 版本、骨骼数、动画、采样数、首尾差、源姿势差和可选检查结果 |
| `Review/` | 启用 `--review` 时输出 Rev2D 回读模型、静态图、骨架网格、动作分解图、数值报告 |
| `preview-0.mp4` 等 | 启用 `--video` 时按动画顺序生成的播放参考，独立于运行时包 |

项目使用 spine-unity 4.0。任选一个 ZIP 解压，将同名的 `.json`、`.atlas.txt` 和 `.png` 一起放入 Assets 下同一个目录。确认纹理导入和材质的 Alpha 设置匹配，避免重复预乘。选中导入生成的 SkeletonDataAsset，检查动作列表并播放。循环由 Unity 播放器设置，`--loop` 只检查每个动作末尾和开头是否接得上。交付类型为 Spine 4.0.64 运行时 JSON，不生成编辑器工程 `.spine` 或二进制 `.skel`。图集保存拆分部件，运动来自骨骼、权重、网格和关键帧。

## 图集交付规范

适用于 `npm run spine40` 的 `build`、`sprint` 和 `conch`。每次交付查看 `verification.json` 中的 `atlas`，并将 PNG 与同批次的 `.atlas.txt` 一起替换。旧图集坐标不能用于新纹理。

1. **保留部件原始像素和绑定。** 制作新切片时先消除无用的全透明外框，并同步更新原点、枢轴及网格映射。已经绑定的切片在打包阶段仅可移动。禁止为提高指标而缩小、拉伸、旋转、裁掉半透明边缘或改动动作。
2. **按需分配单页。** 最长边上限 2048，宽高向上对齐至 4 像素，允许非正方形和非二次幂。用 core 的 MaxRects 排版，按长边、面积、周长、宽和高分别排序，横纵两个方向逐档试排。选合规候选中总像素最少的一张，面积相同优先较短的最长边。单页容纳不下就报错。
3. **防串色。** 每个部件四边各外扩 2 像素并延拓自身边缘，两个矩形之间至少 4 像素。透明区只从本切片补 RGB。PMA 和 Straight 使用相同坐标。回读两套 PNG，矩形或保护区越界、重叠、透明度变化或可见颜色与目标 Alpha 规则不符均阻止交付。
4. **检查利用率。** `regionFill` 目标 ≥90%，低于 85% 写入 `warnings`，复核空白切片和极端长宽比。保留完整美术和安全边距优先，无法改善时记录原因。图集尺寸变化后将 UV 还原到源图集坐标再做跨版本姿势比较。
5. **Unity 导入。** 建议 Non Power of 2 设为 None，Max Size 不小于图集长边，Wrap Mode 选 Clamp，双线性过滤，关闭 Mip Maps。确认平台覆盖没有再缩放图片。该保护边针对无 mipmap 的采样，若使用缩小级别须另验边缘。

| 报告字段 | 计算方法 |
| --- | --- |
| `regionFill` | 各切片矩形面积之和 ÷ 整图面积，不计保护边 |
| `visibleFill` | 切片内部 Alpha 大于零的像素数 ÷ 整图面积，体现不规则形状留下的透明区 |
| `reservedFill` | 含保护边的矩形面积之和 ÷ 整图面积，反映排版空隙 |
| `rgbaBytes` | 宽 × 高 × 4，仅估算未压缩 RGBA32 基础层，不代表 ZIP 大小或设备实测显存 |

单独运行 `check` 也会输出尺寸和前两项利用率。外部文件未声明保护边宽度，因此该命令不推断 `reservedFill`。

## 验证范围

- `build` 先调用仓库原有的 `build --pack --page-edges free`，保留其验证。再映射 IK 顺序、继承模式及 deform 轨道，使用 core 的 4.3 运行时与独立的 4.0.31 运行时对齐时间，对比初始姿势及每段动画。采样频率约 120 Hz，含末端。检查骨骼世界变换和顶点（最大绝对差 0.1）、绘制顺序、附件、颜色（0.0001）与可见 UV（0.00001）。采样通过只覆盖所测姿势。
- 仅覆盖 core 输出的单页图集、单 default 皮肤、普通混合、区域与网格附件、骨骼变换、IK、槽位颜色及附件切换、绘制顺序与网格变形。多皮肤、多页、物理、路径、裁剪、序列帧等暂不支持。新工程应通过 rig 和 motion 构建。此入口不接受任意第三方 4.3 文件转换。
- 每个版本都会实际回读三件套，检查图集、权重和可见网格翻折，解压 ZIP 并逐字节比对。`--loop` 检查未取模的末端，几何容差 0.001。独立的 `check` 检查已有 4.0 包，没有 4.3 源姿势参与。
- `--csharp` 另用 Spine C# 4.0 读取 PMA 文件并采样。需要 .NET 8 SDK 和与项目对应的 Spine C# 4.0 源码。将环境变量 `Spine40Dir` 指向包含 SkeletonJson.cs 的源码树绝对路径，或将该树放在 `tools/spine40/.local/spine-csharp`。源码不随仓库分发。`--video` 会包含这项检查，并需要 PATH 中的 FFmpeg。实际 Unity 渲染和材质仍须在项目内确认。
- `--review` 使用 Rev2D 在直通 Alpha 版本上生成辅助视图。检查 `Review/review.json` 中的导入提示。例如变化的 IK 柔度会被近似为多个约束。交付判断使用对应版本的 Spine 运行时计算的姿势。

## 复用已有配方

```sh
npm run spine40 -- conch art/base.png art/parts.png --review --video --out tools/spine40/out/Reward
npm run spine40 -- extract art/group.psd --out tools/spine40/out/Layers
npm run spine40 -- sprint tools/spine40/out/Layers --review --video --out tools/spine40/out/Group
```

`conch` 使用两张尺寸依次为 1003×994、1003×509 的既有拆分图，含眼睛、挥动、海草、气泡和星光，动作 Idle 为 2 秒。`sprint` 也可直接传入原始 PSD，动作 Run 为 2.8 秒。两套配方直接生成 4.0 数据并自动检查循环。它们使用既定素材的切片坐标或图层编号，换画稿需在 [recipes](recipes) 内重新指定。原始美术、生成物和本机运行时源码都不进 Git。

`extract` 支持 RGB、每通道 8 位的 PSD v1，支持原始和 PackBits 压缩。输出 `layers.json` 与 `img/<图层序号>.png`，保留偏移、名称和可见性等信息。蒙版、剪贴和样式不会自动合成。奔跑配方另存背景 PNG，背景不进角色 ZIP。

新配方可以复用 [lib/rig.mjs](lib/rig.mjs) 的 `createRig`、`part`、`detail`、`squint`、`runner`、`arm` 和 `leg`。传入画布像素坐标，原点在左上，正角度顺时针。`shoulder` 和 `hipField` 让肢体根部跟随躯干，向外逐步过渡到摆动骨。每个角色的节奏、相位、幅度、面部控制和局部修形见 [recipes/sprint.mjs](recipes/sprint.mjs)。[lib/pack.mjs](lib/pack.mjs) 负责单页装箱及边缘延拓，[lib/deliver.mjs](lib/deliver.mjs) 负责验证和打包。

## 定位、接缝与回归检查

```sh
npm run spine40 -- fit art/base.png art/reference.png --box 670,348,192,634 \
  --seed 233,147,0.61,90 --out tools/spine40/out/Placement
npm run spine40 -- review tools/spine40/out/Demo/UnityLinear/Walker.json \
  --times 0,.225,.45,.675 --point 120,80@hip --out tools/spine40/out/Poses
npm run spine40 -- seams tools/spine40/out/Group/UnityLinear/SprintPack.json \
  --anim Run --pairs DashTorso:DashNearUpper,BeaconCoat:BeaconNearUpper \
  --times 0,.19,.24,.47 --out tools/spine40/out/Contacts
npm run spine40 -- diff before.png after.png --out tools/spine40/out/Changes
```

- `fit` 在源图框 x,y,w,h 内取样，围绕给定的参考图中心、缩放、顺时针角度做局部搜索，输出 `fit.json`。遮挡或相似颜色会影响评分。
- `review` 可加 `--box x,y,w,h --scale 2` 放大局部。点坐标使用回读模型的画布，时间单位为秒。`diff` 输出像素差异和 `diff.png`。
- `check --bounds` 逐帧检查画布外像素。结果按槽位列出几何越界帧数 `geometryFrames` 和可见像素越界帧数 `visibleFrames`。后者大于零时检查画布范围或镜头裁切。
- `seams` 运行 core 的接缝检测，输出所选时刻的开口与重影记录。它是诊断命令，需查看 `seams.json` 的 status、banded、gapOpen 和 ghost。无可测接触带时不能据此判为无缝。
- 对通用构建加 `--checks checks.json`，格式参考 [recipes/sprint-checks.json](recipes/sprint-checks.json)。`anchors` 是必须保持世界变换的骨骼名。`pairs` 每组首个槽位需与后续槽位的并集保持有像素重叠。`markers` 每项含两个网格点及允许的最大距离，点用槽位名和原图局部像素 x、y 指定。后两项自动开启 C#。奔跑配方默认检查 8 个定位骨骼，带 `--csharp` 或 `--video` 时另查 28 组衔接和 2 组饰边标记。重叠面积仅能发现完全脱开的风险，局部穿帮还要结合接缝读数和画面判断。

## 维护

[Rev2D 快照](vendor/rev2d.mjs) 由 [refresh.mjs](vendor/refresh.mjs) 按固定提交按需打包，许可见 [Rev2D-LICENSE](vendor/Rev2D-LICENSE)。运行时无需另一个仓库。维护者可使用 `npm run refresh --prefix tools/spine40 -- /path/to/Rev2D` 从对应干净源码重新生成。Spine 运行时的使用和分发须遵守其随附许可，参见仓库 [NOTICE](../../NOTICE.md)。
