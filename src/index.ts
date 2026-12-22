/** 当前产品可以在系统设置中声明的图标。声明入口不加载 React、样式或设备连接。 */
export const settingIcons = ["sun", "brightness", "power", "volume", "clock", "palette", "wifi", "bell", "info", "sliders"] as const;
export type SettingIcon = typeof settingIcons[number];
export type SettingValue = string | number | boolean;
export type Option = { label: string; value: SettingValue };
interface Label { label: string; icon?: SettingIcon }
export type Field = Label & { property: string } & (
  | { type: "info"; unit?: string }
  | { type: "switch" }
  | { type: "select"; options: readonly Option[] }
  | { type: "slider"; min: number; max: number; step?: number; unit?: string }
);
export type SettingsGroupSpec<T = Field> = { title: string; items: readonly T[] };
export type SettingsPageSpec = Label & { type: "page"; id: string; groups: readonly SettingsGroupSpec[] };
export type Settings = { version: 1; groups: readonly SettingsGroupSpec<Field | SettingsPageSpec>[] };

/** 只生成数据，宿主读取时独立校验。错误声明不会在导入详情模块时阻止原有 mount。 */
export function defineSettings<const T extends Settings>(settings: T): T {
  return settings;
}

const text = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const scalar = (v: unknown) => typeof v === "boolean" || typeof v === "string" || Number.isFinite(v);

/** 校验产品模块提供的版本和字段。只允许一级子页，导航由宿主负责，不接受 URL、脚本或 HTML。 */
export function isSettings(value: unknown): value is Settings {
  const pages = new Set<string>();
  function validItem(item: unknown, nested: boolean): boolean {
    if (!object(item) || !text(item.label) ||
        (item.icon !== undefined && !settingIcons.includes(item.icon as SettingIcon))) return false;
    if (item.type === "page") {
      if (nested || !text(item.id) || !/^[a-zA-Z0-9_-]+$/.test(item.id) || pages.has(item.id)) return false;
      pages.add(item.id);
      return validGroups(item.groups, true);
    }
    if (!text(item.property) || (item.unit !== undefined && typeof item.unit !== "string")) return false;
    switch (item.type) {
      case "info":
      case "switch": return true;
      case "select": {
        const values = new Set<unknown>();
        return Array.isArray(item.options) && item.options.length > 0 && item.options.every((option: unknown) => {
          if (!object(option) || !text(option.label) || !scalar(option.value) || values.has(option.value)) return false;
          values.add(option.value);
          return true;
        });
      }
      case "slider":
        return typeof item.min === "number" && typeof item.max === "number" &&
          Number.isFinite(item.min) && Number.isFinite(item.max) && item.min < item.max &&
          (item.step === undefined || (typeof item.step === "number" && Number.isFinite(item.step) && item.step > 0));
      default: return false;
    }
  }
  function validGroups(groups: unknown, nested: boolean): boolean {
    return Array.isArray(groups) && groups.length > 0 && groups.every(group =>
      object(group) && text(group.title) && Array.isArray(group.items) && group.items.length > 0 &&
      group.items.every((item: unknown) => validItem(item, nested)));
  }
  return object(value) && value.version === 1 && validGroups(value.groups, false);
}

/** 显示范围取产品声明和当前设备可读属性的交集，空分组、空子页不渲染。 */
export function visibleGroups(settings: Settings, read: readonly string[]): Settings["groups"] {
  const allowed = new Set(read);
  const visible = (field: Field) => allowed.has(field.property);
  return settings.groups.map(group => {
    const items: (Field | SettingsPageSpec)[] = [];
    for (const item of group.items) {
      if (item.type === "page") {
        const groups = item.groups.map(g => ({ ...g, items: g.items.filter(visible) })).filter(g => g.items.length);
        if (groups.length) items.push({ ...item, groups });
      } else if (visible(item)) items.push(item);
    }
    return { title: group.title, items };
  }).filter(group => group.items.length);
}
