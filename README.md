# @cubee-slide/cubee-ui

雾青设计系统提供设备控制、表单、日期、共享、升级及设置模板。访问 [中文文档站](https://cubeeai.github.io/cubee-ui/)，从[快速开始](https://cubeeai.github.io/cubee-ui/#guide)运行台灯示例，或打开[组件文档](https://cubeeai.github.io/cubee-ui/#SliderRow)查看可交互预览和 API。

[组件开发与选型](GUIDE.md) · [图册进度](https://github.com/cubeeAi/cubee-ui/blob/main/PROGRESS.md) · [控制台 SDK](https://cubeeai.github.io/cubee-console-sdk/) · [产品工具](https://cubeeai.github.io/cubee-product-tools/) · [MIT 许可证](LICENSE)

```sh
npm ci
npm run dev
```

在组件文档中搜索组件，选择变体，切换主题和画布。独立预览可用于触摸与浮层验收。查看全部组件用 `?gallery=1`，展开所有变体用 `?gallery=1&variants=all`。本地构建和发布见[文档站维护](GUIDE.md#文档站维护)。

为 Cubee 设备编写设置页时，产品开发者只需声明“屏幕亮度绑定哪个属性、有哪些可选值”，支持此扩展的 Cubee 宿主负责页面布局、权限、设备状态和指令确认。也可以在自己的 React 项目里使用相同的组件。

[选择入口](#选择入口) · [为产品添加设置](#为产品添加设置) · [设置声明参考](#设置声明参考) · [React 快速开始](#react-快速开始) · [组件索引](#组件索引) · [调试和接入](#调试和接入)

## 选择入口

| 我想做什么 | 使用入口 | 需要自己引入样式吗 |
| --- | --- | --- |
| 给现有台灯增加一个亮度设置 | `@cubee-slide/cubee-ui` | 不需要，系统齿轮页负责渲染 |
| 在自己的 React 工程中搭建设置页 | `@cubee-slide/cubee-ui/react` | 需要，在页面入口引入 `@cubee-slide/cubee-ui/styles.css` |
| 读取遥测、提交命令、处理撤权 | `@cubee-slide/cubee-console-sdk` | SDK 独立安装，没有视觉依赖 |

## 为产品添加设置

下面的示例用 [Cubee UI](https://www.npmjs.com/package/@cubee-slide/cubee-ui) 声明设置项，用 [控制台 SDK](https://www.npmjs.com/package/@cubee-slide/cubee-console-sdk) 提供 `Mount` 类型。

```sh
npm install @cubee-slide/cubee-ui@2.1.0
npm install -D @cubee-slide/cubee-console-sdk@2.2.0
```

如果拿到的是离线文件，可将上述包名分别替换为 `./cubee-slide-cubee-ui-2.1.0.tgz` 和 `./cubee-slide-cubee-console-sdk-2.2.0.tgz`。项目采用 ES 模块。产品声明入口不执行 React 代码，原生 JavaScript、Vue 和 React 项目均可使用。

假设你的台灯物模型里有一个数值属性 `brightness`，范围 0 到 100。将下面的代码保存为 `detail.ts`。已有控制台只需增加 `settings` 导出，保留自己的 `mount`。

```ts
import { defineSettings } from "@cubee-slide/cubee-ui";
import type { Mount } from "@cubee-slide/cubee-console-sdk";

export const settings = defineSettings({
  version: 1,
  groups: [
    {
      title: "灯光",
      items: [
        { type: "slider", label: "亮度", icon: "brightness",
          property: "brightness", min: 0, max: 100, step: 1, unit: "%", commit: "release" }
      ]
    }
  ]
});

export const mount: Mount = (root, sdk) => {
  const render = () => {
    const value = sdk.device.getProperty("brightness");
    root.textContent = typeof value === "number" ? "亮度 " + value + "%" : "尚未同步";
  };
  render();
  const stop = sdk.device.onPropertyChange(render);
  return () => { stop(); root.replaceChildren(); };
};
```

1. 在产品清单的 `permissions.read` 和 `permissions.write` 中分别声明 `brightness`。没有写权限时只能查看。
2. 将入口打包为单个 ESM 文件，例如运行 `npx esbuild detail.ts --bundle --format=esm --platform=browser --target=es2020 --outfile=detail.js`。确认产物同时导出 `mount` 和 `settings`，且没有未解析的 npm 导入。
3. 按 [产品控制台开发入门](https://develop.cubee.chat/docs/console-quick-start) 准备 `manifest.json` 和 `card.json`，把三个文件放在 ZIP 根目录。按平台流程上传和申请审核。

**预期效果**　在支持设置声明 v1 的宿主上，打开设备详情右上角的设置齿轮，在“灯光”分组下可以看到亮度。在支持 `commit` 的宿主上，拖动只更新预览，松手才请求写入一次。设备详情显示最新上报值。安装 npm 包本身不会更新已上线的宿主或授予脚本执行权限。

## 设置声明参考

`defineSettings({ groups })` 生成 v1 声明，也可显式提供 `version: 1`。每个分组包含 `title` 和非空 `items`。控件共用 `label` 和可选 `icon`。属性名与物模型标识符区分大小写。

| `type` | 字段 | 行为 |
| --- | --- | --- |
| `info` | `property`、可选 `unit` | 显示字符串、布尔值或有限数值，适合固件状态和测量值 |
| `switch` | `property` | 布尔开关，缺测时显示“尚未同步”。数值 0 和 1 可用下方枚举控件表示 |
| `select` | `property`、`options` | 选项形如 `{ label: "暖光", value: 1 }`。值为字符串、有限数字或布尔值，类型须与设备一致且不可重复 |
| `slider` | `property`、`min`、`max`、可选 `step`、`unit` 和 `commit` | 有限数字，最小值小于最大值，步长为正数，默认 1。`release` 松手提交，`apply` 手动应用，省略时沿用手动应用 |
| `productPage` | `pageId` | 打开当前产品注册且获准的页面。只能在首页声明，不接受 URL、HTML 或函数 |
| `page` | `id`、`groups` | 进入一个子页。ID 全局唯一，使用字母、数字、下划线或连字符。子页内只放属性控件 |

**示例**　把下面的分组加入已有的 `groups`，将两个夜间选项归到同一个子页。需要在清单和物模型中配置相应权限。

```js
const nightGroup = {
  title: "自动化",
  items: [{
    type: "page", id: "night", label: "夜间模式", icon: "clock",
    groups: [{
      title: "夜间灯光",
      items: [
        { type: "switch", label: "定时开启", property: "timerEnabled" },
        { type: "select", label: "色温", property: "tone",
          options: [{ label: "暖光", value: 1 }, { label: "白光", value: 2 }] }
      ]
    }]
  }]
};
```

内置图标名称有 `sun`、`brightness`、`power`、`volume`、`clock`、`palette`、`wifi`、`bell`、`info`、`sliders`。设置只传数据。设备摘要、版本信息、分享与删除由宿主维护，请避免重复添加。

- `isSettings(value)` 校验版本、分组、控件类型、子页 ID 和参数，适合在构建测试中检查声明。
- `settingsError(settings, { pageIds, properties })` 可在构建或预览时检查页面注册表和物模型，返回首个错误路径及原因，合法时返回 `undefined`。页面标识须唯一。`properties` 是完整物模型的属性名，不传当前用户的授权子集。
- `visibleGroups(settings, read, pageIds)` 按允许读取的属性列表和获准的页面标识过滤，省略第三个参数时不展示产品页面，移除空分组和空子页。它只影响呈现，权限始终由宿主和服务端校验。
- `Settings`、`SettingsPageSpec`、`Field`、`Option`、`SettingValue` 是可导入的 TypeScript 类型。

## React 快速开始

在已有 React 18.3 或 19 工程中用 `npm install @cubee-slide/cubee-ui@2.1.0` 安装组件库。将下面的代码保存为 `App.tsx`，即可在本机预览开关、摘要和分组分隔线。示例更新的是 React 状态，不连接设备。

```tsx
import { useState } from "react";
import {
  SettingsPage, SettingsGroup, SwitchRow, InformationRow
} from "@cubee-slide/cubee-ui/react";
import "@cubee-slide/cubee-ui/styles.css";

export default function App() {
  const [enabled, setEnabled] = useState(false);
  return (
    <SettingsPage title="设置">
      <SettingsGroup title="灯光">
        <SwitchRow label="自动调光" value={enabled} onChange={setEnabled} />
        <InformationRow label="亮度来源" value={enabled ? "环境光" : "手动"} />
      </SettingsGroup>
    </SettingsPage>
  );
}
```

父容器有固定可用高度时，将其设为 `display: flex` 并允许子项收缩，例如 `#root { height: 100dvh; display: flex; }`。组件内部会处理内容滚动和安全区。样式必须随应用一起构建，产品 ZIP 不支持单独上传 CSS 文件。

## 组件索引

| 组件 | 主要参数与交互 |
| --- | --- |
| `SettingsPage` | `title`、`children`、`onBack`、`headerActions`、`onRefresh`。提供刷新回调后支持顶部下拉 |
| `DeviceIdentityCard` | `name`、`product`、`image`、`online`。由调用方传图片节点，支持复用缓存 |
| `SettingsGroup` | `title` 和相邻的行组件。自动隐藏最后一行的分隔线 |
| `SettingRow` | `label`、`icon`、`description`、`trailing`、`danger`、`onClick`。支持 ref 和原生 button 属性 |
| [`MessageRow`](https://cubeeai.github.io/cubee-ui/#MessageRow) | `label`、`unread`、`onClick`。可传摘要、时间、附图和处理提示。未读以红点显示，阅读回执与邀请处理结果独立。见[消息与通知设置](GUIDE.md#消息与通知设置) |
| `InformationRow` | `label`、`value`、`action`。复制等动作放在独立的操作区域 |
| `SwitchRow` | 受控 `value` 和 `onChange(boolean)`。传入 `undefined` 表示未知 |
| `SelectRow` | 受控 `value`、`options` 和 `onChange(value)`，在弹层中选择 |
| `SliderRow` | `value`、`min`、`max`、`step`、`unit`、`commit`、`onConfirm(number)`、`sessionKey`、`readOnly`。两种模式都只提交变更值 |
| `NumberField`、`TimeField` | 受控原生数值和本地时间输入。接收 `label`、`error` 及输入框属性 |
| `TimeRangeField` | `label`、`value={[start, end]}` 和 `onChange`。跨日规则由产品判断 |
| `BottomActions` | 将按钮传给 `SettingsPage.bottomActions` 即可在滚动区外放置操作区 |
| `DeviceSettingsPage`、`NavigationRow` | 公共设置页、带箭头的导航入口。普通 `SettingRow` 用 `trailing={null}` 可留空 |
| `TextField` | `label`、`error` 和原生 input 属性。标签及错误信息自动关联 |
| `Button` | `variant` 可取 `primary`、`secondary` 或 `danger`。`loading` 期间禁用重复点击 |
| `ConfirmDialog` | `open`、`onOpenChange`、`title`、`description`、`confirmLabel`、`onConfirm`，可选 `trigger`、`danger`、`loading`、`error`。操作成功后由调用方关闭 |
| `BottomSheet` | `open`、`onOpenChange`、`title`、`children`，手机底部展示，宽屏居中 |
| `StatusView` | `children`、`status` 和 `onRetry`，展示页面或局部状态 |
| `SettingsFields` | 传入过滤后的 `groups`、`telemetry`、可写属性 `write`、`disabled`、`onPage(page)` 和 `onWrite(property, value)`。宿主管理导航与真实提交 |

React 组件的图标属性 `icon` 接收 React 节点，例如 `<Sun/>`，声明里的 `icon` 使用上表的字符串名称。弹层控制使用 `open` 和 `onOpenChange`，异步写入期间传入 `loading` 防止重复提交。设备控制应以真实上报值为准，失败后保留可重试状态。

## 调试和接入

| 问题 | 处理方式 |
| --- | --- |
| 齿轮中没有新增分组 | 确认宿主支持设置声明 v1、详情获准执行、导出了 `settings`、版本为 1，并检查属性读权限 |
| 声明可以编译，但显示为未知 | 核对遥测类型、选项值、数值范围及是否已经上报。不要把缺测强制转换为 false 或 0 |
| 能看不能改 | 检查在线状态、设备控制资格、清单与当前授权的 `write` 交集 |
| React 页面缺少样式 | 检查是否导入 `@cubee-slide/cubee-ui/styles.css`，以及构建工具是否保留 CSS |
| 升级后旧包行为 | 未声明 `settings` 的旧包沿用宿主默认设置。只认识 `mount` 的旧宿主忽略新增导出 |

组件库版本、设置声明版本和产品版本独立管理。`@cubee-slide/cubee-ui@2.1.0` 提供 v1 声明。若要在独立页面下发真实命令，请阅读 [控制台 SDK 使用指南](https://cubeeai.github.io/cubee-console-sdk/guide/device)。

### 编辑状态与主题

- `commit="release"` 在松手或轨道点击后提交一次。连续键盘操作在最后一次松键 250 ms 后提交。拖回原值、取消、失焦、禁用和卸载均取消未完成的手势。
- `commit="apply"` 显示固定的“应用”和“恢复原值”。临时 `disabled` 保留已编辑的手动草稿。设备上报值、范围或步长变化后重新读取实际值。用 `readOnly` 或移除 `write` 属性表示撤权，切换设备、账号或授权会话时更换 `sessionKey` 或 React key。
- `onConfirm` 和 `onWrite` 可以返回 SDK 写入的 Promise。等待时锁定该项，显示当前值和目标值。只有外部传入的真实上报能更新当前值。松手提交失败时恢复上报值，手动模式保留目标草稿并显示原因，结果未知时提示核对状态，不自动重试。同步回调由调用方管理等待和错误状态。
- 在实例根节点设置 `data-cui-theme="dark"` 启用深色。选单、抽屉和确认框默认跟随实例，必要时将 `container` 传给 `BottomSheet` 或 `ConfirmDialog`。产品滚轮、信号和设置按钮的内置类名统一加上 `cui-` 前缀。

### 三种可运行的接入方式

从已安装的 `node_modules/@cubee-slide/cubee-ui/examples/` 或源码仓库的 `examples/` 复制任意一个示例目录到空目录，进入该目录。依次运行 `npm install` 和 `npm run dev`。示例只使用本地数据。

| 示例 | 如何接入 |
| --- | --- |
| 声明式台灯 `lamp/` | `settings.js` 只导出数据。示例中的 React 页面模拟宿主，产品声明无需引入 React 或样式。 |
| 混合式摄像机 `camera/` | 设置首页替换检测状态行，打开产品注册的区域编辑页。修改后返回可以继续编辑或放弃，不建立视频连接。 |
| 完全自定义 `custom/` | 只安装 SDK，用原生 DOM 订阅属性和发出指令。产品可改用其他框架或自己的样式。 |

在公共设置页传入 `identity`、`fields`、`onInfo` 和 `management`，用 `children` 插入功能分组。用 `fields.renderField(field, control)` 替换一行，其余行返回原控件。需要独立页面时在分组中声明 `{type:"productPage", label:"检测区域", pageId:"zones"}`，将 `{id:"zones", component:Zones, canOpen}` 放入 `pages`。组件接收 `onBack` 和 `setDirty`。编辑时标记未保存，保存后清除。宿主通过 `subscribeBack` 注册系统返回，页面关闭后恢复原滚动位置和焦点。

宿主只装配已获准的当前产品模块，按设备和会话提供 `canOpen`。组件展示和点击时检查该回调，宿主在执行操作时仍须重新鉴权。声明无法为产品授予权限。旧宿主可能不识别产品页或松手策略，接入前需确认宿主版本。在产品自己的 React 页面中可以直接组合这些组件。

### React 产品页

`@cubee-slide/cubee-ui/console` 为可选入口，需要安装 React、React DOM、react-router-dom 7.18.4 和 `@cubee-slide/cubee-console-sdk@2.2.0`。路由、状态和提示按每次挂载隔离。属性操作经过 SDK 权限检查和设备回执确认。

```tsx
import "@cubee-slide/cubee-ui/styles.css";
import { mountProduct } from "@cubee-slide/cubee-ui/console";
export const mount = mountProduct(({device}) => <h2>{device.name}</h2>);
```

产品内路径由 `path` 提供，`systemRoutes` 中的路径交由宿主校验和打开。设置、分享和刷新等操作分别申请 `system.openSettings`、`system.navigate` 和 `device.refresh` 能力。

在 `mountProduct` 中，`ConsoleSettingsPage` 使用 `device`、`settings`、`pages`、`renderField` 和可选的 `children`。页面注册还可在 `required` 指定必需的 SDK 能力。机主分享和删除确认交给 `system.navigate`。只有宿主明确提供未绑定、来源含 `DIRECT` 且不含 `HOME` 的接收者身份和 `system.openSettings` 能力时才展示“移除设备”，由用户进入宿主设置完成确认。缺少来源信息时隐藏此入口。接收者不会请求机主删除确认。

本地运行 `npm run dev`，在设备设置预览右上角“预览选项”切换主题、提交方式和设备状态，查看写入次数。`npm test`、`npm run preview:build` 和 `node test/consume.mjs` 分别验证组件、预览和打包后的接入示例。用 ego-browser 打开 `/?sample=DeviceSettingsPage`，在同一轮设置视口后，调用 `test/browser.mjs` 导出的 `checkBrightness(page)` 可检查两种提交模式的行高、焦点和调用次数。

## 设备信息与独立页面

宿主从产品入口读取可选的 `deviceInfo`，不需要在设置里再增加一个同名入口。平台保留设备名称、产品标识、型号、序列号与版本操作。产品分组按声明顺序排列，未授权的属性、空组自动隐藏。

```ts
import {defineDeviceInfo} from "@cubee-slide/cubee-ui"

export const deviceInfo = defineDeviceInfo({groups:[{
  title:"灯光信息",
  items:[
    {type:"text", label:"类型", text:"模拟台灯"},
    {type:"info", label:"亮度", property:"brightness", unit:"%", missing:"等待设备上报"},
    {type:"info", label:"电源", property:"power", values:{true:"开", false:"关"}}
  ]
}]})
```

`info` 可用 `field` 指定对象内一个子字段。需要 Wi-Fi 时在分组内加入 `{type:"wifi"}`，按物模型申请读取 `rssi`、`wifiConnected` 或 `wifiInfo`。明确有线时隐藏，设备离线、Wi-Fi 未连接和未上报分别展示。无产品声明时通用页仅按可用信息判断适用性。

完全自定义时从入口导出 `pages = {deviceInfo: mountProduct(Info), settings: mountProduct(Settings), effects: mountProduct(Effects)}`，其中每个组件都能通过 `useConsoleSdk()` 调用 `sdk.close()` 返回，也可以用原生 JS 实现同步挂载。复用已有路由时可传入 `{initialPath:"settings"}`。自定义信息页优先于声明，需自行安排受控的系统操作。可直接复用 `/react` 的 `SettingsPage`、`DeviceInfoGroups` 和 `WifiInformationRow`。使用产品工具 2.1 及支持此协议的宿主。公开页面注册和授权规则见 [SDK 自定义页面](https://cubeeai.github.io/cubee-console-sdk/guide/pages)。
