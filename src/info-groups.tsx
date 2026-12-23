import type { ReactNode } from "react";
import type { DeviceInfoSpec } from "./device-info.js";
import { InformationRow, SettingsGroup } from "./react.js";
import { getWifiSignal, WifiSignal } from "./product.js";

interface DeviceData {
  telemetry: Record<string, unknown>;
  online: boolean;
  /** 由宿主传入产品与用户权限的交集。 */
  read: readonly string[];
}

function field(value: unknown, key: string) {
  return value && typeof value === "object" && Object.prototype.hasOwnProperty.call(value, key)
    ? (value as Record<string, unknown>)[key] : undefined;
}

/** 先排除明确的其他连接方式。旧包可凭真实数据识别 Wi-Fi，离线本身不是网络类型。 */
function wifi({telemetry, read, online}: DeviceData) {
  const network = field(telemetry.networkInfo, "connectionType");
  if (network === "ethernet") return null;
  const connected = telemetry.wifiConnected;
  const rssi = getWifiSignal(telemetry.rssi).rssi ?? getWifiSignal(field(telemetry.wifiInfo, "rssi")).rssi;
  if (network !== "wifi" && typeof connected !== "boolean" && rssi === null &&
      !read.some(key => ["rssi","wifiConnected","wifiInfo"].includes(key)) &&
      !(telemetry.wifiInfo && typeof telemetry.wifiInfo === "object")) return null;
  if (!online) return "设备离线";
  if (connected === false) return "未连接";
  return <WifiSignal rssi={rssi} showValue/>;
}

/** 自动判断仅用于通用页，产品声明可以省略整行。 */
export function WifiInformationRow(data: DeviceData) {
  const value = wifi(data);
  return value === null ? null : <InformationRow label="Wi-Fi 信号" value={value} missing={typeof value==="string"}/>;
}

/** 过滤无权属性及空组。缺测、离线、明确断开和合法的 0 或 false 分别处理。 */
export function DeviceInfoGroups({spec, read, online, telemetry, renderAction}: DeviceData & {
  spec: DeviceInfoSpec;
  /** 操作只接收已获读取权限且有有效值的字段。 */
  renderAction?: (property: string, value: string) => ReactNode;
}) {
  const allowed = new Set(read);
  const granted = Object.fromEntries(Object.entries(telemetry).filter(([key]) => allowed.has(key)));
  return <>{spec.groups.map((group, index) => {
    const rows = group.items.map((item, i) => {
      if (item.type === "text") return <InformationRow key={i} label={item.label} value={item.text}/>;
      if (item.type === "wifi") {
        const value = wifi({read, online, telemetry:granted});
        return value === null ? null : <InformationRow key={i} label={item.label ?? "Wi-Fi 信号"} value={value} missing={typeof value==="string"}/>;
      }
      if (!allowed.has(item.property)) return null;
      const raw = field(granted, item.property);
      const value = item.field ? field(raw, item.field) : raw;
      const known = typeof value === "boolean" || Number.isFinite(value) || typeof value === "string" && value.trim();
      const display = known ? field(item.values, String(value)) ?? String(value) + (item.unit ?? "") : item.missing ?? "尚未同步";
      return <InformationRow key={i} label={item.label} value={String(display)} missing={!known} action={known ? renderAction?.(item.property, String(display)) : undefined}/>;
    }).filter(Boolean);
    return rows.length ? <SettingsGroup key={index} title={group.title}>{rows}</SettingsGroup> : null;
  })}</>;
}
