# core 工具接入

本页只在用 core 制作或检测资产时读取。设计方案和已有项目的编辑应沿用实际工作环境。所有命令均在包含 `tools/spine40/main.mjs` 的仓库根目录运行。若需要从本 Skill 定位该仓库，先解析 `SKILL.md` 的真实路径，再从 `.agents/skills/spine40-animation` 向上三级。脚本与仓库内库使用相对路径，不能单独复制脚本运行。

查看 `git status --short`、`tools/spine40/README.md` 和 `npm run spine40 -- --help`。缺依赖时按仓库文档安装。下方变量须换成项目实际路径或参数。`WORK` 指向本次工作的独立目录，命令自行创建输出子目录，不能覆盖旧目录。

## 素材准备

按输入选择命令，已有干净部件时可以跳过。

```sh
npm run spine40 -- extract "$PSD" --out "$WORK/layers"
npm run spine40 -- fit "$SHEET" "$REFERENCE" --box "$SOURCE_RECT" --seed "$INITIAL_POSE" --out "$WORK/placement"
```

- `extract` 支持 RGB 8 位 PSD v1 的原始和 PackBits 压缩，产生 `layers.json`、`img/<id>.png`。核对隐藏层、偏移、剪贴和样式，不能假定所有合成效果已烘焙。
- `fit` 的源框为 `x,y,w,h`，初始姿势为 `参考图中心X,中心Y,缩放,顺时针角度`。它在初值附近搜索，需要人工或叠图复核遮挡与相似色。

## 选构建入口

**常规项目**。根据 `docs/AUTHORING.md` 编写 rig 和 motion。`rig.name` 与 `motion.archetype` 要匹配。局部骨骼使用 Spine 向上正 Y，缓动定义在通往下一帧的键上，末键不带 ease。每段动作分别指定时长和循环。用 `gallery` 中具备所需功能的规格核对语法，不继承样例的骨名、外观或时序。

```sh
npm run spine40 -- build --rig "$RIG" --motion "$MOTION" --name "$NAME" --review --out "$WORK/v01"
```

名字使用英文字母、数字、下划线和连字符。全部动作都需要循环时可加 `--loop`。混合包在 [成品审计](verification.md#成品审计) 中逐段指定。按需加 `--checks "$CHECKS"`、`--csharp` 或 `--video`，详见 [交付](delivery.md)。

**特殊绑定或程序化动画**。已有专用命令依赖原素材的切片布局，不能直接处理任意新画稿。需要专用逻辑时将尺寸、图层映射、控制点和检查配置留在项目自己的配方中。下列模块位于 `tools/spine40/lib`。

- `pack.mjs` 的 `cut` 读取源矩形 RGBA 字节。给每个图层记录成品画布上的 `x,y,w,h,pixels`，分清源图位置与摆放位置。
- `rig.mjs` 的 `createRig({duration,width,height,images,profiles,adjust,origin:'center'})` 以画布左上为输入原点，向下正 Y，正角度顺时针，由它转换为 Spine 空间。先建父骨再调用 `bone(name,parent,[x,y],fn,count)`。回调输入为周期内的归一化时间，返回旋转角、水平偏移、垂直偏移、横向和纵向缩放组成的数组。这个曲线助手会回到首值，单次或保持末姿的动作应改用显式轨道。
- 用 `part` 生成附件，按从后到前的顺序写入 slots。需要局部控制时在生成网格前注册 `detail`。检查权重非负且归一、三角形方向及极限姿态。需要连续材质过渡时可参考 `shoulder` 和 `hipField` 的分段权重，先判断该部件是否允许形变。
- 用 `pack` 装箱，按 `tools/spine40/main.mjs` 和 `lib/deliver.mjs` 定义提交包含名字、JSON、图集及可选检查配置的数据。保留画布范围、非空 hash、正确版本和附件引用。自定义入口在独立临时目录完成验证后再交付。当前没有任意配方文件自动加载参数。

## 居中与回读

1. 新建 UI 或场景配方显式传 `origin: 'center'`，将返回的 `bounds` 展开到 `skeleton` 头部。参数仅用于 4.0 配方助手，不能写进标准 rig spec。为兼容旧配方，省略参数或传 `'bottom'` 仍以底边中点定位。
2. 对宽 W、高 H 的设计画布，根骨保持 (0, 0)，边界应为 `x=-W/2, y=-H/2, width=W, height=H`。保留半像素。对底部居中的旧资产，内容在 Spine 空间整体下移 H/2，优先从源配方重新绑定。只改头部会改变取景而不改变实际顶点。只移动某个父骨前要检查根附件、带 root 权重的网格及外部约束。避免给每级子骨重复加偏移。
3. 在 setup、首帧、极限帧及末帧回读。整屏静态背景取世界顶点的左右与上下极值，分别求中点，应落在 (0, 0)。透明主体按设计画布的固定参照点检验，勿要求动作包围盒始终居中。对比旧版时扣除预期平移后逐点比较，复查接缝、时长与纹理。仅看自适应取景预览或 root 数值无法发现半屏偏移。
4. Unity 验收时检查 SkeletonGraphic 的 Pivot、父级锚点、遮罩、缩放和额外位置补偿。定位与铺满是两件事，画布比例不同需另定等比适配或裁切方式。Linear 项目若出现 PMA 兼容警告，优先验证 Straight 包和匹配材质。

## 工具边界

通用 build 入口先通过 core 4.3 编译与验证，再映射到 4.0 并比较相同时刻的姿势、附件、绘制顺序、颜色与 UV。直接使用默认 `rigc build` 只会得到 4.3。不要只改版本头。原生 4.0 配方没有 4.3 对照，`referenceMaxDelta` 为 null 表示未比较。

该工具覆盖单页、单 default 皮肤、普通混合、区域和网格、骨骼变换、IK、槽位颜色与附件切换、绘制顺序、网格变形。遇到多皮肤、多页、物理、路径、裁剪等不兼容功能，保留源文件，评估其他匹配的工具链或经用户接受的等效表达。区分工具限制与格式本身的能力。

扩展工具时保持核心算法与素材分离，为失败场景添加可触发的测试，运行 `npm test --prefix tools/spine40` 和相关样例。保护已有 4.3 流程，遵循工程约定，把私有素材、临时输出和本机运行时源码留在版本控制之外。
