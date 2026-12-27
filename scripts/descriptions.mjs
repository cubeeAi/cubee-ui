// 类型和必填标记由 props.mjs 从公开声明读取。仅在行为相同时共用说明。
const form = {
  name:"提交表单使用的字段名，例如 deviceName。与可见的 label 分开设置。",
  id:"原生输入框的唯一标识，用来关联标签和错误信息。省略时自动生成。",
  value:"受控文本。初始为空请传空字符串，并在 onChange 中同步保存输入。",
  defaultValue:"非受控输入框的初始文本。需要从外部重置或回填时使用 value，两者不要同时传。",
  placeholder:"空白时显示的输入示例。始终用 label 说明字段含义。",
  autoComplete:"浏览器自动填充提示。按用途指定，例如 current-password 表示登录密码。",
  required:"启用浏览器表单必填校验。业务错误仍需通过 error 提示。",
  readOnly:"保留焦点和文本选择，阻止编辑。与 disabled 不同，只读字段仍参与表单提交。",
  disabled:"阻止输入和聚焦，该字段不参与原生表单提交。",
  className:"附加到原生 input 的类名。外层标签和提示区不受此类名影响。",
  style:"原生 input 的行内样式，如 {textAlign:'right'}。",
  onClick:"点击输入框时收到 React 鼠标事件，可通过 event.currentTarget 访问输入元素。",
  onBlur:"输入框失焦时触发。可读取 event.currentTarget.validity 检查原生约束，再设置 error。",
  onChange:"每次编辑时收到 React 输入事件。从 event.currentTarget.value 读取字符串，清空时为空字符串。",
  error:"校验失败的具体原因。传入后输入框会关联提示并标记 aria-invalid，修正后请清空。",
  hint:"标签旁的短提示，例如“仅机主可修改”。只读且未传时显示“只读”。",
  maxLength:"原生输入框允许的最大文本长度，按 UTF-16 代码单元计。"
};
const button = {
  name:"原生按钮的表单字段名。作为提交按钮时与 value 一起发送。",
  value:"原生按钮的表单值。可见文字由 children 或行的 label 提供。",
  onClick:"鼠标点击或键盘激活按钮时收到 React 鼠标事件。通过 event.currentTarget 获取按钮，禁用时不触发。"
};
const row = {
  ...button,
  name:"透传给行按钮的 name。行固定为普通按钮，点击不会主动提交表单。",
  value:"原生按钮的 value，可从 event.currentTarget.value 读取。不会改变行标题或选中状态。",
  description:"主标题下方的第二行说明，如当前型号或操作后果。省略时只显示主标题。"
};
const overlay = {
  title:"面板顶部标题，也作为对话框的无障碍名称。应明确所操作的对象。",
  container:"指定弹层挂载的 HTML 元素。默认找最近的 data-cui-theme 容器，再使用父元素。",
  children:"面板正文与操作按钮。自定义按钮完成操作后需自行更新 open。",
  loading:"等待时锁住关闭按钮、遮罩、Escape 和系统返回。自定义正文里的操作仍应单独禁用。",
  onOpenChange:"点击触发器时请求 true，关闭按钮、Escape 或已接入的系统返回请求 false。把参数写回 open。点遮罩不会关闭。"
};
const page = {
  title:"导航栏中间的页面名，省略时保留左右操作区的对齐位置。",
  children:"正文滚动区内的内容。可直接组合 SettingsGroup、状态提示和自定义内容。",
  onBack:"提供后显示左侧返回键，点击时调用。请由路由或父组件决定回到哪一页。"
};
const data = {
  telemetry:"当前会话已授权的属性快照，键是物模型属性标识，如 {rssi:-63}。不要把未授权数据交给页面。",
  read:"允许读取的属性标识数组，来自产品声明和用户权限的交集，如 ['model','sn']。",
  online:"当前设备是否在线。离线时网络行显示“设备离线”，其他读数可保留上一次有效上报。"
};
const device = {
  device:"由 mountProduct 注入的 DetailProps.device，包含本次会话的 deviceId、telemetry、online 和 access。请使用当前快照。"
};
const choice = {
  options:"按显示顺序传 {value, label}。value 是唯一字符串或数字标识（类型 T），label 给用户看。单项 disabled 可禁选。",
  value:"受控的选项标识，按类型和值匹配 options 中的 value。null 表示尚未选定，省略时由组件管理。",
  defaultValue:"非受控首次渲染时的选项标识。传 value 后此项不再控制选择。",
  target:"正在申请的选项标识。配合 editing 或等待状态展示目标，当前选项仍由 value 决定。",
  onChange:"选中其他可用项时回传该项的 value。重复选中不触发，受控使用时由调用方更新 value。"
};
const menu = {
  ...choice,
  open:"控制菜单是否展开。省略时由组件维护，传入时请配合 onOpenChange。",
  defaultOpen:"非受控菜单首次是否展开，默认收起。之后切换请改用 open。",
  onOpenChange:"点触发器请求展开或收起。选项点击、Escape 或外部点击会请求 false，与选中值变化分开通知。"
};
const adjust = {
  value:"当前数值，决定下一次加减的起点。null、非有限数或超出上下限时不能继续调整。",
  onChange:"点击加减按钮回传当前值加减一个 step 后的新数值。下一步超出范围时对应按钮禁用。"
};
const picker = {
  open:"省略时直接嵌入页面。传布尔值时使用受控底部面板，请在外层提供打开入口。",
  onOpenChange:"确认后或请求关闭时传 false，调用方据此收起面板。打开面板由外部设置 open 为 true。",
  onCancel:"通过关闭按钮、遮罩或返回退出时调用，不提交新值。内嵌时提供此回调才显示关闭按钮。"
};
const dates = {
  today:"设备时区的今天，格式 YYYY-MM-DD。省略时按浏览器本地日期计算，跨时区使用时请显式传入。",
  min:"允许选择的最早自然日（含当天），如 2026-12-01。使用 YYYY-MM-DD，不含时间和时区。",
  max:"允许选择的最晚自然日（含当天）。例如历史记录场景可设为设备当地的今天。",
  records:"需要标记的日期数组，如 ['2026-12-12']。标记只提示有记录，无标记的日期仍可选。",
  recordLabel:"解释日期标记的文字，默认“有记录”，可改成“有录像”等业务含义。",
  loadingLabel:"正在读取日期标记时的提示，默认“正在读取日期…”。"
};
const progress = {
  status:"默认 active 表示处理中，error 标记失败，success 明确标记完成。百分比到 100 不会自动改状态。",
  value:"当前阶段百分比，按 0 到 100 传值，四舍五入并限制到此范围。缺失或 null 表示进度未知。",
  action:"额外的操作节点，如取消或继续按钮。绑定事件、校验是否允许操作均由调用方负责。"
};
const steps = {
  ...progress,
  items:"按执行先后传入步骤，每项提供 label 和可选的 icon。已完成步骤会显示对勾。",
  current:"当前步骤的数组下标，从 0 开始。进行中时此前步骤标为完成，越界时不高亮，success 标记全部完成。"
};
const message = {
  status:"默认 info。可用 success、warning、error、neutral 表达结果，offline 表示离线，loading 显示等待图标。",
  icon:"替换默认状态图标。图标仅作装饰，请把关键含义也写到正文中。"
};
const ota = {
  status:"使用升级任务实际阶段。accepted 表示设备已接受，confirming 仍在等待版本，只有 success 表示成功。部分成功、失败、超时和回滚需分别传入。",
  modules:"每个模块传唯一 id 和 label。用 currentVersion、targetVersion 表示版本，status、statusLabel、progress 描述该模块的独立阶段、提示和百分比。",
  title:"模块列表标题。通常默认为“固件更新”，成功时默认为“当前版本”。",
  onComplete:"仅当任务为 success 且提供此函数才显示完成按钮。用户点按钮时调用，用于返回或退出结果页，不会在任务完成时自动触发。"
};
// 没有顶层回调的组件也要说明操作归属，尤其是带插槽、菜单项和宿主导航的组件。
export const interactions = {
  ActionToolbar:"工具栏没有统一的点击回调。在 actions 每一项的 onClick 中处理该动作，并由父组件更新 active、loading 或 error。",
  InformationRow:"整行只读。需要复制时把 onClick 绑在 action 中的按钮上，并在缺测时移除操作。",
  SettingsGroup:"分组不接收点击事件。把导航、开关等回调分别交给 children 中的设置行。",
  BottomActions:"容器不自动保存或取消。请在子按钮上提供 onClick，或通过表单的 onSubmit 处理提交。",
  ToastProvider:"在子组件中调用 useToast().pushToast(title, tone) 显示消息。提供器管理计时和关闭，不对外发送关闭事件。",
  DeviceDeleteRow:"点击后由组件请求宿主打开删除确认，失败时显示轻提示。没有删除成功回调，不能把打开确认页当成已删除。",
  DeviceSharingSettingsGroup:"分享和移除操作由内部调用宿主导航。组件不提供授权结果回调，返回时应以宿主更新的权限为准。",
  DeviceIdentityCard:"卡片只展示传入的摘要，没有整卡点击事件。进入设置请另外放置 DeviceSettingsButton。",
  ConsoleDeviceIdentityCard:"卡片根据 device 重新渲染，不单独订阅设备事件。更新由 mountProduct 提供的详情页负责。",
  WifiInformationRow:"只根据快照决定是否显示和如何显示。没有网络变更回调，请在外层接收上报后更新 telemetry。",
  WifiSignal:"只渲染当前读数，不监听网络。收到新的信号强度或断连事件后更新 rssi、online 和 connected。",
  Icon:"图标没有点击事件。需要操作时请放进 Button 的 icon 槽，并在按钮上绑定 onClick。",
  BatteryStatus:"不产生低电量或充满事件。收到设备上报后由父组件同步更新 value 和 status。",
  ProgressBar:"进度变化不会触发完成事件。用 status 指示结果，取消等交互由 action 中的按钮处理。",
  Steps:"步骤只展示流程，不能点击跳转。由外部任务推进 current，附加操作放在 action 中。",
  InlineNotice:"提示不会计时消失，也没有关闭事件。问题解决后由外层移除，或在正文中放置操作按钮。",
  StatusBadge:"仅用于行内标记。改变 status 和文字即可更新，点击行为应交给所在行或按钮。",
  Skeleton:"没有加载完成事件。由数据请求的状态决定何时用实际内容替换占位。",
  Metric:"只展示上报值，不计算告警或触发阈值事件。数据到达后更新 value 即可。",
  AccessRow:"只反映授权核实结果。没有授权或撤权回调，权限变更应由宿主处理。",
  EventTimeline:"不会自动获取新记录或发出行点击事件。收到新数据时按展示顺序更新 items。",
  OtaProgressRing:"进度环没有完成事件。达到 100% 只表示阶段进度已满，任务结果应从设备获取。",
  OtaStatus:"组件不发起升级，也不触发状态变更回调。由任务上报驱动 status 和 value。",
  OtaModuleRow:"单行只展示模块信息。统一的更新和重试操作请交给 OtaUpdateCard 的 onConfirm。"
};

export const descriptions = {
  LivePlayer: {
    containerRef:"播放器根节点，和 useLiveFullscreen 共用同一个引用。",
    view:"当前播放器的全屏状态和切换方法。",
    scene:"卡片提供快捷预览，详情展示完整工具。",
    state:"媒体状态，播放中传 playing，其他状态保留操作提示。",
    children:"持续挂载的媒体表面、封面和状态提示。",
    header:"卡片的设备摘要与进入按钮。",
    actions:"详情全屏时使用的操作按钮组。",
    notice:"全屏或卡片内的音频状态提示。",
    audio:"收听状态、权限和设备麦克风能力。",
    onListen:"请求切换收听，省略时隐藏声音按钮。",
    onPause:"可暂停时传入，用于暂停当前观看。",
    onResume:"暂停后继续播放，未传入且不可暂停时禁用。",
    quality:"详情可用的真实画质档位、当前值、锁定状态及切换回调。"
  },
  common: {
    label:"用户可读的名称，也用于识别操作对象。例如用“卧室亮度”区分同页多个控件。",
    title:"当前区域的标题，用简短文字说明下方内容或要执行的操作。",
    description:"补充说明，可放当前读数、限制条件或下一步提示。省略时不添加这段说明。",
    icon:"与标题或动作一起展示的图标节点，例如 <Icon name=\"lamp\"/>。不要只用图标传达关键信息。",
    className:"追加的 CSS 类名，保留组件原有样式，可用于调整局部布局和间距。",
    style:"React 行内样式对象，例如 {marginTop:12}。属性名使用驼峰写法。",
    "aria-label":"为原生元素提供读屏名称。纯图标按钮必须说明动作，例如“打开设置”。",
    disabled:"为 true 时阻止当前控件的用户操作，保留现有内容。恢复使用时由调用方解除。",
    readOnly:"仅供查看，阻止用户修改。外部传入的新值仍会更新展示。",
    defaultValue:"未传 value 时使用的初始值，只在挂载时读取。后续要从外部更新请用受控 value。",
    status:"idle 空闲，editing 编辑，confirmed 已确认，error 失败。以下状态会锁定操作，包括 loading 读取、submitting 发送、pending 等待确认、syncing 同步、offline 离线、denied 无权、timeout 超时和 stale 数据过期。",
    error:"展示具体的失败或校验原因。修复后清空，错误文字本身不负责禁止下一次操作。",
    target:"本次请求的目标值。编辑或等待时与当前上报值区分，收到确认后更新 value 并清空目标。",
    min:"允许的最小值，包含边界。按与 value 一致的单位填写，需小于 max。",
    max:"允许的最大值，包含边界。请使用设备或业务实际支持的上限。",
    step:"每次调整的增量，默认 1，必须为正数。支持小数，如温度每次调整 0.5。",
    unit:"追加在读数后的单位，如 % 或 ℃。仅用于显示，不参与计算或换算。",
    format:"接收原始数值并返回展示字符串，默认直接转为文本。单位另由 unit 添加，格式化不改变提交值。",
    tone:"读数的语义色，默认 info。按业务规则选择 success、warning、error 或 neutral，组件不判断告警阈值。",
    open:"面板当前是否显示。由父组件保存这个布尔值，并响应 onOpenChange。",
    trigger:"打开面板的单个可聚焦元素，如 Button。需要能接收事件和 ref。省略时由外部改变 open。",
    confirmLabel:"确认按钮的可见文案。建议写出结果，如“应用范围”或“保存设置”。",
    cancelLabel:"退出而不提交的按钮文字，默认“取消”。",
    backLabel:"导航栏左侧返回文字，默认“返回”。建议使用上一级的简短页面名。",
    backAriaLabel:"返回键的读屏名称。可写“返回设备详情”，不改变可见文字。",
    headerActions:"导航栏右侧操作区，传入带点击处理的按钮或图标按钮。",
    bottomActions:"正文滚动区域外的底部操作。直接传按钮，页面已包含 BottomActions。",
    contentClassName:"加在滚动容器内部正文上的类名，可单独设置内容宽度和间距。",
    onRefresh:"在滚动区顶部单指向下拉至少 64px 并松手时调用。返回刷新 Promise，等待时不重复触发，拒绝后显示失败提示。",
    sessionKey:"代表当前设备或会话的稳定标识。切换时更换该值以清除旧草稿，普通重渲染应保持不变。",
    infoSummary:"“设备信息”入口下方的简短摘要，如型号或序列号。只有入口可用时才会显示。",
    renderField:"按字段定制内容。接收字段声明和默认控件，返回要显示的节点。只改指定项，其他项返回原控件并保留权限限制。",
    values:"按滚动顺序提供不重复的数字数组，例如 [0,15,30,45]。当前值应在数组中。",
    onOpenChange:"请求改变显示状态时回传布尔值。用父组件的 setOpen 接收，false 表示关闭。"
  },
  Icon:{
    name:"从本页图标列表选择标识，例如 lamp 或 sun-medium。点击图标可复制对应 JSX。",
    size:"图标的宽高，单位为像素，默认 24。",
    label:"独立图标的读屏名称。省略时作为装饰隐藏，适用于旁边已有描述文本的场景。"
  },
  Button:{...button,
    children:"按钮上显示的内容。只有图标时可省略，同时设置 aria-label。",
    type:"默认 button，避免误提交。需要触发表单提交或重置时可传 submit 或 reset。",
    variant:"默认 primary 用于主要操作。次要操作用 secondary 或 outline，轻量操作用 text，危险操作用 danger。",
    loading:"等待时用进度图标替换 icon，保留文案并阻止重复点击。异步操作结束后由外部恢复。"
  },
  SettingRow:{...row,
    trailing:"尾部摘要节点。省略时普通行显示进入箭头，传 null 则留空。不要在整行按钮中嵌套按钮。",
    danger:"高亮删除等危险操作并隐藏默认箭头。需要二次确认时请在 onClick 中打开确认框。"
  },
  NavigationRow:row,
  OptionRow:{...row,selected:"当前项是否被选中。true 时标记按下状态并显示对勾。由选中值比较得到，点击不会自行改变。"},
  InformationRow:{
    label:"只读字段名，例如序列号。与右侧的字段值分开传入。",
    value:"可直接显示的文本或节点。null 或 undefined 显示“尚未同步”，布尔数据请先转成可读文字。",
    missing:"控制缺测样式，默认按 value 是否为空判断。自定义占位文案时可显式设为 true。",
    action:"值旁的独立操作节点，如复制按钮。请自行绑定事件，并在无有效数据时省略。"
  },
  TextField:{...form,
    type:"原生 input 类型，默认 text。可传 email、tel 等类型以使用相应键盘和表单校验。",
    min:"使用 number、date 等输入类型时的最小值。普通文本的最小长度请用原生 minLength。",
    max:"数值、日期等输入类型允许的上限，文本长度上限请用 maxLength。",
    step:"原生数值或时间类输入允许的间隔，单位取决于 type，普通文本无需设置。",
    suffix:"输入框右侧的附加节点，例如单位或清空按钮。不会写入字段值。"
  },
  PasswordField:form,
  NumberField:{...form,
    value:"输入框的受控草稿。可存字符串以保留清空状态，通过原生校验后再转成数值。",
    onChange:"编辑时收到输入事件。value 是字符串，valueAsNumber 是数值，字段为空时后者为 NaN。"
  },
  TimeField:{...form,
    value:"设备当地时刻字符串，例如 22:30 或 22:30:15。空字符串表示未设置，不会自动换算时区。",
    min:"最早允许的当地时刻，如 08:00。由浏览器进行原生时间校验。",
    max:"最晚允许的当地时刻，如 22:00。跨日规则请按产品需求另行校验。",
    step:"原生时间输入的间隔，单位为秒，默认 60。需要输入秒时可设为 1。",
    onChange:"编辑时收到输入事件。从 event.currentTarget.value 取当地时刻字符串或空字符串。"
  },
  TimeRangeField:{
    value:"按 [开始时刻, 结束时刻] 传两个当地时间字符串。未填写的一端用空字符串，跨日由业务判断。",
    onChange:"任一端编辑就传回完整的两个时刻，保留另一端原值。把数组写回 value，再决定是否提示错误。"
  },
  Dialog:overlay,
  BottomSheet:{...overlay,onOpenChange:"点触发器请求 true。关闭按钮、遮罩、Escape 或系统返回请求 false。等待期间关闭请求会被拦截。"},
  ConfirmDialog:{...overlay,
    description:"必填的操作后果说明。明确哪些数据会受影响，以及能否撤销。",
    danger:"确认按钮使用危险样式。只改变外观，权限检查和操作仍由调用方执行。",
    confirmDisabled:"只锁定确认按钮，用户仍可取消。适用于未完成核对或校验未通过的情况。",
    onConfirm:"点击确认时调用，不携带参数，也不自动关窗。执行期间设置 loading，成功后关闭，失败时保留弹窗并传 error。"
  },
  Header:page,
  SettingsPage:{...page,scrollRef:"正文滚动 div 的 React 引用。用 ref.current 读取 scrollTop 或在返回时恢复滚动位置。"},
  SettingsGroup:{children:"同一张卡片内的行节点，按传入顺序展示。先过滤不可见项，避免留下空标题。",className:"加在组内卡片上的类名，不影响标题。"},
  BottomActions:{children:"按排列顺序传入操作按钮。容器只负责布局和底部留白，事件绑定在各自的按钮上。"},
  StatusView:{
    children:"当前状态的可读解释，如“设备离线，请检查电源”。等待和错误时也请传具体文字。",
    status:"默认 empty。加载用 loading，同步用 syncing，离线用 offline，无权用 denied，失败用 error。",
    action:"在提示和重试入口之后追加的自定义节点，例如返回列表按钮。",
    onRetry:"传入后显示重试按钮。点击时无参调用，请重新请求数据并更新状态，等待期间可移除此回调。"
  },
  ToastProvider:{children:"需要调用 useToast 的 React 子树。队列只保留当前提示和一条优先级较低的候选，提供器外调用会抛错。"},
  Toast:{
    item:"单条提示对象。title 是正文，tone 为 success、info、warning 或 error。前两种显示 3.2 秒，后两种显示 5 秒。",
    container:"提示优先挂在打开的模态框或全屏元素内，否则使用此 HTML 元素，未传时使用 document.body。",
    dismiss:"到时、点击关闭或在提示内按 Escape 时回传当前 item，请移除对应提示。鼠标悬停或内部聚焦时暂停计时。"
  },
  DeviceSettingsButton:{
    onClick:"激活右上角设置按钮时无参调用。请在这里进入设备设置页，组件不管理路由。",
    icon:"替换默认的竖向省略号图标。按钮仍使用“打开设备设置”作为读屏名称。"
  },
  ProductImage:{
    src:"宿主提供的图片地址。缺少地址或该地址加载失败时显示回退内容，换新地址后尝试加载新图。",
    alt:"图片的替代文字。若相邻位置已展示产品名，可传空字符串避免重复朗读。",
    width:"图片宽度，通常填像素数。与 height 配合可在资源抵达前预留位置。",
    height:"图片高度，通常填像素数。回退节点的尺寸由调用方单独设置。",
    loading:"原生图片加载策略。lazy 可延迟加载屏幕外的图片，eager 用于需要立即显示的图片。",
    fallback:"地址缺失或加载失败时替换 img 的节点。省略时使用芯片图标。",
    onLoad:"图片加载成功后收到 React 图片事件，可从 currentTarget.naturalWidth 读取原始宽度。",
    onError:"加载失败后组件先记录失败地址，再把图片事件传给回调。没有 src 时直接显示回退内容，不触发加载事件。",
    onClick:"点击已渲染的 img 时收到鼠标事件。回退节点不继承此事件，若整张图片可操作请使用外层按钮。"
  },
  DeviceIdentityCard:{
    name:"设备显示名，通常是用户自定义名称，如“书桌灯”。",
    product:"名称下方的产品名或型号，如“阅读台灯 L1”。",
    image:"头像区的 React 节点。可传 ProductImage 或图标，不能直接用 URL 代替图片元素。",
    online:"true 显示在线，false 显示离线，未传显示尚未同步。不要把未知状态转成 false。"
  },
  ConsoleDeviceIdentityCard:{...device,
    product:"覆盖卡片上的型号文字。省略时依次使用设备 model、productKey 或“未知型号”。",
    fallback:"没有 productIcon 或图片加载失败时的占位节点，默认芯片图标。",
    ProductImage:"负责展示设备图片的组件类型，可传 DetailProps.ProductImage。这里传组件本身，无需创建 JSX 元素。"
  },
  WifiSignal:{
    rssi:"信号强度，单位 dBm，接受 -127 至 0 的数值或数字字符串。-55、-65、-75、-85 为五档分界，无效值按未上报处理。",
    online:"默认 true。设备离线时优先显示未连接，忽略上次信号对应的强度等级。",
    connected:"明确的布尔 false 表示 Wi-Fi 断开。缺少该字段时按在线状态和信号读数展示。",
    size:"信号图标的宽高，单位为像素，默认 18。",
    showValue:"默认只显示图标。开启后追加 dBm 数值、未上报或未连接文字。",
    hideUnknown:"开启后隐藏缺少有效读数的信号图标。明确断连仍显示，避免把离线误判为缺测。"
  },
  WifiInformationRow:{...data,
    telemetry:"传已授权的 networkInfo.connectionType、wifiConnected 和 rssi 或 wifiInfo.rssi。明确为 ethernet 时隐藏整行。",
    read:"已授权字段名。缺少读数时也用来判断产品有无 Wi-Fi 能力，调用前须自行按权限过滤快照。"
  },
  DeviceInfoGroups:{...data,
    spec:"用 defineDeviceInfo 生成的分组。info 通过 property 取值，text 展示固定文本，wifi 展示网络信息。无可见行的组会隐藏。",
    renderAction:"仅对可读且有有效值的 info 行调用。参数是属性标识和格式化后的显示字符串（可能含单位），返回行尾操作或 null。"
  },
  SwitchRow:{
    value:"已确认的布尔状态。false 是明确关闭，null 或未传表示尚未同步，此时显示占位且不能切换。",
    onChange:"点击已同步的开关时回传与 value 相反的布尔值。返回 Promise 会锁定到结算，拒绝时提示失败。最终位置仍由外层 value 决定。"
  },
  SelectRow:{
    options:"每项含 label 和唯一的 value，可加 disabled 禁选。value 可以是字符串、数字或布尔值，要与设备上报的类型一致。",
    value:"当前已确认的选项值。未传或匹配不到选项时显示“尚未同步”，可写时仍可展开选择。",
    description:"来自通用设备行的属性。此组件的副标题固定显示当前选项、等待状态或错误，自定义说明不会替换它。",
    onChange:"点击不同的可用项后先收起面板，再回传该项的 value。返回 Promise 时锁住入口，失败后仍显示原来的确认值。"
  },
  SliderRow:{
    value:"设备已确认的读数。缺少读数、值越界或量程无效时仅显示“尚未同步”，不会用最小值代替。",
    target:"量程内的待确认数值。等待时展示目标，editing 时用于恢复草稿，不能用它覆盖设备当前值。",
    commit:"默认 apply，调整后需点击应用。release 在松手或键盘连续调整结束 250 毫秒后提交。取消手势不补发。",
    onConfirm:"按 commit 指定的时机回传一个新数值。相同、越界或不符合步长时不提交。可返回写入 Promise，等待期间锁定，设备确认后再更新 value。"
  },
  NumberWheel:{
    value:"当前选中的实际数字，例如音量 40。按数字在 values 中定位，不使用数组下标。",
    format:"接收每个候选数字，返回该项的可见文字，例如 n => n + '%'。",
    optionLabel:"接收候选数字并返回读屏名称，如“音量 40%”。未提供时读取可见文本。",
    onChange:"滚动越过选中位置、点击或键盘切换时回传候选数字。可能连续调用，适合更新草稿，写设备请另行确认。"
  },
  SettingsFields:{
    groups:"用 visibleGroups(settings, read, pageIds) 取得可见分组。此组件直接渲染传入项，不会代替宿主校验读取权限。",
    telemetry:data.telemetry,
    write:"当前可写的物模型属性标识数组，例如 ['power']。未包含的字段以只读方式呈现，传空数组可整体只读。",
    disabled:"锁定可编辑字段的写入，适合等待宿主确认。声明子页的导航入口需另按可见范围过滤。",
    offline:"离线时保留最近快照并阻止字段写入，滑杆提示最近值。恢复后由宿主刷新数据。",
    onWrite:"字段提交时依次传属性标识和目标值，例如 ('power', true)。返回写入 Promise 以便控件显示等待和错误，确认数据从 telemetry 更新。",
    onPage:"点声明的 page 行时收到完整页面对象。可用 id 导航，用 groups 渲染子页内已授权字段。",
    onProductPage:"点 productPage 行时收到含 pageId 的声明，请匹配已注册的产品页面。省略时不呈现该入口。"
  },
  DeviceSettingsPage:{...page,
    title:"设置首页标题，默认为“设置”。声明子页使用各自的 label。",
    identity:"首页顶部的设备摘要节点，通常放 DeviceIdentityCard。",
    fields:"包含 settings 声明、read 和 write 标识数组、telemetry 快照与 onWrite 回调。页面按 read 过滤分组，省略时只显示自定义内容和其他已配置入口。",
    pages:"产品子页注册表。id 对应声明的 pageId，canOpen 检查访问条件，component 接收 onBack 和 setDirty。未保存时可用 setDirty(true) 开启离开确认。",
    children:"插入声明字段之后、设备信息入口之前的自定义内容。",
    onInfo:"提供后出现“设备信息”行。点击时无参调用，由宿主打开当前设备的详情。",
    management:"页面末尾的管理操作区，例如已完成权限检查的分享和删除入口。",
    subscribeBack:"传入宿主返回订阅函数，接收返回处理器并返回取消订阅函数。处理器返回 true 表示已消费，页面会优先处理弹层或未保存的子页。"
  },
  DeviceDeleteRow:{
    device:"单独使用时传当前 DetailProps.device，嵌在 DeviceSharingSettingsGroup 内可继承。仅已绑定机主且宿主支持导航时显示。",
    loading:"等待确认时展示进度并禁止重复进入。点击正常入口只请求宿主打开 settings/remove 确认页。"
  },
  DeviceSharingSettingsGroup:{...device,
    children:"仅在已绑定机主且支持导航时显示，通常放 DeviceDeleteRow。符合条件的直接分享接收者改由宿主设置页移除设备。",
    removalDisabled:"处理管理操作时同时禁用分享、移除和组内继承状态的删除入口。"
  },
  ConsoleSettingsPage:{...device,
    settings:"由 defineSettings 生成。属性名需与当前设备的物模型一致。SDK 按 canRead 和 canWrite 筛选，离线时锁定写入。",
    pages:"按 pageId 注册 {id, component, canOpen}。可加 required 能力名数组，当前会话满足全部能力且 canOpen 返回 true 才可进入。",
    children:"添加在声明字段之后的产品专属设置。设备信息和管理入口已由宿主能力决定。",
    onBack:page.onBack
  },
  SegmentedControl:{...choice,onChange:"点击或用方向键、Home、End 选中另一可用项时传出该项 value。受控时需更新对应选项标识。"},
  Tabs:{...choice,
    defaultValue:"非受控时初始显示的页签标识。省略时选择第一个可用页签。",
    panel:"渲染函数接收选中的标识，返回该页签的内容。需要让多个面板一直挂载时可自行按 value 控制显隐。",
    onChange:"点击或键盘切换到另一可用页签时收到其 value。传回受控值后 panel 会渲染对应内容。"
  },
  CheckboxRow:{
    value:"控制是否勾选。未提供 value 和 defaultValue 时初始为未选中。",
    indeterminate:"部分选中时传 true，优先于普通对勾显示。每次更新后应按子项重新计算。",
    onChange:"点击回传新的布尔状态。部分选中时总是请求 true，通常表示选中全部子项。"
  },
  FilterChip:{
    value:"此筛选条件是否生效。省略 value 和 defaultValue 时初始为 false，同组条件互不影响。",
    onChange:"每次点击回传切换后的布尔值。true 表示加入筛选，false 表示移除该条件。"
  },
  FilterSheet:{
    variant:"默认 sheet 使用底部弹层。inline 在当前位置展开，仍由 open 控制显隐。",
    groups:"每组传唯一 id、label 和 options 数组。选项使用字符串 value、label 及可选 disabled。默认单选，multiple 为 true 允许多选。",
    value:"上次确认的条件，键是组 id，值为选项标识数组，如 {kind:['motion']}。打开时复制到草稿，重置只清草稿。",
    loading:"确认请求进行中时锁定筛选、重置、提交与面板关闭操作。",
    disabled:"禁用筛选项、重置和提交。保留退出入口，用户仍可放弃选择。",
    confirmLabel:"应用筛选按钮文案，默认“查看结果”。",
    onConfirm:"点击确认回传按组整理的选项数组。空组、失效项和禁选项会被剔除。调用方保存结果并主动关闭。",
    onCancel:"通过面板关闭入口放弃草稿时先调用，随后请求关闭。确认或重置不会触发。",
    onOpenChange:"放弃选择时收到 false。打开和确认成功后的关闭由父组件直接设置 open。"
  },
  SelectionBar:{
    label:"已选数量的完整摘要，例如“已选 2 条”。组件不会根据 count 自动拼接文案。",
    count:"当前已选条数，应为 0 至 total 的整数。为 0 时不能执行批量操作。",
    total:"当前范围的可选总数。正整数且与 count 相等时显示取消全选，无可选项时禁用操作。",
    actions:"批量操作数组，每项需有 label 和无参 onClick，回调从外层读取已选标识。可选 variant、disabled、loading。",
    loading:"整体或任一操作处于 loading 时，暂时禁用全选和所有批量操作。",
    onChange:"点击全选传 true，已全部选中时点击传 false。调用方更新选中列表并重新计算 count 和 label。"
  },
  Stepper:{...adjust,defaultValue:"非受控计数的初值，默认从 min 开始。远程数据尚未上报时显式传 value={null}。"},
  ModeTile:{
    value:"当前模式是否已选中。true 显示选中标记，点击后不会自动切换。",
    onClick:"激活可用模式块时无参调用。通过闭包指定目标模式，按设备确认结果更新选中标记。"
  },
  ModeGrid:{...choice,
    options:"每项传唯一的字符串或数字 value 和 label，可加 icon 与 disabled。未收到有效选中值时不预选第一项。",
    description:"网格底部说明，提供时替代默认目标提示。发生错误时优先显示 error。"
  },
  ActionToolbar:{
    actions:"每项必须提供 label、icon 和无参 onClick。用 active 表示按下状态，disabled 或 loading 锁定单项，variant 为 danger 可强调风险，error 用于说明失败。"
  },
  SelectMenu:{...menu,
    variant:"默认 default 展示标签和选择结果。compact 紧凑布局使用选项图标，保留读屏名称。",
    footer:"选项之后的补充内容，如管理入口。自定义操作需自行绑定点击和关闭逻辑。",
    triggerRef:"展开按钮的 React 引用。用于执行附加操作后将键盘焦点还给触发器。"
  },
  CommandButton:{
    variant:"主操作默认 primary，辅助动作用 secondary，有风险的命令用 danger。",
    shape:"rounded 使用圆角矩形，pill 使用胶囊形。只影响外观。",
    loadingLabel:"等待时替换正常按钮文案，未传时按 status 显示读取、发送、同步或等待提示。",
    onClick:"激活时无参调用一次。请自行发出命令并更新 status，返回 Promise 不会自动锁住这个按钮。"
  },
  TrendCard:{
    samples:"按时间顺序传 {label, value, description?}，各点等距排列。读数缺失用 null 打断连线，保留时间位置。",
    value:"当前采样在 samples 中的下标，从 0 开始。省略或越界时默认看最后一条，读数缺失不会回退到上一条。",
    defaultValue:"未受控时初始选中的采样下标，默认 -1 表示查看最新样本。",
    min:"希望纵轴至少覆盖的低值。若实际最小读数更低，坐标轴会扩展。",
    max:"希望纵轴至少覆盖的高值。若实际最大读数更高，坐标轴会扩展。",
    emptyLabel:"没有任何有效读数时显示的提示，默认“暂无记录”。",
    onChange:"拖动图表或按方向键时回传采样下标 i，用 samples[i] 取时刻和读数。禁用或仅一个样本时不能切换。"
  },
  LevelGauge:{value:"实际读数，null 或无效时显示未上报。越界时表盘停在边界，文字仍保留原始数值。"},
  RangeSlider:{
    value:"受控阈值对 [下限, 上限]。两端应在量程内，下限必须严格小于上限。null 表示尚未同步。",
    defaultValue:"非受控起始区间，例如 [35,70]。未设置有效区间时无法开始调节。",
    target:"待确认的完整区间，例如 [40,75]。等待期间同时保留原区间说明。",
    step:"从 min 起算的间隔，默认 1。两个阈值都必须对齐同一步长。",
    onChange:"拖动结束、键盘调节结束或数字框失焦时，回传有变化且校验通过的 [下限, 上限]。按 Enter 结束输入，Escape 放弃草稿。"
  },
  BatteryStatus:{
    label:"读屏名称，默认“电量”。状态未知且未传说明时也用于补充文字。",
    value:"电量百分比，允许 0 至 100。空值或越界表示未上报，外接电源模式不显示百分比。",
    status:"默认 unknown。battery 电池供电、low 低电、charging 充电、full 已满、external 外接电源。按设备上报选择，不从百分比推断。",
    description:"替换默认供电状态说明，例如“预计还可使用 2 小时”，估算由业务提供。"
  },
  ColorControl:{
    variant:"temperature 展示色温渐变，hue 展示色相渐变。数值与设备协议之间的换算由业务处理。",
    value:"当前色温或色相读数，应在 min 到 max 之间。null 表示未上报，缺少有效数值时不能调节。",
    minLabel:"替换下限读数的文字，如“暖光”。省略时使用格式化的 min 和单位。",
    maxLabel:"替换上限读数的文字，如“冷光”。省略时使用格式化的 max 和单位。",
    onChange:"拖动松手或键盘调节结束时传出范围内的新数值。移动时只预览，手势取消或失焦不补交。"
  },
  Setpoint:{...adjust,
    value:"设备确认的设定值，如目标温度 24。实测温度可放在 description，设定值未上报时传 null。",
    hint:"正常状态下的操作提示，例如“每次调节 0.5 ℃”。无错误时它会替代默认的范围和等待提示。"
  },
  LevelSelector:{...choice,
    description:"档位旁的摘要。未传时优先展示选中项的 description，其次是该项 label。"
  },
  DirectionPad:{
    variant:"默认 step 每次激活移动一步。hold 按下开始移动，松开请求停止，只用于支持持续运动和停止命令的设备。",
    value:"实际方向 up、down、left、right 或 stop。没有上报时传 null，不要据此猜测移动距离。",
    blocked:"列出已达限位等原因不能操作的方向，如 ['up','left']。持续移动方向被禁用时会请求停止。",
    onChange:"步进回传点击的方向。hold 按下回传方向，松开、取消、失焦、撤权或卸载时向原回调发送一次 stop。请处理停止指令。"
  },
  CoverControl:{
    value:"设备上报的 open、closed、opening、closing 或 paused。缺少状态时禁止所有操作。",
    position:"独立上报的开合度，范围 0 至 100。未知或越界时隐藏百分比，不根据动作推断位置。",
    actions:"按展示顺序列出支持的动作，默认 open、stop、close。停止仅在移动时可用，当前方向的重复操作会禁用。",
    onChange:"点击可用按钮时传 open、stop 或 close。转换成对应设备命令后等待状态上报，动作字符串与 value 的状态枚举不同。"
  },
  CalendarDay:{
    value:"自然日字符串，如 2026-12-18。日期无效时显示占位并禁用点击。",
    selected:"是否标为选中。独立使用时由父组件保存选择，并比较日期得到该值。",
    today:"此单元是否代表今天。为 true 时带有 aria-current 日期标记，与选中状态独立。",
    hasRecord:"给当天添加记录圆点和读屏提示，不限制其他日期能否选中。",
    adjacent:"标记这是上月或下月的补位日期，仅改变展示。需要禁止选择请传 disabled。",
    range:"在选中区间中的位置。第一天用 start，最后一天用 end，中间用 middle，范围外省略。",
    tabIndex:"键盘焦点顺序。月历通常让当前焦点日为 0，其余单元为 -1，并用方向键移动。",
    onClick:"点击有效且未禁用的日期时无参调用。请用闭包保存本单元的 value。"
  },
  Calendar:{...dates,
    mode:"默认 single 单日，range 选择起止日。切换模式时同步切换 value 和回调参数类型。",
    value:"单日传 YYYY-MM-DD 或 null。区间传 [开始日, 结束日]，未选的一端用空字符串。",
    defaultValue:"非受控初始选择，单日默认 null，区间默认两端均为空字符串。",
    month:"受控可见月份，如 2026-12。配合 onMonthChange 更新，独立于已选日期。",
    loading:"仅显示正在读取日期标记的提示，仍可翻月和选择。需要锁定日历时传 disabled。",
    onMonthChange:"翻页或键盘移动焦点跨月时回传 YYYY-MM。可在此加载新月份的记录标记，翻月不会直接改变选择。",
    onChange:"单日点击传日期字符串。区间第一次传 [起点, '']，第二次点同日或更晚日期补齐终点。选更早日期会重设起点。"
  },
  DatePicker:{...dates,...picker,
    mode:"默认 single，点选一天直接生效。range 模式保留区间草稿，须点确认才应用。",
    value:"已确认日期。单日用 YYYY-MM-DD 或 null，启用 allowAll 时可为 all。区间用 [开始日, 结束日]。",
    allowAll:"仅单日模式可用。开启后快捷按钮从回到今天改为全部日期，确认值为字符串 all。",
    confirmLabel:"区间按钮默认“确认范围”。单日按钮默认“回到今天”，允许不限日期时默认“全部日期”。",
    loading:"显示读取提示并暂时禁止翻月、点选和确认。单独使用 Calendar 时 loading 只负责提示。",
    onConfirm:"单日点击回传自然日或 all。区间两端有效且用户点确认时回传完整数组。随后请求关闭，父组件保存新值。"
  },
  DateField:{...dates,
    value:"当前自然日，格式 YYYY-MM-DD。null 表示未选择。开启 allowAll 时 all 表示不限定日期。",
    defaultValue:"非受控初始日期，未设置时为空。在外层需要清空时改为受控并传 null。",
    allowAll:"允许从月历选全部日期，这时字段显示“全部日期”，回调值为 all。",
    placeholder:"未选择时按钮内的提示，默认“请选择日期”。",
    format:"接收有效自然日，返回展示文字，默认显示年月日。不会改变回传的日期格式。",
    loading:"加载时关闭已打开的月历并禁止再次打开。保留当前已选日期。",
    onChange:"在月历应用后收到新日期或 all。保存到受控 value 时保留 null 空值语义，不需要自行转换时区。"
  },
  DateRangeField:{...dates,
    value:"[开始日, 结束日]，格式 YYYY-MM-DD。任何一端都可暂时为空字符串，反向区间会提示错误。",
    defaultValue:"非受控初始区间，默认两端均为空字符串。示例 ['2026-12-01','2026-12-07']。",
    startLabel:"第一个日期按钮的标签，默认“开始日期”，可改为“入住日期”等业务名称。",
    endLabel:"第二个日期按钮的标签，默认“结束日期”。外部错误与先后顺序错误显示在此处。",
    loading:"两个日期框一起进入等待，期间无法打开月历或修改任一端。",
    onChange:"任一端变化就回传两个日期。空端或逆序也会回传，提交前请检查两端均有效且结束不早于开始。"
  },
  DateNavigator:{...dates,
    value:"正在浏览的自然日，格式 YYYY-MM-DD。外部控制时要在切换后同步回填。",
    defaultValue:"非受控时默认展示 today。也可传范围内的历史日期作为起点。",
    max:"允许浏览的最后一天，默认 today。需要浏览未来日期时另传上限。",
    loading:"请求未完成时阻止前后切换，并关闭已打开的日期面板。",
    onChange:"点击前一天、后一天或在日历中选定时传回新日期。可据此查询相应自然日的数据。"
  },
  DateWheelPicker:{...picker,min:dates.min,max:dates.max,
    value:"初始日期，格式 YYYY-MM-DD，须在 min 和 max 内。无效或越界时显示错误并停止展示滚轮。",
    onConfirm:"点确定后收到完整日期字符串。换月或换年时会按当月实际天数调整草稿，不会逐次提交。"
  },
  DurationPicker:{...picker,
    value:"当前时长，单位整秒。比如 90 分钟填 5400。滚动仅更新草稿。",
    min:"允许的最短秒数，默认 1，可显式设置为 0。不能大于 max。",
    max:"允许的最长秒数，必须是非负整数。8 小时填 28800，超过上限无法确认。",
    step:"总秒数必须为此正整数的倍数，默认 1。按零点计算，设为 300 表示每五分钟一档。",
    precision:"hms（默认）显示时分秒，hm 显示时分并要求整分钟，ms 显示分秒。传入和回传仍为秒。",
    onConfirm:"点击确认且通过范围、步长和精度检查后，回传总秒数。父组件保存该数字即可。"
  },
  TimePicker:{...picker,
    value:"24 小时制当地时间，格式 HH:mm 或 HH:mm:ss。是否包含秒决定显示两列还是三列。",
    date:"关联的设备自然日，格式 YYYY-MM-DD。提供时会检查日期合法性，用于解释当前时刻。",
    timeZoneLabel:"显示在日期旁的时区说明，例如“北京时间”。只作提示，不会自动进行时区转换。",
    validate:"接收当前合法时刻字符串。通过返回 undefined，否则返回原因并禁用确认。可结合外层日期判断业务禁用时段。",
    onConfirm:"点确认且校验通过后返回与原精度相同的时刻字符串，不包含日期或时区偏移。"
  },
  WheelColumn:{
    value:"当前数字本身而非下标。传入后必须在 onChange 中更新才能保持受控显示。",
    defaultValue:"非受控列的初始选项，未指定时使用 values 的第一项。",
    format:"把数字转为选项文本，默认补齐两位。读屏名称会再追加 label 中的单位。",
    hideLabel:"设为 true 隐藏可见的单位文字，仍保留滚轮和选项的无障碍名称。",
    onChange:"滚动、点击或键盘选中另一项时传回原始数字。用于更新当前列，无需解析补零后的文本。"
  },
  Countdown:{
    value:"剩余整秒数。0 仍是合法读数，null、负数或非整数按未上报处理并禁用操作。",
    status:"idle 可启动、running 可暂停、paused 可继续。pending、offline 和 completed 只展示对应状态。不会按剩余秒数自动切换。",
    onStart:"仅 idle 时提供启动按钮。点击时无参通知调用方启动计时或发送启动请求。",
    onPause:"仅 running 时提供暂停按钮。点击后由业务暂停计时，确认后传 paused 并保留剩余秒数。",
    onResume:"仅 paused 时提供继续按钮。点击后请求恢复，确认后更新为 running。"
  },
  ScheduleRow:{
    start:"计划开始时刻，如 22:30，按设备本地时间展示。空字符串显示未上报。",
    end:"可选结束时刻。单个定时动作可省略，只显示开始时刻。",
    endsNextDay:"设为 true 显示“次日结束”。组件不推断跨日，也不校验冲突。",
    value:"计划已确认的启用状态。未传时开关显示未同步，是否允许编辑时段由编辑入口另行决定。",
    onClick:"点击时段摘要时无参调用，用于打开编辑器。省略时摘要只读，点击开关不触发此回调。",
    onChange:"点击开关回传期望的启用状态。可返回 Promise 等待设备响应。此事件不修改起止时间。"
  },
  WeekdayPicker:{
    value:"重复日数组按周一 1 到周日 7 编码。字符串 once 代表仅一次，空数组表示还没有选择重复日。",
    defaultValue:"非受控初始周期，例如 [1,3,5]。未传时默认为空数组。",
    onChange:"点击星期后回传按周一到周日排序的选中数组，取消最后一项得到 []。要设为单次执行，由上层主动传 once。"
  },
  ProgressBar:progress,
  Steps:steps,
  ConnectionSteps:{...steps,
    retryLabel:"失败时重试按钮的可见文字，默认“重试”。可以说明将从哪一步重新开始。",
    onRetry:"仅 status 为 error 且提供此函数时显示重试。点击无参调用，由宿主重新发起连接并维护 current。"
  },
  InlineNotice:{...message,children:"持续显示的提示正文，建议写明原因和恢复办法。错误使用 alert 朗读，其他状态使用 status。"},
  StatusBadge:{...message,children:"紧凑的状态短语，如“离线”。组件不自动生成文案，请与 status 的含义保持一致。"},
  LoadMore:{
    status:"默认 idle 可继续加载。loading 阻止重复点击，error 允许重试，end 只显示列表结束提示。",
    label:"覆盖当前阶段的默认文案，如“再加载 10 条”。不传时自动匹配加载、失败和到底提示。",
    onClick:"在 idle 或 error 点击时无参调用。请维护下一页游标和状态，只有成功后才推进游标。未传时按钮禁用。"
  },
  Skeleton:{
    variant:"默认 identity 模拟设备摘要，list 模拟两行列表，group 模拟三行分组。按即将出现的内容选择。",
    label:"加载阶段的读屏提示，默认“正在加载”。具体写明正在获取的内容有助于区分多个区域。"
  },
  SearchBar:{
    label:"搜索框的读屏名称，未指定 placeholder 时也作为空白提示。",
    placeholder:"输入前的示例或提示，比如“按设备名搜索”。输入内容后自动隐藏。",
    value:"当前输入的关键词字符串，空字符串表示无内容。建议与已经提交的查询条件分开存放。",
    defaultValue:"非受控初始关键词，默认空字符串。需要回填历史搜索时可传入上次关键词。",
    loading:"显示查询中图标，保留文本并阻止再次回车确认。仍可编辑关键词。",
    onChange:"每次编辑直接回传字符串。点击清空会回传空字符串并恢复输入焦点，不会自动提交搜索。",
    onConfirm:"按回车提交当前原始关键词，未自动去空格。中文输入法选词、加载和只读期间不会触发。"
  },
  ActionSheet:{
    items:"每项提供 label 和无参 onClick，可加 icon、danger 或 disabled。点选只调用该项回调，成功后请自行关闭面板。",
    loading:"操作处理中锁定所有条目、取消和面板关闭，避免重复操作。",
    loadingLabel:"处理时的进度提示，默认“正在处理…”。可以注明正在保存哪类内容。",
    onOpenChange:"触发器请求 true，取消、关闭、遮罩或 Escape 请求 false。选择一项后是否关闭由它自己的 onClick 决定。"
  },
  MessageRow:{
    label:"消息标题，长标题可换行。",
    description:"标题下的消息摘要，例如家庭名称、设备所在房间和设备名。",
    time:"调用方按用户时区格式化的时间，如 09:32。",
    actionLabel:"处理入口提示，如“去处理”。与整行共用一次点击，读过后仍可保留。",
    image:"可选的 16:9 附图节点。由调用方提供可访问的图片和替代文字，加载失败时撤下图片。",
    unread:"为 true 时标题后显示红点，读屏可识别为未读。组件不会自行改变阅读状态。",
    onClick:"点击整行或按回车、空格触发。由调用方打开消息或邀请，确认已读后更新 unread。"
  },
  MediaListItem:{
    thumbnail:"缩略图节点。缺少时根据录像、纯事件或加载状态显示默认图标。",
    duration:"已格式化的时长文字，如 00:28。加载或仅事件模式不显示。",
    status:"默认 ready。playing 标记实际播放项，loading 禁止点击，event 表示仅有事件记录且不显示播放标识。",
    selected:"批量选择时的勾选状态，与当前是否播放独立。需要调用方维护。",
    onClick:"传入后整行可激活，点击时无参调用。用闭包保留记录 id，再决定播放、选中或打开事件详情。"
  },
  Metric:{
    value:"有效数字或格式化好的文本，如 0 或 '23.60'。空白字符串、非有限数和 null 使用缺测文案。",
    missing:"读数无效时显示的提示，默认“尚未同步”。缺测时不会追加单位。"
  },
  ScopePicker:{...menu,
    label:"范围选择器的读屏名称，默认“设备范围”，会与当前选中项一起朗读。",
    options:"可见范围列表，每项用稳定的字符串 value 和可读的 label，可配图标或 disabled。只传已授权范围。",
    onChange:"选中另一个范围时回传字符串标识，用它筛选列表。选择范围不会改变设备的归属或权限。",
    onManage:"提供后显示独立管理入口。点击时先请求收起菜单并恢复触发器焦点，再调用此函数。",
    manageLabel:"管理按钮的可见文案，默认“家庭管理”。需同时提供 onManage。"
  },
  ShareExpiry:{
    label:"有效期选择器的标题和附加输入区域的读屏名称，默认“访问截止”。",
    options:"有效期预设列表，每项传字符串 value 和 label，例如 {value:'week', label:'7 天'}。实际到期时间由业务计算。",
    value:"已选择的预设标识，如 week 或 custom。null 表示尚未选定，不是一个到期时间戳。",
    children:"自定义日期或时间输入区。由外层按预设决定是否渲染，只读或禁用时会连同字段一起锁定。",
    onChange:"选择其他预设时回传该项字符串标识。按它切换日期输入区，并在提交前单独校验截止时间。"
  },
  AccessRow:{
    status:"核实中的能力用 checking，已授权用 allowed，未授权用 denied。过期用 expired，主动撤销用 revoked。",
    statusLabel:"替换默认结果文案，如“可查看”。不会改变真实权限，文字应与 status 一致。"
  },
  EventTimeline:{
    items:"每项包含唯一 id、标题 label 和格式化的 time，可附 description、icon 和状态色 status。按原顺序展示，请先处理排序、时区和权限。",
    empty:"没有记录时显示的文本或节点，默认“这个时段暂无事件”。加载失败应另外展示错误。"
  },
  OtaProgressRing:{value:progress.value,label:"进度环的读屏名称，默认“固件更新进度”。同页多模块应带上各自名称。"},
  OtaStatus:{...ota,label:"覆盖当前阶段的默认标题。请明确区分下载、安装、重启和等待验证。",value:"执行阶段的百分比，未知用 null。只有进行中的阶段使用进度环，100 不代表安装成功。"},
  OtaModuleRow:{
    label:"模块显示名，例如“主控”或“通信模块”。单独渲染多行时请用稳定标识作 React key。",
    currentVersion:"设备当前上报的版本号，缺失或空白时显示未上报。",
    targetVersion:"准备安装的目标版本。与当前版本相同时只显示一次，省略时只展示当前值。",
    status:"本模块自己的升级阶段。例如 downloading、installing、success、failed。未传时只展示模块和版本。",
    statusLabel:"传入 status 后可替换该模块的默认阶段文字，适合补充具体失败原因。",
    progress:"本模块正在执行阶段的 0 至 100 百分比。缺测或非进度阶段隐藏，不能用其他模块的数值填充。"
  },
  OtaUpdateCard:{...ota,
    onConfirm:"有模块且可更新或允许重试时，点击按钮无参调用。业务核实候选版本、权限与重试条件后再传此函数。提交中或离线时按钮不可点。",
    confirmLabel:"覆盖默认“立即更新”或“重新更新”按钮文字。离线和提交中使用内置状态文案。",
    disabled:"锁定更新、重试和完成按钮。不会改变任务阶段或取消正在执行的升级。"
  },
  OtaProgress:{...ota,
    label:"顶部任务阶段的标题，例如“正在安装主控固件”。默认根据 status 显示。",
    notice:"放在整体进度之前的警告内容，例如“安装时请勿断电”。无需提示时省略。",
    completeLabel:"成功后的结束按钮文字，默认“完成”。需同时提供 onComplete。",
    modules:ota.modules+" 单模块进度在顶部显示，多模块分别展示各自进度。"
  }
};
