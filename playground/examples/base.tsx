import { useState } from "react";
import { Icon, Button, TextField, NumberField, PasswordField, TimeField, TimeRangeField,
  BottomActions, StatusView, Toast, ToastProvider, useToast, Dialog, BottomSheet, ConfirmDialog,
  Header, SettingsPage, SettingsGroup, NavigationRow, OptionRow, SettingRow, InformationRow,
  DeviceSettingsButton, ProductImage, DeviceIdentityCard, WifiSignal, NumberWheel } from "@cubee-slide/cubee-ui/react";

/** 两枚灯具图标分别演示独立朗读和纯装饰。已有“台灯”文字时省略 label，以免读屏重复。 */
export function IconExample() {
  return <>
    <Icon name="lamp" size={32} label="阅读灯"/>
    <span><Icon name="lamp" size={16}/>台灯</span>
  </>;
}

/** ActionButton 是图册中的主要操作样式，代码导入 Button。点击后用短暂延迟模拟保存，等待期间按钮锁定，结束后显示结果。 */
export function ActionButtonExample() {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  async function save() {
    setSaving(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }
  return <Button loading={saving} onClick={save}>
    {saving ? "正在保存" : saved ? "已保存" : "保存修改"}
  </Button>;
}

/** 用文字按钮切换本地预览。再次点击恢复原状。图标旁已有操作文案，单独使用图标时请给 Button 加 aria-label。 */
export function ButtonExample() {
  const [visible, setVisible] = useState(false);
  return <>
    <Button variant="text" icon={<Icon name="lamp"/>}
      onClick={() => setVisible(!visible)}>
      {visible ? "收起预览" : "预览灯光"}
    </Button>
    {visible && <p>阅读灯 · 暖白</p>}
  </>;
}

/** 输入时从原生事件读取文本。清空或只输入空格会显示错误，保留原始草稿方便继续编辑。 */
export function TextFieldExample() {
  const [name, setName] = useState("书桌灯");
  return <TextField label="设备名称" value={name}
    placeholder="例如卧室灯" maxLength={20} required
    error={name.trim() ? undefined : "请输入设备名称"}
    onChange={event => setName(event.currentTarget.value)}/>;
}

/** 登录表单保留浏览器自动填充。点击眼睛可以核对内容，失焦时只记录是否为空，避免把密码展示到其他位置。 */
export function PasswordFieldExample() {
  const [empty, setEmpty] = useState(false);
  return <PasswordField label="登录密码" required
    name="password" autoComplete="current-password"
    onBlur={event => setEmpty(!event.currentTarget.value)}
    onChange={() => setEmpty(false)}
    error={empty ? "请填写密码" : undefined}/>;
}

/** 输入框允许暂时清空，所以草稿用字符串保存。试填 105 或 3，离开输入框时按范围和步长检查，再决定能否提交。 */
export function NumberFieldExample() {
  const [draft, setDraft] = useState("60");
  const [error, setError] = useState("");
  return <NumberField label="亮度" unit="%" value={draft}
    min={0} max={100} step={5} required error={error}
    onChange={e => setDraft(e.currentTarget.value)}
    onBlur={e => setError(e.currentTarget.validity.valid
      ? "" : "请填 0 到 100 之间的 5 的倍数")}/>;
}

/** 选择设备当地的关灯时刻。下方直接回显表单字符串，不经 Date 转换，清空后显示“未设置”。 */
export function TimeFieldExample() {
  const [time, setTime] = useState("22:30");
  return <>
    <TimeField label="关灯时间" value={time} step={60}
      onChange={e => setTime(e.currentTarget.value)}/>
    <output>{time || "未设置"}</output>
  </>;
}

/** 修改任一端都会收到完整的起止时刻。本例允许跨夜，结束早于开始时标记为次日，缺少任一端时提示补全。 */
export function TimeRangeFieldExample() {
  const [times, setTimes] = useState<[string, string]>(["22:00", "07:00"]);
  const [start, end] = times;
  return <TimeRangeField label={start && end && end < start
    ? "静音时段（次日结束）" : "静音时段"}
    value={times} onChange={setTimes}
    error={start && end ? undefined : "请补全开始和结束时间"}/>;
}

/** 在表单中把取消和保存并排放到正文之后。保存更新摘要，取消恢复上一次保存的名称。 */
export function BottomActionsExample() {
  const [name, setName] = useState("书桌灯");
  const [draft, setDraft] = useState(name);
  return <>
    <TextField label={name} value={draft}
      onChange={e => setDraft(e.currentTarget.value)}/>
    <BottomActions>
      <Button variant="secondary" onClick={() => setDraft(name)}>取消</Button>
      <Button disabled={!draft.trim()} onClick={() => setName(draft.trim())}>保存</Button>
    </BottomActions>
  </>;
}

/** 初始模拟读取失败。点击重试后用本地数据演示恢复。实际请求应在成功后更新数据，失败时保留重试入口。 */
export function StatusViewExample() {
  const [ready, setReady] = useState(false);
  return ready ? <InformationRow label="型号" value="CB-LGT-001"/>
    : <StatusView status="error" onRetry={() => setReady(true)}>
        读取型号失败，请检查网络。
      </StatusView>;
}

/** 手动管理单条提示时，收到 dismiss 后卸载 Toast。点击关闭或等计时结束都能再次触发。需要队列时使用 ToastProvider。 */
export function ToastExample() {
  const [shown, setShown] = useState(false);
  return <>
    <Button onClick={() => setShown(true)}>显示提示</Button>
    {shown && <Toast item={{title:"已保存", tone:"success"}}
      dismiss={() => setShown(false)}/>}
  </>;
}

/** 在页面外层放一次提供器，子组件用 useToast() 取得 pushToast(文案, 语气)。默认 success，错误优先于警告和普通提示。 */
export function ToastProviderExample() {
  function Save() {
    const {pushToast} = useToast();
    return <Button onClick={() => pushToast("修改已保存", "success")}>
      模拟保存
    </Button>;
  }
  return <ToastProvider><Save/></ToastProvider>;
}

/** 点击“查看说明”打开弹窗，用按钮或 Escape 关闭。显隐状态由父组件维护，关闭后焦点回到触发按钮。 */
export function DialogExample() {
  const [open, setOpen] = useState(false);
  return <Dialog title="关于自动调光" open={open}
    trigger={<Button>查看说明</Button>} onOpenChange={setOpen}>
    <p>根据环境光调整灯光亮度。</p>
    <Button onClick={() => setOpen(false)}>知道了</Button>
  </Dialog>;
}

/** 点击按钮展开两种模式，点选一行后同时更新摘要并收起面板。点击遮罩退出时保留上次选择。 */
export function BottomSheetExample() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("阅读");
  return <BottomSheet title="模式" open={open} onOpenChange={setOpen}
    trigger={<Button>{mode}</Button>}>
    {["阅读", "夜间"].map(item =>
      <OptionRow key={item} label={item} selected={mode === item}
        onClick={() => { setMode(item); setOpen(false); }}/>)}
  </BottomSheet>;
}

/** 这里只清除本地草稿。取消保留内容，确认后主动关闭。接入异步操作时等待期间传 loading，失败时传 error 并保持打开。 */
export function ConfirmDialogExample() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("工作日计划");
  return <ConfirmDialog title="放弃编辑？" description="未保存的内容会丢失。"
    open={open} onOpenChange={setOpen} danger confirmLabel="放弃"
    trigger={<Button disabled={!draft}>{draft || "草稿已清除"}</Button>}
    onConfirm={() => { setDraft(""); setOpen(false); }}/>;
}

/** 标题居中，返回键回到设备详情，右侧按钮切换帮助文字。接入路由时把本地状态替换为对应页面的返回操作。 */
export function HeaderExample() {
  const [settings, setSettings] = useState(true);
  const [help, setHelp] = useState(false);
  if (!settings) return <Button onClick={() => setSettings(true)}>设备详情 · 打开设置</Button>;
  return <>
    <Header title="设置" backLabel="设备" onBack={() => setSettings(false)}
      headerActions={<Button variant="text" onClick={() => setHelp(!help)}>帮助</Button>}/>
    {help && <p>点击左上角可返回设备详情。</p>}
  </>;
}

/** 在正文顶部向下拉动并松手，模拟刷新时间。返回和底部完成按钮共用离开逻辑，底栏无需再套 BottomActions。 */
export function SettingsPageExample() {
  const [open, setOpen] = useState(true);
  const [time, setTime] = useState("尚未刷新");
  if (!open) return <Button onClick={() => setOpen(true)}>查看状态</Button>;
  return <SettingsPage title="状态" onBack={() => setOpen(false)}
    onRefresh={async () => setTime(new Date().toLocaleTimeString())}
    bottomActions={<Button onClick={() => setOpen(false)}>完成</Button>}>
    <InformationRow label="最近刷新" value={time}/>
  </SettingsPage>;
}

/** 把同一设备的型号和固件号放到同一张卡片。缺少版本时保留该行，便于区分未同步和没有这个字段。 */
export function SettingsGroupExample() {
  return <SettingsGroup title="设备信息">
    <InformationRow label="型号" value="CB-LGT-001"/>
    <InformationRow label="固件版本" value={null}/>
  </SettingsGroup>;
}

/** 点整行进入详情，点返回重新显示入口。说明文字可展示型号，让用户进入前就能识别设备。 */
export function NavigationRowExample() {
  const [detail, setDetail] = useState(false);
  return detail
    ? <Header title="设备信息" onBack={() => setDetail(false)}/>
    : <NavigationRow label="设备信息" description="CB-LGT-001"
        onClick={() => setDetail(true)}/>;
}

/** 两行共用一个模式值，任意时刻只给当前模式显示对勾。用闭包传回具体模式，点击事件本身不含选项标识。 */
export function OptionRowExample() {
  const [mode, setMode] = useState("阅读");
  return <SettingsGroup title="灯光模式">
    {["阅读", "夜间"].map(item =>
      <OptionRow key={item} label={item} selected={mode === item}
        onClick={() => setMode(item)}/>)}
  </SettingsGroup>;
}

/** 行尾展示本地偏好，点击整行切换。需要独立可操作的行尾按钮时，用 InformationRow 的 action，避免按钮嵌套。 */
export function SettingRowExample() {
  const [compact, setCompact] = useState(false);
  return <SettingRow label="显示方式" description="仅影响本页"
    trailing={compact ? "紧凑" : "宽松"} onClick={() => setCompact(!compact)}/>;
}

/** 把设置图标放在详情页，点击后由页面决定显示哪组设置。示例用本地状态演示进入与返回。 */
export function DeviceSettingsButtonExample() {
  const [open, setOpen] = useState(false);
  return open ? <Header title="设备设置" onBack={() => setOpen(false)}/>
    : <DeviceSettingsButton onClick={() => setOpen(true)}/>;
}

/** 示例用一张内嵌图片演示正常加载，点击按钮切换到无效图片以检查回退。接入产品时使用宿主提供的图片地址。 */
export function ProductImageExample() {
  const src = "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="gold"/></svg>'
  );
  const [broken, setBroken] = useState(false);
  const [failed, setFailed] = useState(false);
  return <>
    <ProductImage src={broken ? "data:image/png;base64,AA==" : src} alt="台灯" width={48}
      onError={() => setFailed(true)} fallback={<Icon name="lamp" label="台灯"/>}/>
    <Button disabled={broken} onClick={() => setBroken(true)}>模拟加载失败</Button>
    {failed && <span>已使用默认图标</span>}
  </>;
}

/** 一张卡片同时区分用户起的设备名和厂商型号。把 online 改为 false 或省略，分别查看离线和未同步状态。 */
export function DeviceIdentityCardExample() {
  return <DeviceIdentityCard name="书桌灯" product="阅读台灯 L1"
    image={<Icon name="lamp"/>} online/>;
}

/** 两个读数都来自最近一次上报。第二个明确断连，即使保留上次信号也显示“未连接”。 */
export function WifiSignalExample() {
  return <>
    <WifiSignal rssi={-63} showValue/>
    <WifiSignal rssi={-63} connected={false} showValue/>
  </>;
}

/** 用滚轮选择音量草稿。滚动、点选或按方向键后更新读数，只有点应用才把草稿保存到本地。 */
export function NumberWheelExample() {
  const [draft, setDraft] = useState(40);
  const [volume, setVolume] = useState(draft);
  return <>
    <NumberWheel label="音量" values={[0, 20, 40, 60, 80, 100]}
      value={draft} onChange={setDraft} format={n => n + "%"}/>
    <Button onClick={() => setVolume(draft)}>应用（当前 {volume}%）</Button>
  </>;
}
