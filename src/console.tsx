import { createRoot } from "react-dom/client";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState,
  type ComponentType, type ReactNode, type RefObject } from "react";
import { createMemoryRouter, RouterProvider, useLocation, useNavigate } from "react-router-dom";
import { Cpu, Share2, Trash2, LoaderCircle } from "lucide-react";
import type { CommandProgress, ConsoleSdk, Mount } from "@cubee-slide/cubee-console-sdk";
import { CubeeProvider, useConsoleSdk, useProperty } from "@cubee-slide/cubee-console-sdk/react";
import { ProductImage } from "./product.js";
import { settingsError, type Settings } from "./index.js";
import { DeviceSettingsPage, type DeviceSettingsPageProps, type ProductPage, DeviceIdentityCard as Identity, SettingsGroup, SettingRow, StatusView } from "./react.js";
import { ToastProvider, useToast } from "./toast.js";
export { useToast } from "./toast.js";

export interface DeviceResponse {
  deviceId: string;
  name: string;
  online: boolean;
  telemetry: Record<string, unknown>;
  lastSeen?: string | null;
  model?: string | null;
  productIcon?: string | null;
  /** 设备封面的版本标识，配合设备编号区分图片。 */
  thumbnailRef?: string | null;
  /** 当前授权的临时链接，缺失时清除旧图。 */
  thumbnailUrl?: string | null;
  productKey?: string;
  access?: {owner: boolean; bound: boolean; scopes: string[]; sources?: string[]; sharedByName?: string | null};
  canWrite(id: string): boolean;
  canInvoke(id: string): boolean;
}
export type CommandResponse = CommandProgress;
export interface DeviceEventSummary { deviceId: string; eventId: string; eventType: string; createdAt: string }
export interface DetailProps {
  device: DeviceResponse;
  ProductImage: typeof ProductImage;
  commandStatus: CommandResponse | null;
  deviceEvent?: DeviceEventSummary | null;
  deviceError?: string;
  onRefresh(): Promise<DeviceResponse | null>;
  realtimeConnected: boolean;
  path: string;
  section: string;
  hasUpdate: boolean;
}

type Options = {
  events?: string[];
  systemRoutes?: string[];
  /** 从宿主直达产品子页时，在本次内存路由中选择起点，退出后交还宿主。 */
  initialPath?: string;
};
export function useErrorToast(text: string | undefined | false | null) {
  const {pushToast} = useToast();
  useEffect(() => { if (text) pushToast(text, "error"); }, [text, pushToast]);
}

/** SDK 在读取时裁剪授权字段。方法只绑定到当前实例，不接受另一台设备的标识。 */
function snapshot({device}: ConsoleSdk): DeviceResponse {
  const info = device.getInfo();
  return {...info, telemetry: device.getProperties(), canWrite: device.canWrite, canInvoke: device.canInvoke};
}

/** 内部路由隔离在本次挂载，产品可显式选出需要交给宿主的系统页。 */
function Screen({View, options, base}: {View: ComponentType<DetailProps>; options: Options; base: string}) {
  const sdk = useConsoleSdk();
  const {pathname, search} = useLocation();
  const navigate = useNavigate();
  const [device, update] = useState(() => snapshot(sdk));
  useEffect(() => {
    const refresh = () => update(snapshot(sdk));
    const off = [sdk.device.onPropertyChange(refresh), sdk.device.onOnlineChange(refresh)];
    refresh();
    return () => off.forEach(dispose => dispose());
  }, [sdk]);
  const path = pathname.startsWith(base + "/") ? pathname.slice(base.length + 1) : "";
  const [commandStatus, setStatus] = useState<CommandProgress | null>(null);
  const [deviceEvent, setEvent] = useState<DeviceEventSummary | null>(null);
  const feedback = useToast();
  useEffect(() => sdk.onCommand(setStatus), [sdk]);
  useEffect(() => {
    const off = options.events?.map(id => sdk.device.onEvent(id, event => setEvent(event as DeviceEventSummary)));
    return () => off?.forEach(dispose => dispose());
  }, [sdk, options]);
  useEffect(() => {
    if (pathname === "/devices" || (options.initialPath && pathname === base && !search)) { sdk.close(); return; }
    if (!options.systemRoutes?.includes(path)) return;
    const task = path === "settings" ? sdk.system.openSettings() : sdk.system.navigate(path);
    void task.catch(e => feedback.pushToast(getErrorMessage(e, "无法打开系统页面"), "error"));
    navigate(-1);
  }, [sdk, path, pathname, search, base, options, feedback, navigate]);
  const onRefresh = useCallback(async () => {
    if (sdk.capabilities.get("device.refresh").available) await sdk.system.request("device.refresh");
    const latest = snapshot(sdk);
    update(latest);
    return latest;
  }, [sdk]);
  if (options.initialPath && pathname === base && !search) return null;
  return (
    <View device={device} path={path} section={path.split("/").pop() || "home"} commandStatus={commandStatus}
      onRefresh={onRefresh} ProductImage={ProductImage} deviceEvent={deviceEvent}
      hasUpdate={sdk.device.getInfo().hasUpdate === true} realtimeConnected={sdk.device.getInfo().realtimeConnected === true}/>
  );
}

/** 将 React 页面实现为标准 mount(root, sdk)，每次挂载独享路由、提示和订阅。 */
export function mountProduct(View: ComponentType<DetailProps>, options: Options = {}): Mount {
  return (root, sdk) => {
    const base = "/devices/" + encodeURIComponent(sdk.device.getInfo().deviceId);
    const path = options.initialPath;
    const start = path ? base + (path.startsWith("?") ? "" : "/") + path : base;
    const router = createMemoryRouter([{path: "*", element: <Screen View={View} options={options} base={base}/>}],
      {initialEntries: path ? [base, start] : [base]});
    // 先注册路由兜底，后打开的子页和弹层优先处理系统返回。
    const offBack = sdk.onBack(() => {
      const {pathname, search} = router.state.location;
      if (pathname + search === start || pathname === base && !search) return false;
      void router.navigate(-1);
      return true;
    });
    const app = createRoot(root);
    app.render(<CubeeProvider sdk={sdk}><ToastProvider><RouterProvider router={router}/></ToastProvider></CubeeProvider>);
    let active = true;
    const offLife = sdk.onLifecycle(event => {
      if (event === "revoked" || event === "leave") dispose();
    });
    function dispose() {
      if (!active) return;
      active = false;
      offLife();
      offBack();
      router.dispose();
      app.unmount();
    }
    return dispose;
  };
}

/** 只有 SDK 返回 confirmed 时展示成功，未知结果不得写入遥测快照。 */
export function useDevicePropertyControl<T>(options: {
  identifier: string; pendingMessage: (target: T) => string; acceptedMessage: (target: T) => string;
  confirmedMessage: (target: T) => string;
}) {
  const sdk = useConsoleSdk();
  const {set, result, target, loading, error} = useProperty<T>(options.identifier);
  const [phase, setPhase] = useState<"submitting" | "pending" | "syncing">("submitting");
  // SDK v2 每个会话同一时刻只有一个在途命令。只在本次 set 期间关联请求，最终结果仍取自 set。
  const active = useRef<{reqId?: string}>();
  useEffect(() => {
    setPhase("submitting");
    const stop = sdk.onCommand(progress => {
      const request = active.current;
      if (!request || (request.reqId && request.reqId !== progress.reqId)) return;
      if (progress.status === "submitted") request.reqId = progress.reqId;
      if (progress.reqId === request.reqId && (progress.status === "accepted" || progress.status === "syncing"))
        setPhase(progress.status === "syncing" ? "syncing" : "pending");
    });
    return () => { active.current = undefined; stop(); };
  }, [sdk, options.identifier]);
  const success = result?.status === "confirmed";
  const message = error || (target === undefined ? "" : loading
    ? (phase === "syncing" ? "正在同步最新状态…" : phase === "pending" ? options.acceptedMessage(target) : options.pendingMessage(target))
    : success ? options.confirmedMessage(target) : "");
  const status = loading ? phase : error ? "error" as const : success ? "confirmed" as const : "idle" as const;
  return {busy: loading, status, target: loading ? target ?? null : null, message,
    tone: error ? "error" : success ? "success" : "info",
    execute: async (value: T) => {
      if (active.current) return;
      const request = active.current = {};
      setPhase("submitting");
      try { await set(value); }
      finally { if (active.current === request) active.current = undefined; }
    }};
}

export function useDelayedLoading(loading: boolean) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!loading) { setVisible(false); return; }
    const timer = setTimeout(() => setVisible(true), 180);
    return () => clearTimeout(timer);
  }, [loading]);
  return loading && visible;
}

export function usePageScroll(ref: RefObject<HTMLElement>, page: string) {
  useLayoutEffect(() => { if (ref.current) ref.current.scrollTop = 0; }, [ref, page]);
}
/** 只展示可读的中文原因，过滤网关页面、序列化正文和异常堆栈。 */
function userMessage(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  const message = value.trim();
  if (!/\p{Script=Han}/u.test(message) || /[\r\n<>]|^[{\[]|(?:Error|Exception):|Request failed with status code/i.test(message)) return;
  return message;
}

/** 从请求错误读取业务原因。缺少有效提示时使用调用方提供的操作说明，不回显传输异常。 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== "object") return fallback;
  if (!("response" in error)) {
    if ("isAxiosError" in error) return fallback;
    return error instanceof Error ? userMessage(error.message) ?? fallback : fallback;
  }
  const {response} = error;
  if (!response || typeof response !== "object" || !("data" in response)) return fallback;
  const data = response.data;
  if (!data || typeof data !== "object") return fallback;
  if ("code" in data && data.code === "A0401" && "details" in data && data.details && typeof data.details === "object") {
    for (const value of Object.values(data.details)) {
      const detail = userMessage(value);
      if (detail) return detail;
    }
  }
  return userMessage("message" in data ? data.message : undefined) ?? fallback;
}
export const getDeviceDisplayName = (d?: DeviceResponse | null, fallback = "设备") => d?.name || d?.model || fallback;
export const getDeviceModel = (d: DeviceResponse) => d.model || d.productKey || "未知型号";
export const getTelemetryValue = (d: DeviceResponse | null | undefined, id: string) => d?.telemetry[id];
export const hasDeviceScope = (d: DeviceResponse, scope: string) => d.access?.scopes.includes(scope) ?? false;

/** 产品可覆盖默认图标和显示名称，未提供产品图时仍保持原有头像尺寸。 */
export function DeviceIdentityCard({device, product, fallback, ProductImage: Image = ProductImage}: {
  device: DeviceResponse; product?: string; fallback?: ReactNode; ProductImage?: typeof ProductImage;
}) {
  const placeholder = fallback ?? <Cpu size={24} aria-hidden="true"/>;
  return <Identity name={getDeviceDisplayName(device)} product={product ?? getDeviceModel(device)}
    image={device.productIcon ? <Image src={device.productIcon}
      alt="" fallback={placeholder}/> : placeholder} online={device.online}/>;
}

const RemovalContext = createContext<{device: DeviceResponse; disabled: boolean} | null>(null);

/** 直接分享接收者只能前往宿主设置中移除，不能请求机主删除确认。 */
function canRemoveShared(access: DeviceResponse["access"]) {
  return access?.owner === false && access.bound === false &&
    access.sources?.includes("DIRECT") && !access.sources.includes("HOME");
}

/** 只使用宿主明确提供的来源和能力，不从分享者名称推断权限。 */
export function DeviceSharingSettingsGroup({device, children, removalDisabled = false}: {
  device: DeviceResponse; children: ReactNode; removalDisabled?: boolean;
}) {
  const sdk = useConsoleSdk();
  const {pushToast} = useToast();
  if (canRemoveShared(device.access) && sdk.capabilities.get("system.openSettings").available)
    return <SettingsGroup title="设备管理">
      <SettingRow icon={<Trash2/>} disabled={removalDisabled} label="移除设备" danger
        onClick={() => void sdk.system.openSettings().catch(e => pushToast(getErrorMessage(e, "无法打开移除设置"), "error"))}/>
    </SettingsGroup>;
  if (!device.access?.owner || !device.access.bound || !sdk.capabilities.get("system.navigate").available) return null;
  return <SettingsGroup title="设备管理">
    <SettingRow icon={<Share2/>} disabled={removalDisabled} label="分享设备"
      onClick={() => void sdk.system.navigate("sharing").catch(e => pushToast(getErrorMessage(e, "分享不可用"), "error"))}/>
    <RemovalContext.Provider value={{device, disabled: removalDisabled}}>{children}</RemovalContext.Provider>
  </SettingsGroup>;
}

/** 嵌套使用时继承当前设备，删除前由宿主再次鉴权并展示确认弹窗。 */
export function DeviceDeleteRow({device, loading}: {device?: DeviceResponse; loading?: boolean}) {
  const sdk = useConsoleSdk();
  const {pushToast} = useToast();
  const group = useContext(RemovalContext);
  const access = (device ?? group?.device)?.access;
  if (!access?.owner || !access.bound || !sdk.capabilities.get("system.navigate").available) return null;
  return <SettingRow icon={<Trash2/>} label="删除设备" danger disabled={group?.disabled || loading}
    aria-busy={loading} description={loading ? "等待确认…" : undefined}
    trailing={loading ? <LoaderCircle className="cui-wait" aria-hidden/> : null}
    onClick={() => void sdk.system.navigate("settings/remove").catch(e => pushToast(getErrorMessage(e, "无法打开删除确认"), "error"))}/>;
}

/** 从当前 SDK 会话取得读写范围与宿主入口。产品代码仅注册页面，不接收外部跳转地址。 */
export function ConsoleSettingsPage({device, settings, pages = [], renderField, children, onBack, onRefresh, infoSummary, headerActions}: {
  device: DeviceResponse; settings: Settings; infoSummary?: string; headerActions?: ReactNode;
  pages?: readonly (ProductPage & {required?: readonly string[]})[];
  renderField?: NonNullable<DeviceSettingsPageProps["fields"]>["renderField"];
  children?: ReactNode; onBack?: () => void; onRefresh?: DeviceSettingsPageProps["onRefresh"];
}) {
  const sdk = useConsoleSdk();
  const {pushToast} = useToast();
  const [, setCapabilities] = useState(0);
  useEffect(() => sdk.capabilities.subscribe(() => setCapabilities(n => n + 1)), [sdk]);
  const matches = () => sdk.device.getInfo().deviceId === device.deviceId;
  if (!matches()) return null;
  const invalid = settingsError(settings);
  if (invalid) return <StatusView status="error">{invalid}</StatusView>;
  const properties = settings.groups.flatMap(group => group.items.flatMap(item =>
    item.type === "page" ? item.groups.flatMap(g => g.items.map(i => i.property)) :
      item.type === "productPage" ? [] : [item.property]));
  const registered = pages.map(page => ({...page, canOpen: () => matches() &&
    (page.required ?? []).every(name => sdk.capabilities.get(name).available) && page.canOpen()}));
  const info = () => void sdk.system.navigate("settings/info")
    .catch(e => pushToast(getErrorMessage(e, "无法打开设备信息"), "error"));
  return <DeviceSettingsPage sessionKey={device.deviceId} onBack={onBack} onRefresh={onRefresh}
    infoSummary={infoSummary} headerActions={headerActions} subscribeBack={sdk.onBack} pages={registered} identity={<DeviceIdentityCard device={device}/>}
    onInfo={sdk.capabilities.get("system.navigate").available ? info : undefined}
    management={<DeviceSharingSettingsGroup device={device}><DeviceDeleteRow/></DeviceSharingSettingsGroup>}
    fields={{settings, read:properties.filter(sdk.device.canRead), write:properties.filter(sdk.device.canWrite),
      disabled:!device.online, offline:!device.online, telemetry:device.telemetry, renderField,
      onWrite:(id, value) => sdk.device.setProperty(id, value)}}>
    {children}
  </DeviceSettingsPage>;
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "-";

  const target = new Date(iso).getTime();
  if (Number.isNaN(target)) return "-";

  const diff = Date.now() - target;
  if (diff < 0) return "刚刚";

  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds} 秒前`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} 分钟前`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;

  return formatTime(iso);
}
export function formatSimpleValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "boolean") return value ? "是" : "否";
  return String(value);
}
export function coerceNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}
export function formatPercent(value: unknown): string {
  const parsed = coerceNumber(value);
  return parsed === null ? "-" : `${Math.round(parsed)}%`;
}
export function formatTemperature(value: unknown): string {
  const parsed = coerceNumber(value);
  return parsed === null ? "-" : `${parsed.toFixed(1)}°C`;
}
export function formatTime(iso: string | null | undefined): string {
  if (!iso) return "-";

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";

  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
