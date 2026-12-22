import { createRoot } from "react-dom/client";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState,
  type ButtonHTMLAttributes, type ComponentType, type ReactNode, type RefObject } from "react";
import { createMemoryRouter, RouterProvider, useLocation, useNavigate } from "react-router-dom";
import { Cpu, Share2, Trash2 } from "lucide-react";
import type { CommandProgress, ConsoleSdk, Mount } from "@cubee-slide/cubee-console-sdk";
import { CubeeProvider, useConsoleSdk, useProperty } from "@cubee-slide/cubee-console-sdk/react";
import { ProductImage } from "./product.js";
import { DeviceIdentityCard as Identity, SettingsGroup, SettingRow } from "./react.js";
export { Root as Dialog, Content as DialogContent, Title as DialogTitle, Overlay as DialogOverlay,
  Portal as DialogPortal, Description as DialogDescription, Trigger as DialogTrigger } from "@radix-ui/react-dialog";
export { SettingsGroup, SettingRow, InformationRow, SettingsPage as SettingsLayout, ConfirmDialog as SettingsConfirmDialog } from "./react.js";
export { ProductImage, WifiSignal, NumberWheel, DeviceSettingsButton } from "./product.js";

export interface DeviceResponse {
  deviceId: string;
  name: string;
  online: boolean;
  telemetry: Record<string, unknown>;
  lastSeen?: string | null;
  model?: string | null;
  productIcon?: string | null;
  productKey?: string;
  access?: {owner: boolean; bound: boolean; scopes: string[]; sharedByName?: string | null};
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

type Options = { events?: string[]; systemRoutes?: string[] };
type Tone = "error" | "warning" | "success" | "info";
const Toast = createContext<{pushToast(text: string, tone?: Tone): void} | null>(null);
export function useToast() {
  const context = useContext(Toast);
  if (!context) throw new Error("提示组件需要在 mountProduct 中使用");
  return context;
}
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
  const [toast, show] = useState<{text: string; tone: Tone}>();
  const feedback = useMemo(() => ({pushToast: (text: string, tone: Tone = "success") => show({text, tone})}), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => show(undefined), 3200);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => sdk.onCommand(setStatus), [sdk]);
  useEffect(() => {
    const off = options.events?.map(id => sdk.device.onEvent(id, event => setEvent(event as DeviceEventSummary)));
    return () => off?.forEach(dispose => dispose());
  }, [sdk, options]);
  useEffect(() => sdk.onBack(() => {
    if (!path && !search) return false;
    navigate(-1);
    return true;
  }), [sdk, path, search, navigate]);
  useEffect(() => {
    if (pathname === "/devices") { sdk.close(); return; }
    if (!options.systemRoutes?.includes(path)) return;
    const task = path === "settings" ? sdk.system.openSettings() : sdk.system.navigate(path);
    void task.catch(e => feedback.pushToast(getErrorMessage(e, "无法打开系统页面"), "error"));
    navigate(-1);
  }, [sdk, path, pathname, options, feedback, navigate]);
  const onRefresh = useCallback(async () => {
    if (sdk.capabilities.get("device.refresh").available) await sdk.system.request("device.refresh");
    const latest = snapshot(sdk);
    update(latest);
    return latest;
  }, [sdk]);
  return <Toast.Provider value={feedback}>
    <View device={device} path={path} section={path.split("/").pop() || "home"} commandStatus={commandStatus}
      onRefresh={onRefresh} ProductImage={ProductImage} deviceEvent={deviceEvent}
      hasUpdate={sdk.device.getInfo().hasUpdate === true} realtimeConnected={sdk.device.getInfo().realtimeConnected === true}/>
    {toast && <div role="status" className="cui-product-toast" data-tone={toast.tone}>{toast.text}</div>}
  </Toast.Provider>;
}

/** 将 React 页面实现为标准 mount(root, sdk)，每次挂载独享路由、提示和订阅。 */
export function mountProduct(View: ComponentType<DetailProps>, options: Options = {}): Mount {
  return (root, sdk) => {
    const base = "/devices/" + encodeURIComponent(sdk.device.getInfo().deviceId);
    const router = createMemoryRouter([{path: "*", element: <Screen View={View} options={options} base={base}/>}],
      {initialEntries: [base]});
    const app = createRoot(root);
    app.render(<CubeeProvider sdk={sdk}><RouterProvider router={router}/></CubeeProvider>);
    return () => { router.dispose(); app.unmount(); };
  };
}

/** 只有 SDK 返回 confirmed 时展示成功，未知结果不得写入遥测快照。 */
export function useDevicePropertyControl<T>(options: {
  identifier: string; readValue?: (device: DeviceResponse) => T | null; pendingMessage: (target: T) => string; acceptedMessage: (target: T) => string;
  confirmedMessage: (target: T) => string;
}) {
  const sdk = useConsoleSdk();
  const {set, result, target, loading, error} = useProperty<T>(options.identifier);
  const [accepted, setAccepted] = useState(false);
  useEffect(() => sdk.onCommand(progress => setAccepted(["accepted", "syncing"].includes(progress.status))), [sdk]);
  const success = result?.status === "confirmed";
  const message = error || (target === undefined ? "" : loading
    ? (accepted ? options.acceptedMessage(target) : options.pendingMessage(target))
    : success ? options.confirmedMessage(target) : "");
  return {busy: loading, target: loading ? target ?? null : null, message,
    tone: error ? "error" : success ? "success" : "info",
    execute: async (value: T) => { setAccepted(false); await set(value); }};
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
export function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}
export const getDeviceDisplayName = (d?: DeviceResponse | null, fallback = "设备") => d?.name || d?.model || fallback;
export const getDeviceModel = (d: DeviceResponse) => d.model || d.productKey || "未知型号";
export const getTelemetryValue = (d: DeviceResponse | null | undefined, id: string) => d?.telemetry[id];
export const hasDeviceScope = (d: DeviceResponse, scope: string) => d.access?.scopes.includes(scope) ?? false;

export function Button({variant, size, ...props}: ButtonHTMLAttributes<HTMLButtonElement> & {variant?: string; size?: string}) {
  return <button type="button" {...props} data-variant={variant} data-size={size}/>;
}
/** 产品可覆盖默认图标和显示名称，未提供产品图时仍保持原有头像尺寸。 */
export function DeviceIdentityCard({device, product, fallback, ProductImage: Image = ProductImage}: {
  device: DeviceResponse; product?: string; fallback?: ReactNode; ProductImage?: typeof ProductImage;
}) {
  const placeholder = fallback ?? <Cpu size={24} aria-hidden="true"/>;
  return <Identity name={getDeviceDisplayName(device)} product={product ?? getDeviceModel(device)}
    image={device.productIcon ? <Image src={device.productIcon} cacheKey={device.productKey ? "product-icon:" + device.productKey : undefined}
      alt="" fallback={placeholder}/> : placeholder} online={device.online}/>;
}

const RemovalContext = createContext<{device: DeviceResponse; disabled: boolean} | null>(null);

/** 机主的两个操作共用设置组和忙碌状态，保留行间分隔线和图标对齐。 */
export function DeviceSharingSettingsGroup({device, children, removalDisabled = false}: {
  device: DeviceResponse; children: ReactNode; removalDisabled?: boolean; sharingFrom?: string;
}) {
  const sdk = useConsoleSdk();
  const {pushToast} = useToast();
  if (!device.access?.owner || !device.access.bound) return null;
  return <SettingsGroup title="设备管理">
    <SettingRow icon={Share2} disabled={removalDisabled} label="分享设备"
      onClick={() => void sdk.system.navigate("sharing").catch(e => pushToast(getErrorMessage(e, "分享不可用"), "error"))}/>
    <RemovalContext.Provider value={{device, disabled: removalDisabled}}>{children}</RemovalContext.Provider>
  </SettingsGroup>;
}

/** 嵌套使用时继承当前设备，删除前由宿主再次鉴权并展示确认弹窗。 */
export function DeviceDeleteRow({device}: {device?: DeviceResponse}) {
  const sdk = useConsoleSdk();
  const {pushToast} = useToast();
  const group = useContext(RemovalContext);
  const access = (device ?? group?.device)?.access;
  if (!access?.owner || !access.bound) return null;
  return <SettingRow icon={Trash2} label="删除设备" danger disabled={group?.disabled}
    onClick={() => void sdk.system.navigate("settings/remove").catch(e => pushToast(getErrorMessage(e, "无法打开删除确认"), "error"))}/>;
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
