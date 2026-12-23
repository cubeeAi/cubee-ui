import { Fragment, type ReactNode } from "react";
import { Bell, Clock, Info, Palette, Power, SlidersHorizontal, Sun, SunMedium, Volume2, Wifi } from "lucide-react";
import type { Field, ProductPageSpec, Settings, SettingsPageSpec, SettingValue } from "./index.js";
import { InformationRow, SelectRow, NavigationRow, SettingsGroup, SliderRow, SwitchRow } from "./react.js";

const icons = { sun: Sun, brightness: SunMedium, power: Power, volume: Volume2,
  clock: Clock, palette: Palette, wifi: Wifi, bell: Bell, info: Info, sliders: SlidersHorizontal };

export interface SettingsFieldsProps {
  groups: Settings["groups"];
  telemetry: Record<string, unknown>;
  write: readonly string[];
  disabled?: boolean;
  /** 离线时仍可显示最近一次有效上报，禁止写入。 */
  offline?: boolean;
  sessionKey?: string;
  onWrite: (property: string, value: SettingValue) => unknown;
  onProductPage?: (page: ProductPageSpec) => void;
  renderField?: (field: Field, control: ReactNode) => ReactNode;
  onPage: (page: SettingsPageSpec) => void;
}

/** 将已授权的声明映射到公共控件。未知值不显示为零，写入意图仅回传给宿主。 */
export function SettingsFields({groups, telemetry, write, disabled, offline, onWrite, onPage, sessionKey, onProductPage, renderField}: SettingsFieldsProps) {
  return <>{groups.map((group, index) => <SettingsGroup key={JSON.stringify([sessionKey,group.title,index])} title={group.title}>
    {group.items.map((item, i) => {
      const Icon = item.icon && icons[item.icon];
      const icon = Icon && <Icon/>;
      if (item.type === "page") return <NavigationRow key={item.id} label={item.label} icon={icon} onClick={() => onPage(item)}/>;
      if (item.type === "productPage") return onProductPage && <NavigationRow key={item.pageId}
        label={item.label} icon={icon} onClick={() => onProductPage(item)}/>;
      const property = item.property;
      const value = Object.prototype.hasOwnProperty.call(telemetry, property) ? telemetry[property] : undefined;
      const readOnly = !!offline || !write.includes(property);
      const control = {label: item.label, icon, readOnly, disabled};
      const key = JSON.stringify([property, i, readOnly]);
      const change = (v: SettingValue) => { if (!disabled && !readOnly) return onWrite(property, v); };
      const content = (() => {
        switch (item.type) {
          case "info": {
            const known = typeof value === "string" || typeof value === "boolean" || Number.isFinite(value);
            return <InformationRow label={item.label} value={known ? String(value) + (item.unit ?? "") : "尚未同步"}/>;
          }
          case "switch": return <SwitchRow {...control} value={typeof value === "boolean" ? value : undefined} onChange={change}/>;
          case "select": return <SelectRow {...control} options={item.options}
            value={item.options.find(option => option.value === value)?.value} onChange={change}/>;
          case "slider": return <SliderRow {...control} status={offline ? "offline" : undefined} min={item.min} max={item.max} step={item.step}
            unit={item.unit} commit={item.commit} value={typeof value === "number" ? value : undefined} onConfirm={change}/>;
        }
      })();
      return <Fragment key={key}>{renderField ? renderField(item, content) : content}</Fragment>;
    })}
  </SettingsGroup>)}</>;
}
