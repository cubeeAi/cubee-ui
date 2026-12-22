export * from "./device-info.js";

/** 当前产品可以在系统设置中声明的图标。声明入口不加载 React、样式或设备连接。 */
export const settingIcons = ["sun", "brightness", "power", "volume", "clock", "palette", "wifi", "bell", "info", "sliders"] as const;
export type SettingIcon = typeof settingIcons[number];
export type SettingValue = string | number | boolean;
export type SliderCommit = "apply" | "release";
export type Option = { label: string; value: SettingValue };
interface Label { label: string; icon?: SettingIcon }
export type Field = Label & { property: string } & (
  | { type: "info"; unit?: string }
  | { type: "switch" }
  | { type: "select"; options: readonly Option[] }
  | { type: "slider"; min: number; max: number; step?: number; unit?: string; commit?: SliderCommit }
);
export type SettingsGroupSpec<T = Field> = { title: string; items: readonly T[] };
export type SettingsPageSpec = Label & { type: "page"; id: string; groups: readonly SettingsGroupSpec[] };
export type ProductPageSpec = Label & { type: "productPage"; pageId: string };
export type Settings = { version: 1; groups: readonly SettingsGroupSpec<Field | SettingsPageSpec | ProductPageSpec>[] };

/** 省略版本时补齐 v1，声明本身只包含数据。宿主读取时仍须独立校验。 */
export function defineSettings<const T extends Omit<Settings, "version"> & {version?: 1}>(settings: T): T & Settings {
  return settings.version === undefined ? {...settings, version: 1} : settings as T & Settings;
}

const text = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const scalar = (v: unknown) => typeof v === "boolean" || typeof v === "string" || Number.isFinite(v);
const identifier = (id: unknown): id is string => text(id) && /^[a-zA-Z0-9_-]+$/.test(id);

/** 声明和独立控件使用同一数值约束，避免无效范围由浏览器静默修正。 */
export function isSliderRange(min: unknown, max: unknown, step: unknown = 1): boolean {
  return typeof min === "number" && typeof max === "number" && Number.isFinite(min) && Number.isFinite(max) &&
    min < max && Number.isFinite(max - min) && typeof step === "number" && Number.isFinite(step) && step > 0;
}

/** 构建或预览时传入产品注册表和物模型属性，返回首个错误的位置与原因。运行时权限另行过滤。 */
export function settingsError(value: unknown, registry: {pageIds?: readonly string[]; properties?: readonly string[]} = {}): string | undefined {
  const ids = new Set<string>();
  const registered = new Set<string>();
  const properties = registry.properties && new Set(registry.properties);
  for (const [index, id] of (registry.pageIds ?? []).entries()) {
    if (!identifier(id) || registered.has(id)) return `pageIds[${index}] 页面标识无效或重复`;
    registered.add(id);
  }
  function extra(data: Record<string, unknown>, path: string, allowed: string[]) {
    const key = Object.keys(data).find(k => !allowed.includes(k));
    if (key !== undefined) return path + "." + key + " 不支持此字段";
  }
  function checkItem(item: unknown, path: string, nested: boolean): string | undefined {
    if (!object(item) || !text(item.label)) return path + ".label 需要名称";
    if (item.icon !== undefined && !settingIcons.includes(item.icon as SettingIcon)) return path + ".icon 未知图标";
    const keys = ["type", "label", "icon"];
    if (item.type === "page" || item.type === "productPage") {
      if (nested) return path + " 子页中只能包含属性控件";
      const key = item.type === "page" ? "id" : "pageId";
      const id = item[key];
      if (!identifier(id) || ids.has(id)) return path + "." + key + " 页面标识无效或重复";
      ids.add(id);
      if (item.type === "productPage") {
        if (registry.pageIds && !registered.has(id)) return path + ".pageId 页面未注册";
        return extra(item, path, [...keys, "pageId"]);
      }
      return extra(item, path, [...keys, "id", "groups"]) || checkGroups(item.groups, path + ".groups", true);
    }
    if (!text(item.property) || (properties && !properties.has(item.property))) return path + ".property 缺少或未知属性";
    keys.push("property");
    if (item.unit !== undefined && typeof item.unit !== "string") return path + ".unit 单位必须为字符串";
    switch (item.type) {
      case "info": return extra(item, path, [...keys, "unit"]);
      case "switch": return extra(item, path, keys);
      case "select": {
        const values = new Set<unknown>();
        if (!Array.isArray(item.options) || !item.options.length) return path + ".options 缺少选项";
        for (const [index, option] of item.options.entries()) {
          const at = path + ".options[" + index + "]";
          if (!object(option) || !text(option.label) || !scalar(option.value) || values.has(option.value))
            return at + " 选项无效或值重复";
          const error = extra(option, at, ["label", "value"]);
          if (error) return error;
          values.add(option.value);
        }
        return extra(item, path, [...keys, "options"]);
      }
      case "slider":
        if (!isSliderRange(item.min, item.max, item.step)) return path + " 滑杆范围或步长无效";
        if (item.commit !== undefined && item.commit !== "release" && item.commit !== "apply")
          return path + ".commit 仅支持 release 或 apply";
        return extra(item, path, [...keys, "unit", "min", "max", "step", "commit"]);
      default: return path + ".type 未知控件";
    }
  }
  function checkGroups(groups: unknown, path: string, nested: boolean): string | undefined {
    if (!Array.isArray(groups) || !groups.length) return path + " 缺少分组";
    for (const [i, group] of groups.entries()) {
      const at = path + "[" + i + "]";
      if (!object(group) || !text(group.title)) return at + ".title 缺少分组标题";
      if (!Array.isArray(group.items) || !group.items.length) return at + ".items 缺少设置项";
      const error = extra(group, at, ["title", "items"]);
      if (error) return error;
      for (const [j, item] of group.items.entries()) {
        const error = checkItem(item, at + ".items[" + j + "]", nested);
        if (error) return error;
      }
    }
  }
  if (!object(value) || value.version !== 1) return "version 仅支持设置声明 v1";
  return extra(value, "settings", ["version", "groups"]) || checkGroups(value.groups, "groups", false);
}

/** 纯数据检查不依赖产品运行时，未获准的页面由 visibleGroups 隐藏。 */
export function isSettings(value: unknown): value is Settings {
  return settingsError(value) === undefined;
}

/** 显示范围取产品声明和当前设备可读属性的交集，空分组、空子页不渲染。 */
export function visibleGroups(settings: Settings, read: readonly string[], pageIds: readonly string[] = []): Settings["groups"] {
  const allowed = new Set(read);
  const visible = (field: Field) => allowed.has(field.property);
  return settings.groups.map(group => {
    const items: (Field | SettingsPageSpec | ProductPageSpec)[] = [];
    for (const item of group.items) {
      if (item.type === "page") {
        const groups = item.groups.map(g => ({ ...g, items: g.items.filter(visible) })).filter(g => g.items.length);
        if (groups.length) items.push({ ...item, groups });
      } else if (item.type === "productPage") {
        if (pageIds.includes(item.pageId)) items.push(item);
      } else if (visible(item)) items.push(item);
    }
    return { title: group.title, items };
  }).filter(group => group.items.length);
}
