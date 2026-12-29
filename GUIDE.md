# 雾青组件开发与选型

用 `npm ci` 安装，在仓库运行 `npm run dev`。按中文名、组件名或类别搜索。在例子中切换变体、主题、画布宽度和参数，查看相同入口提取的 Props 类型。通过独立预览测试键盘、触摸与浮层。根目录 [README](README.md) 提供安装与可编译的设置示例，源码仓库的 `PROGRESS.md` 列出原图册 88 组主组件、扩展组件、设计节点、工程文件与验收范围。

## 文档站维护

- 运行 `npm run dev` 后，首页和 `#lamp` 共用台灯模拟器。切换回执结果后再写入可验证失败和重试。快速开始从 `examples/lamp` 和 `playground/rows.jsx` 读取源码，分别演示声明与手动组合。修改示例后在空目录复核两个入口。
- `npm run docs:build` 复用图册构建与类型检查，以 `/cubee-ui/` 为资源前缀，检查公开文件类型、资源引用、源码映射和内部链接。用 `npm run docs:preview` 按终端地址访问该子路径，检查 `#SliderRow`、`?sample=SliderRow` 和 `?gallery=1&variants=all`，刷新后应仍可打开。设计文件直达链接仅在开发模式显示。
- 用 ego-browser 的专用预览页分别调用 [checkDocs(page, origin)](test/docs.mjs) 和 [checkGallery(page, origin)](test/gallery.mjs)。`origin` 传包含末尾斜线的站点根地址。前者检查台灯状态、失败重试和断线回执，后者核对变体和主题。
- 仓库 Settings → Pages 的 Source 选 GitHub Actions。推送 main 或手动运行 main 的验证工作流时，测试、构建、独立安装验证全部通过后，仅将 `playground/dist` 部署到 [GitHub Pages](https://cubeeai.github.io/cubee-ui/)。PR 仅运行验证。发布文档站不发布 npm 包。

## 从需求选入口

| 需要的能力 | 文件和入口 | 职责 |
| --- | --- | --- |
| 声明设置与设备信息 | `src/index.ts`，包根 | 仅数据、声明检查与权限过滤，无 React 运行时。声明版本独立于 npm 版本 |
| 构建页面 | `src/react.tsx`，`/react` | 导出正式组件、基础输入、页面、行、Radix 弹层。`src/product.tsx` 内部实现图片、信号、设置入口与滚轮 |
| 状态与设备调节 | `src/shared.ts`、`intent.ts`、`slider.tsx`、`controls-*.tsx` | 受控值、手势、目标和回执状态。数据由上层传入 |
| 日期和周期 | `src/datetime*.tsx` | 日历、区间、滚轮、时长和周期，复用日历运算及面板 |
| 反馈与记录 | `src/feedback-*.tsx`、`toast.tsx` | 进度、列表、授权信息、OTA、按优先级显示的提示 |
| 组装设备设置 | `src/fields.tsx`、`info-groups.tsx`、`device-settings.tsx` | 授权后的分组、信息与子页，声明和自定义内容可混排 |
| 挂载独立产品 | `src/console.tsx`，`/console` | 可选 SDK 会话、路由与管理入口。依赖由产品提供，仅调用 host 授权的能力 |
| 样式与图标 | `src/tokens.css`、`icons.tsx` 与各域 CSS | 入口导入一次 `@cubee-slide/cubee-ui/styles.css`。`scripts/styles.mjs` 合并样式 |
| 文档与验证 | `playground/`、`scripts/props.mjs`、`test/`、`examples/` | Vite 独立预览、类型提取、单元与交互测试、独立安装示例 |

通过 `/console` 挂载的产品可从 `device.thumbnailRef`、`device.thumbnailUrl` 读取当前授权的设备封面。两者均可缺省。按设备和引用区分版本，使用本次有效链接，撤权或切换设备时清除旧图。已选择的历史录像使用对应片段的封面。

### 直播播放器

从 `/react` 导入 `LivePlayer` 和 `useLiveFullscreen`。容器引用交给二者，媒体节点作为 children 保持挂载，播放状态以调用方的真实回执为准。卡片传入 header，详情按权限传入 quality 与 actions。点击画面切换工具层，播放时无操作 3.5 秒收起，暂停、错误与选档期间保持可操作。全屏通过 `cui-live-viewport` 布尔事件通知宿主适配系统栏。产品负责退出路由时的会话释放和系统返回绑定。

### 消息与通知设置

收件箱从 `@cubee-slide/cubee-ui/react` 导入 [MessageRow](https://cubeeai.github.io/cubee-ui/#MessageRow)。每条消息用一个按钮，点击、回车和空格都触发 `onClick`。只展示时间与事件的只读记录仍用 `EventTimeline`。

- `label` 为标题，`description` 为摘要，`time` 由页面按用户时区格式化。传入 `unread={true}` 时显示红点，读屏可识别未读状态。打开消息后由页面根据回执按消息 ID 更新全部和分类视图，失败时保留红点。
- 待处理邀请传 `actionLabel="去处理"`。这是整行的操作提示，不单独绑定点击。阅读不代表接受或拒绝，邀请处理完再移除提示。
- `image` 接收可选的 16:9 附图节点。页面按当前授权提供图片和替代文字，加载失败时撤下附图并保留正文。图标和图片中不要嵌套按钮或链接。
- 页面用 `Tabs` 切换全部、系统通知和设备通知，用 `SettingsGroup` 分组。系统通知下的家庭分享和设备分享分别用 `SwitchRow`。设备通知用 `NavigationRow` 进入设备列表，每台设备一行 `SwitchRow`，控制是否接收该设备的通知，不细分事件类型。
- 定时免打扰用 `ScheduleRow` 展示开关和跨日时段，用 `WeekdayPicker` 选择重复日期。系统通知和设备通知可分别静音。通知偏好、免打扰规则与消息保留由业务端处理。

## 图册索引

[图册](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=0-1) 决定组合和视觉，[主组件](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=2-2) 确定变体与属性，[基础样式](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=2-3) 确定变量与图标。`ActionButton` 与 `Button` 共用同一实现，悬停、按下和焦点交由浏览器处理。图册中的具体产品名、示例值与网关能力只出现在预览或产品中。

| Figma 章节 | 工程落点 |
| --- | --- |
| [01 设置与设备](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=11-540) | DeviceIdentityCard、SettingsGroup、信息行与开关 |
| [02 操作与表单](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=11-1064) | Button、表单输入与底部操作 |
| [03 数值调节](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=12-1219) | SliderRow、NumberWheel |
| [04 状态与浮层](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=12-1787) | Toast、StatusView、Dialog、BottomSheet |
| [05 组合示例](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=12-2107) | 设置声明、设备信息与整页组合 |
| [06 主题与尺寸](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=13-2528) | tokens.css、Icon、主题根和安全区 |
| [07 日期与时刻](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=23-2757) | Calendar、日期区间、滚轮与时刻 |
| [08 选择与筛选](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=23-4001) | 分段选择、Tabs、过滤与批量操作 |
| [09 模式与控制](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=23-4372) | ModeGrid、工具栏与命令 |
| [10 进度与反馈](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=23-5127) | 步骤、进度、通知与骨架 |
| [11 查找与列表](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=24-5118) | 搜索、选择面板、媒体条目与指标。消息行来自[消息与通知设置设计稿](https://www.figma.com/design/IFwVXQOjm2hhW9GZkcw5KX/?node-id=3-18) |
| [12 五款产品复用清单](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=24-5475) | 按下表划分公共能力与业务 |
| [13 OTA 固件升级](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=28-7766) | 模块、进度环、版本与升级过程 |
| [14 传感器与阈值](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=34-5881) | 趋势、量程、双端阈值、电池 |
| [15 周期与定时](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=34-6227) | 星期、定时、时长与倒计时 |
| [16 跨产品设备控制](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=34-6727) | 颜色、设定值、档位、方向与开合 |
| [17 连接、共享与记录](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=34-7319) | 连接、授权范围、分享与事件 |
| [18 新产品选型](https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id=35-7621) | 按能力选型并落实到验收用例 |

## 新产品选型

先从物模型和会话能力列出可读属性、可写属性、服务与事件。为每个属性列出缺测、离线、只读、提交、拒绝、超时的行为。把普通设置写成 `defineSettings`，基础信息用 `defineDeviceInfo`。独立子页通过 `ProductPage` 注册，进入前再检查能力。仅在确有专属交互时使用自定义内容。

| 产品 | 适用组合，供新增和迁移页面选择 | 留在产品侧 |
| --- | --- | --- |
| 小瞳 IPC | `SettingsPage`、`DateNavigator`、`MediaListItem`、`ActionToolbar`、`ConfirmDialog` | 实时播放、录像权限、区域绘制、回放控制 |
| 赛博鱼缸 | `StatusBadge`、`Metric`、`ProgressBar`、`Stepper`、`BottomSheet` | 场景画布、饲养与交易规则 |
| 桌宠 | `DeviceIdentityCard`、`ModeGrid`、`ScheduleRow`、`BatteryStatus` | 表情资源、屏幕编排与交互动画 |
| 小夜灯 | `ModeGrid`、`SwitchRow`、`SliderRow`、`ColorControl` | 档位表、灯光效果、设备支持的范围 |
| Cubee AI | `NumberWheel`、`ConfirmDialog`、`CommandButton`、`InlineNotice` | 语音房间、音量映射、音频会话 |

表中是选型建议，只有设备声明支持的能力才可用。登录与账号优先原生表单、`TextField` 和 `PasswordField`。家庭和房间管理用设置行、选择面板与确认框。列表使用身份卡、信号与状态。分享用 `ScopePicker`、`AccessRow`、`ShareExpiry`，收件箱用 `MessageRow`，只读事件用 `EventTimeline`。选择器不决定访问权，宿主和服务端仍需判定实际授权。

## API 与交互

- 组件与类型用 PascalCase，事件用 `on` 加动作，布尔能力用 `disabled`、`readOnly` 或 `loading`。设备阶段用 `status` 联合类型。`variant` 仅表示不同呈现或操作模式。互斥模式使用带判别字段的联合类型。
- 支持两种模式的组件用 `value` 和 `onChange` 受控，或 `defaultValue` 初始化本地值。初始化后不切换模式。允许空值的控件用 `null` 表达未上报。`SliderRow` 等专用设备行由上报驱动，缺少有效读数时不可调。原生输入保留 React 事件、自动填充、校验与焦点行为。
- `onClick` 表示单次操作，`onChange` 表示输入或选择变化，`onConfirm` 提交已校验草稿，`onCancel` 放弃。`open` 与 `onOpenChange` 控制浮层。`ConfirmDialog` 交给宿主在业务成功后关闭，失败保留上下文与重试。全屏媒体等确需自定义布局时使用 `/react` 的 `DialogParts` 组合 Radix 原语，显式维护可访问名称和焦点恢复。普通提示用 `useToast`，阻断操作的错误还要在相应字段或面板内展示。
- 先用 `label`、`description`、`icon`、`error`，再通过 `children`、尾部和操作区插槽组合。`className` 和 `style` 只调整外观。避免从一个巨大 Props 对象向 DOM 透传业务数据。
- 日历日期传 `YYYY-MM-DD` 本地日历日，时刻独立表示。日期区间确认前验证顺序和边界。`WeekdayPicker` 采用周一为 1 的 ISO 序号，`once` 为单次，空数组为未选。时长与倒计时以秒计。设备时区、跨日规则与夏令时由业务判定。倒计时显示宿主提供的剩余值，不自行宣告完成。

### 确认框与失败提示

保留 `ConfirmDialog` 挂载，通过 `open` 控制开关，让面板和遮罩完成退出动画。减少动效时直接切换。打开时默认聚焦取消，关闭后焦点返回触发项。提交时传入 `loading`，两项操作会同时禁用，按 Esc 也不会关闭。可通过 `confirmLabel` 传完整等待文案，如“删除中…”。图册的“机主删除”示例模拟请求失败，方便核对布局与恢复操作。

产品从 `@cubee-slide/cubee-ui/console` 导入 `getErrorMessage`。例如 `getErrorMessage(error, "录像记录读取失败，请重试")` 优先读取响应中的中文字段校验提示或业务原因，也保留 SDK 提供的中文说明。无可展示内容时返回调用方的提示，因此传入的文案应说明具体操作和恢复方式。

## 设备状态和升级

| 事实 | 界面行为 |
| --- | --- |
| 加载、刷新、未上报 | 首次使用骨架或加载状态。刷新可保留带标记的最近值。未知与有效的 0、false 分开 |
| 离线、撤权或过期 | 依据 `offline`、`denied`、`stale` 禁用命令。撤销读取资格时直接移除未授权数据。设备、账号或权限变化重置 `sessionKey` |
| 编辑 | `value` 是实际值，草稿留在当前交互。`SliderRow` 的 `release` 在松手后提交一次，`apply` 等待显式应用。取消手势不写入 |
| 发送与确认 | `submitting`、`pending`、`syncing` 分阶段锁定，`target` 只表示意图。用请求标识关联进度，隔离迟到回执。SDK 受理后继续等待设备 |
| 明确成功 | 使用 `confirmed` 结果及真实快照更新显示。产品侧根据会话刷新数据 |
| 失败或超时 | 显示原因与最近确认值。手动模式可以保留可编辑目标。未知结果先核对状态，由业务决定能否重试 |

```tsx
import { ModeGrid, type ControlStatus } from "@cubee-slide/cubee-ui/react";

type Mode = { value: string; label: string };
function Modes(props: {
  actual: string | null;
  target?: string;
  options: Mode[];
  status: ControlStatus;
  writable: boolean;
  request: (mode: string) => void;
}) {
  return <ModeGrid label="运行模式" options={props.options}
    value={props.actual} target={props.target} status={props.status}
    disabled={!props.writable} onChange={props.request}/>;
}
```

OTA 的检查、提交、设备接收、下载、校验、安装、重启和版本确认分别由调用方转换为 `OtaStage`。`OtaUpdateCard` 表示可执行动作，`OtaProgress` 表示任务。单模块只在真实进度有效时使用百分比，未知传 `null` 或省略。多模块按稳定的模块身份分别展示。进度 100% 时仍可处于 `confirming`，只有任务与版本确认后才能传 `success`。自动重试、回滚中、已回滚、回滚失败、超时和部分成功要保留各自状态。控件不请求接口、不安排重试、不计算总体百分比。

## 令牌、主题与无障碍

1. 基础层为 `--cui-color-*`、`--cui-gap-*`、`--cui-radius-*`、`--cui-font` 和 `--cui-digits`。正文、标题和读数的字重、字号和行高封装在 `--cui-body`、`--cui-title`、`--cui-action-font` 和 `--cui-number` 等字体令牌。字体使用系统回退，不在组件内下载。
2. 语义层优先使用 `--cui-bg`、`--cui-surface`、`--cui-text`、`--cui-sub`、`--cui-icon-color`、`--cui-rule`、`--cui-border`、`--cui-primary`、`--cui-on-primary`、`--cui-success`、`--cui-info`、`--cui-warning`、`--cui-error`、`--cui-disabled` 与 `--cui-readonly`。关键信息同时给出文字或图标。
3. 组件层使用 `--cui-row-height`、`--cui-summary-height` 和局部计算值。按需新增，复用 `--cui-touch`（48px）、`--cui-control`（52px）、`--cui-icon`（24px）、`--cui-shadow`、`--cui-safe-*`、`--cui-layer-*`、`--cui-motion`、`--cui-ease`。密集七列日历保证行高与独立点击区域，在窄屏复查相邻目标。
4. CSS 类统一 `cui-` 前缀，限定到当前组件。实例根设置 `data-cui-theme="light"` 或 `"dark"`。弹窗跟随实例主题，必要时明确传 `container`。保留键盘焦点、减少动效偏好、动态视口、安全区和长文案换行。移动端只让正文和超长面板滚动，底部操作需要可达。
5. `Icon` 只接受图册中登记的 `IconName`。装饰图标默认隐藏朗读，独立信息图标传 `label`，仅图标按钮传 `aria-label`。设置声明的字符串图标遵循声明枚举。对照预览的 Tokens 和 Icon 页检查实际值及 96 个图标。

## 设计依据

- 表单受控与初值参考 [Ant Design Mobile](https://raw.githubusercontent.com/ant-design/ant-design-mobile/master/src/components/date-picker/date-picker.tsx)，多列选择确认参考 [Vant Picker](https://develop365.gitlab.io/vant/en-US/picker/)，选择面板参考 [Ionic Select](https://ionicframework.com/docs/api/select)。
- 日期输入与区间校验参考 [React Aria](https://react-aria.adobe.com/DateRangePicker)，模态焦点和滚动锁复用 [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog)。双端阈值参考 [Material Sliders](https://m2.material.io/develop/web/components/sliders/)，按能力选择控件参考 [Home Assistant](https://www.home-assistant.io/dashboards/features/)。
- 视觉以雾青图册为准。相关需求见 [提示队列](https://github.com/cubeeAi/cubee-ui/issues/3)、[弹层动效](https://github.com/cubeeAi/cubee-ui/issues/4)、[按钮](https://github.com/cubeeAi/cubee-ui/issues/5)、[错误反馈](https://github.com/cubeeAi/cubee-ui/issues/6) 和 [OTA](https://github.com/cubeeAi/AiBot/issues/63)。

## 开发和验收顺序

1. 检索图册、公开入口与工作区调用方。先判断是否能组合已有能力。新的通用交互落到相应模块，产品特有动画、网络请求与物模型映射保留在产品侧。
2. 定义最小类型，明确未知值、受控模式、提交与撤权行为。补充样式和公开导出。修改已有契约时同步调整调用方、示例与测试，移除废弃导出。
3. 同步 `playground/figma.json`、对应类别的 Demo、`PROGRESS.md` 和使用说明。预览直接导入正式组件。变更公开类型后重新运行 `npm run typecheck` 生成参数表。
4. 运行 `npm test`、`npm run preview:build`。入口、依赖和文档示例变动后运行 `node test/consume.mjs`，验证仓库外的 tgz 安装与三个示例。
5. 使用 ego(lite) 和 ego-browser 在浅深主题逐类对照图册，至少检查 320、360、375、390、430 px、平板与桌面。用长文案、双倍字号、空值和异常值复查。键盘检查 Tab、Escape、焦点恢复和等待锁，测试触摸取消、滚动穿透、底栏、键盘遮挡与安全区。实际设备、WebView 和读屏器的结论须单独记录。
6. 发布前用 `npm pack` 产物做本地测试。正式版发布后，工作区消费端和五个官方产品按精确版本从 npm 公共仓库安装，例如 `npm install --save-exact @cubee-slide/cubee-ui@2.2.1`。检查锁文件中的版本、公共仓库地址及 SHA-512，保持产品构建工具的依赖来源校验。
7. 分别执行产品类型检查与测试。C 端执行应用类型检查、`npm run build`、`npm run test:official` 和受影响的业务测试。确认制品的清单、授权、卡片与导出。打包、验证与正式发布分开执行。
