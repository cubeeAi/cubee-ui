/** 只读展示声明。field 仅在已授权的对象属性内取一个子字段。 */
export type DeviceInfoItem =
  | { type: "text"; label: string; text: string }
  | { type: "wifi"; label?: string }
  | { type: "info"; label: string; property: string; field?: string; unit?: string;
      missing?: string; values?: Readonly<Record<string, string>> };
export interface DeviceInfoSpec {
  version: 1;
  groups: readonly {title: string; items: readonly DeviceInfoItem[]}[];
}

/** 声明独立于可写设置，未声明 Wi-Fi 的产品不附加信号行。 */
export function defineDeviceInfo(spec: Omit<DeviceInfoSpec, "version">): DeviceInfoSpec {
  return {...spec, version: 1};
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
const text = (value: unknown) => typeof value === "string" && !!value.trim();
const keys = (value: object, allowed: string[]) => Object.keys(value).every(key => allowed.includes(key));

/** 未知声明整份回退。验证文案与字段类型，不允许插入导航、回调或可写控件。 */
export function isDeviceInfo(value: unknown): value is DeviceInfoSpec {
  return record(value) && value.version === 1 && keys(value, ["version","groups"]) &&
    Array.isArray(value.groups) && value.groups.every(group =>
      record(group) && keys(group, ["title","items"]) && text(group.title) &&
      Array.isArray(group.items) && group.items.length > 0 && group.items.every((item: unknown) => {
        if (!record(item)) return false;
        if (item.type === "wifi") return keys(item, ["type","label"]) && (item.label === undefined || text(item.label));
        if (!text(item.label)) return false;
        if (item.type === "text") return keys(item, ["type","label","text"]) && text(item.text);
        return item.type === "info" && text(item.property) &&
          keys(item, ["type","label","property","field","unit","missing","values"]) &&
          (item.field === undefined || text(item.field)) && (item.unit === undefined || typeof item.unit === "string") &&
          (item.missing === undefined || text(item.missing)) &&
          (item.values === undefined || record(item.values) && Object.values(item.values).every(text));
      }));
}
