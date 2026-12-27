import { useRef, useState } from "react";
import { LivePlayer, useLiveFullscreen } from "@cubee-slide/cubee-ui/react";
import { ProgressBar, Steps, ConnectionSteps, InlineNotice, StatusBadge, LoadMore,
  Skeleton, SearchBar, ActionSheet, MediaListItem, MessageRow, Icon, Metric, ScopePicker, ShareExpiry,
  AccessRow, EventTimeline, OtaProgressRing, OtaStatus, OtaModuleRow, OtaUpdateCard,
  OtaProgress, Button, DateField, type OtaStage } from "@cubee-slide/cubee-ui/react";

/** 卡片和详情传入相同的媒体表面。由媒体回调同步播放状态，全屏切换时保留视频节点。 */
export function LivePlayerExample() {
  const ref = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const view = useLiveFullscreen(ref);
  return <LivePlayer scene="card" containerRef={ref} view={view} state={playing ? "playing" : "idle"}
    onPause={playing ? () => video.current?.pause() : undefined} onResume={() => video.current?.play()}>
    <video ref={video} playsInline muted onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}/>
  </LivePlayer>;
}

/** 进度来自下载任务，取消操作放在 action 插槽里。点取消后由页面切换到结果文案，进度条本身不负责中断请求。 */
export function ProgressBarExample() {
  const [cancelled, setCancelled] = useState(false);
  if (cancelled) return <p>下载已取消</p>;
  return <ProgressBar label="正在下载录像" value={38}
    action={<Button onClick={() => setCancelled(true)}>取消</Button>}/>;
}

/** 共三步，current 传 1 表示第二步正在处理。value 只表示这个阶段的进度，全部结束后由父组件传 success。 */
export function StepsExample() {
  return <Steps label="正在校验" current={1} value={42}
    items={[{label:"下载"}, {label:"校验"}, {label:"保存"}]}/>;
}

/** 初始模拟配对失败，点击重试后重新进入配对中。实际接入时应等待连接事件，再推进步骤或显示成功。 */
export function ConnectionStepsExample() {
  const [failed, setFailed] = useState(true);
  return <ConnectionSteps items={[{label:"发现"}, {label:"配对"}]}
    current={1} label={failed ? "配对失败" : "正在配对"}
    status={failed ? "error" : "active"} onRetry={() => setFailed(false)}/>;
}

/** 将持续性提醒放在相关操作旁，告诉用户下一步该做什么。状态解除后由页面移除提示。 */
export function InlineNoticeExample() {
  return <InlineNotice status="warning">
    固件安装期间请保持设备通电。
  </InlineNotice>;
}

/** 设备列表用简短文字配合状态图标。切换 online 后同步更新颜色和文本，不要只靠颜色区分在线状态。 */
export function StatusBadgeExample() {
  const online = false;
  return <StatusBadge status={online ? "success" : "offline"}>
    {online ? "在线" : "离线"}
  </StatusBadge>;
}

/** 本地模拟只有两页。点一次加载时锁住入口，追加最后一条记录后切到 end。真实请求失败时传 error 让用户重试同一页。 */
export function LoadMoreExample() {
  const [rows, setRows] = useState(["设备上线"]);
  const [loading, setLoading] = useState(false);
  return <>
    {rows.map(row => <p key={row}>{row}</p>)}
    <LoadMore status={loading ? "loading" : rows.length === 2 ? "end" : "idle"}
      onClick={() => {
        setLoading(true);
        setTimeout(() => { setRows([...rows, "灯光开启"]); setLoading(false); }, 600);
      }}/>
  </>;
}

/** 首次请求未完成时用列表占位。点击按钮模拟拿到首条数据，后续刷新时可继续保留已有内容。 */
export function SkeletonExample() {
  const [ready, setReady] = useState(false);
  return ready ? <p>书桌阅读灯</p> : <>
    <Skeleton variant="list" label="正在读取设备列表"/>
    <Button onClick={() => setReady(true)}>模拟加载完成</Button>
  </>;
}

/** 输入时只更新草稿，按回车才提交查询。清空输入不会自动重新查询，下方保留上次确认的关键词。 */
export function SearchBarExample() {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  return <>
    <SearchBar label="搜索设备" value={draft} onChange={setDraft}
      onConfirm={text => setQuery(text.trim())}/>
    <output>{query || "全部设备"}</output>
  </>;
}

/** 点击“收藏”后由该项的 onClick 保存选择并关面板。点击取消只请求关闭，不执行收藏。 */
export function ActionSheetExample() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  return <ActionSheet title="录像操作" open={open} onOpenChange={setOpen}
    trigger={<Button>{saved ? "已收藏" : "更多操作"}</Button>}
    items={[{label:"收藏", disabled:saved, onClick:() => {
      setSaved(true);
      setOpen(false);
    }}]}/>;
}

/** 点击模拟收到已读回执。实际接入时按消息 ID 同步各分类的阅读状态，邀请是否待处理单独判断。 */
export function MessageRowExample() {
  const [unread, setUnread] = useState(true);
  return <MessageRow label="家庭邀请" description="林夏邀请你加入「山茶小屋」"
    icon={<Icon name="house"/>} actionLabel="去处理" unread={unread} onClick={() => setUnread(false)}/>;
}

/** 在批量管理页点击录像切换选中状态。播放页则应按实际播放器状态传 playing，点击本身不会播放视频。 */
export function MediaListItemExample() {
  const [selected, setSelected] = useState(false);
  return <MediaListItem label="14:36:08" description="移动侦测"
    duration="00:28" selected={selected} onClick={() => setSelected(!selected)}/>;
}

/** 对照零值和缺测。温度为 0 时保留单位，湿度未上报时只显示缺测提示。 */
export function MetricExample() {
  return <>
    <Metric label="室外温度" value={0} unit="℃"/>
    <Metric label="湿度" value={null} unit="%" missing="等待传感器上报"/>
  </>;
}

/** 选房间只改变列表筛选条件，点管理入口单独切换到管理视图。实际项目中用房间标识筛选已授权设备。 */
export function ScopePickerExample() {
  const [scope, setScope] = useState("all");
  const [manage, setManage] = useState(false);
  return manage ? <Button onClick={() => setManage(false)}>退出家庭管理</Button>
    : <ScopePicker value={scope} onChange={setScope}
        options={[{label:"全部", value:"all"}, {label:"书房", value:"study"}]}
        onManage={() => setManage(true)}/>;
}

/** 选“指定日期”时才显示日期字段。未填写时显示提示，提交前还要按设备时区判断截止时间是否有效。 */
export function ShareExpiryExample() {
  const [kind, setKind] = useState("week");
  const [day, setDay] = useState<string | null>(null);
  return <ShareExpiry value={kind} onChange={setKind} options={[
    {label:"7 天", value:"week"}, {label:"指定日期", value:"custom"}
  ]} error={kind === "custom" && !day ? "请填写截止日期" : undefined}>
    {kind === "custom" &&
      <DateField label="截止日期" value={day} onChange={setDay}/>}
  </ShareExpiry>;
}

/** 分两行展示同一用户的不同授权结果。允许查看不代表可以控制，执行操作前仍需按当前会话检查权限。 */
export function AccessRowExample() {
  return <>
    <AccessRow label="设备信息" status="allowed" statusLabel="可查看"/>
    <AccessRow label="远程开关" status="denied" description="请联系机主授权"/>
  </>;
}

/** 先按时间整理记录，再把告警和恢复分别传入。组件保留数组顺序，清空 items 即可查看自定义空状态。 */
export function EventTimelineExample() {
  return <EventTimeline empty="今天没有告警" items={[
    {id:"e1", time:"08:15", label:"温度过高", status:"warning"},
    {id:"e2", time:"08:32", label:"温度恢复", status:"success"}
  ]}/>;
}

/** 第一项有确定百分比，第二项的设备没有报告进度。用有区别的 label 让读屏用户知道对应哪个模块。 */
export function OtaProgressRingExample() {
  return <>
    <OtaProgressRing label="主控安装进度" value={63}/>
    <OtaProgressRing label="通信模块安装进度" value={null}/>
  </>;
}

/** 即使进度到 100%，设备重启后仍可能在等待版本确认。此时保持 confirming，等任务明确成功再显示 success。 */
export function OtaStatusExample() {
  return <OtaStatus status="confirming" value={100}
    description="等待设备重新上线并上报版本"/>;
}

/** 主控从 1.2.1 升至 1.2.2。下载阶段显示该模块自己的百分比，目标版本与当前版本相同时只展示一次。 */
export function OtaModuleRowExample() {
  return <OtaModuleRow label="主控" currentVersion="1.2.1"
    targetVersion="1.2.2" status="downloading" progress={42}/>;
}

/** 点击更新后模拟提交，设备接受任务后切换到 accepted。只有收到明确的升级成功结果，才允许用户通过完成按钮离开。 */
export function OtaUpdateCardExample() {
  const [stage, setStage] = useState<OtaStage>("available");
  return <OtaUpdateCard status={stage} modules={[
    {id:"main-122", label:"主控", currentVersion:"1.2.1", targetVersion:"1.2.2"}
  ]} onConfirm={() => {
    setStage("submitting");
    setTimeout(() => setStage("accepted"), 800);
  }}/>;
}

/** 多模块各自上报进度。用按钮模拟最终成功通知，这时才出现“完成”。点击完成只退出结果页。 */
export function OtaProgressExample() {
  const [done, setDone] = useState(false);
  const [closed, setClosed] = useState(false);
  if (closed) return <p>已退出结果页</p>;
  return <>
    <OtaProgress status={done ? "success" : "installing"}
      notice={done ? undefined : "更新期间请保持通电"}
      onComplete={() => setClosed(true)} modules={[
        {id:"main", label:"主控", status:done ? "success" : "installing",
          currentVersion:done ? "2.1" : "2.0", targetVersion:"2.1", progress:63},
        {id:"radio", label:"通信", status:"success", currentVersion:"1.3"}
      ]}/>
    {!done && <Button onClick={() => setDone(true)}>模拟升级成功</Button>}
  </>;
}
