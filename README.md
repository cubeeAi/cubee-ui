# @cubee-slide/cubee-ui

为 Cubee 设备编写设置页。产品开发者只需声明“屏幕亮度绑定哪个属性、有哪些可选值”，支持此扩展的 Cubee 宿主负责页面布局、权限、设备状态和指令确认。也可以在自己的 React 项目里使用相同的组件。

[选择入口](#选择入口) · [为产品添加设置](#为产品添加设置) · [设置声明参考](#设置声明参考) · [React 快速开始](#react-快速开始) · [组件索引](#组件索引) · [调试和兼容](#调试和兼容)

## 选择入口

| 我想做什么 | 使用入口 | 需要自己引入样式吗 |
| --- | --- | --- |
| 给现有台灯增加一个亮度设置 | `@cubee-slide/cubee-ui` | 不需要，系统齿轮页负责渲染 |
| 在自己的 React 工程中搭建设置页 | `@cubee-slide/cubee-ui/react` | 需要，在页面入口引入 `@cubee-slide/cubee-ui/styles.css` |
| 读取遥测、提交命令、处理撤权 | `@cubee-slide/cubee-console-sdk` | SDK 独立安装，没有视觉依赖 |

## 为产品添加设置

下面的示例用 [Cubee UI](https://www.npmjs.com/package/@cubee-slide/cubee-ui) 声明设置项，用 [控制台 SDK](https://www.npmjs.com/package/@cubee-slide/cubee-console-sdk) 提供 `Mount` 类型。

```sh
npm install @cubee-slide/cubee-ui@1.0.1
npm install -D @cubee-slide/cubee-console-sdk@2.0.0
```

如果拿到的是离线文件，可将上述包名分别替换为 `./cubee-slide-cubee-ui-1.0.1.tgz` 和 `./cubee-slide-cubee-console-sdk-2.0.0.tgz`。项目采用 ES 模块。产品声明入口不执行 React 代码，原生 JavaScript、Vue 和 React 项目均可使用。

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
          property: "brightness", min: 0, max: 100, step: 1, unit: "%" }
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

**预期效果**　在支持设置声明 v1 的宿主上，打开设备详情右上角的设置齿轮，在“灯光”分组下可以看到亮度。拖动只更新本地草稿，点击“应用”才请求写入。设备详情显示最新上报值。安装 npm 包本身不会更新已上线的宿主或授予脚本执行权限。

## 设置声明参考

`defineSettings({ version: 1, groups })` 提供类型推断并原样返回声明。每个分组包含 `title` 和非空 `items`。控件共用 `label` 和可选 `icon`。属性名与物模型标识符区分大小写。

| `type` | 字段 | 行为 |
| --- | --- | --- |
| `info` | `property`、可选 `unit` | 显示字符串、布尔值或有限数值，适合固件状态和测量值 |
| `switch` | `property` | 布尔开关，缺测时显示“尚未同步”。数值 0 和 1 可用下方枚举控件表示 |
| `select` | `property`、`options` | 选项形如 `{ label: "暖光", value: 1 }`。值为字符串、有限数字或布尔值，类型须与设备一致且不可重复 |
| `slider` | `property`、`min`、`max`、可选 `step` 和 `unit` | 有限数字，最小值小于最大值，步长为正数，默认 1 |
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
- `visibleGroups(settings, read)` 按允许读取的属性列表过滤，移除空分组和空子页。它只影响呈现，权限始终由宿主和服务端校验。
- `Settings`、`SettingsPageSpec`、`Field`、`Option`、`SettingValue` 是可导入的 TypeScript 类型。

## React 快速开始

在已有 React 18.3 或 19 工程中使用 `npm install @cubee-slide/cubee-ui`。将下面的代码保存为 `App.tsx`，即可在本机预览开关、摘要和分组分隔线。示例更新的是 React 状态，不连接设备。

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
        <SwitchRow label="自动调光" checked={enabled} onChange={setEnabled} />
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
| `SettingRow` | `label`、`icon` 或 `iconElement`、`summary`、`trailing`、`danger`、`onClick`。支持 ref 和原生 button 属性 |
| `InformationRow` | `label`、`value`、`action`。复制等动作放在独立的操作区域 |
| `SwitchRow` | 受控 `checked` 和 `onChange(boolean)`。传入 `undefined` 表示未知 |
| `SelectRow` | 受控 `value`、`options` 和 `onChange(value)`，在弹层中选择 |
| `SliderRow` | `value`、`min`、`max`、`step`、`unit` 和 `onApply(number)`，拖动期间不会反复提交 |
| `TextField` | `label`、`error` 和原生 input 属性。标签及错误信息自动关联 |
| `ActionButton` | `variant` 可取 `primary`、`secondary` 或 `danger`。`busy` 期间禁用重复点击 |
| `ConfirmDialog` | `open`、`onOpenChange`、`title`、`description`、`confirmLabel`、`onConfirm`，可选 `trigger`、`danger`、`busy`、`error`。操作成功后由调用方关闭 |
| `BottomSheet` | `open`、`onOpenChange`、`title`、`children`，手机底部展示，宽屏居中 |
| `StatusView` | `children`、`error` 和 `onRetry`，展示页面或局部状态 |
| `SettingsFields` | 传入过滤后的 `groups`、`telemetry`、可写属性 `write`、`disabled`、`onPage(page)` 和 `onWrite(property, value)`。宿主管理导航与真实提交 |

React 组件的图标属性 `icon` 接收 Lucide 组件，声明里的 `icon` 使用上表的字符串名称。弹层控制使用 `open` 和 `onOpenChange`，异步写入期间传入 `busy` 防止重复提交。设备控制应以真实上报值为准，失败后保留可重试状态。

## 调试和兼容

| 问题 | 处理方式 |
| --- | --- |
| 齿轮中没有新增分组 | 确认宿主支持设置声明 v1、详情获准执行、导出了 `settings`、版本为 1，并检查属性读权限 |
| 声明可以编译，但显示为未知 | 核对遥测类型、选项值、数值范围及是否已经上报。不要把缺测强制转换为 false 或 0 |
| 能看不能改 | 检查在线状态、设备控制资格、清单与当前授权的 `write` 交集 |
| React 页面缺少样式 | 检查是否导入 `@cubee-slide/cubee-ui/styles.css`，以及构建工具是否保留 CSS |
| 升级后旧包行为 | 未声明 `settings` 的旧包沿用宿主默认设置。只认识 `mount` 的旧宿主忽略新增导出 |

组件库版本、设置声明版本和产品版本独立管理。`@cubee-slide/cubee-ui@1.0.1` 提供 v1 声明。若要在独立页面下发真实命令，请阅读 [控制台 SDK 使用指南](https://github.com/cubeeAi/cubee-console-sdk#readme)。

### 编辑状态与主题

滑杆在设备忙碌时保留草稿，只有点击应用才提交。设备上报值、范围或步长发生变化时会重新读取实际值。宿主需要按设备、会话和授权范围设置 React key，身份改变时弃用旧草稿。选择弹窗在禁用时关闭，联网后需要重新点击。

给独立控制台的根节点加上 data-cui-theme="dark" 可启用深色。默认浅色，主题变量可以在自己的根节点覆盖。触控行默认至少 56px，卡片圆角 24px，内容间距 16px，正文字号 17px。

### React 产品页

`@cubee-slide/cubee-ui/console` 为可选入口，需要安装 React、React DOM、react-router-dom 7.18.4 和 `@cubee-slide/cubee-console-sdk@2.0.0`。路由、状态和提示按每次挂载隔离。属性操作经过 SDK 权限检查和设备回执确认。

```tsx
import "@cubee-slide/cubee-ui/styles.css";
import { mountProduct } from "@cubee-slide/cubee-ui/console";
export const mount = mountProduct(({device}) => <h2>{device.name}</h2>);
```

产品内路径由 `path` 提供，`systemRoutes` 中的路径交由宿主校验和打开。设置、分享和刷新等操作分别申请 `system.openSettings`、`system.navigate` 和 `device.refresh` 能力。
