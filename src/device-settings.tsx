import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Info } from "lucide-react";
import { useBrowserLayoutEffect } from "./intent.js";
import { settingsError, visibleGroups, type Settings } from "./index.js";
import { ConfirmDialog, NavigationRow, SettingsBack, SettingsFields, SettingsGroup, SettingsPage,
  StatusView, type SettingsFieldsProps, type SettingsPageProps } from "./react.js";

export interface ProductPageProps {
  onBack: () => void;
  setDirty: (dirty: boolean) => void;
}

/** 页面组件独立注册，声明中只引用 id。canOpen 由当前宿主按会话与能力判断。 */
export interface ProductPage {
  id: string;
  canOpen: () => boolean;
  component: ComponentType<ProductPageProps>;
}

export interface DeviceSettingsPageProps extends Omit<SettingsPageProps, "title" | "children" | "scrollRef"> {
  title?: string;
  sessionKey: string;
  identity: ReactNode;
  fields?: Omit<SettingsFieldsProps, "groups" | "onPage" | "onProductPage" | "sessionKey"> & {
    settings: Settings; read: readonly string[];
  };
  pages?: readonly ProductPage[];
  children?: ReactNode;
  onInfo?: () => void;
  infoSummary?: string;
  management?: ReactNode;
  subscribeBack?: (handler: () => boolean) => () => void;
}

/** 会话变化时连同产品画布、草稿、弹窗和返回处理一起卸载。 */
export function DeviceSettingsPage(props: DeviceSettingsPageProps) {
  return <SettingsSession key={props.sessionKey} {...props}/>;
}

/** 只保存页面标识，每次渲染重新取已获准的声明。首页保留在原位置以恢复滚动和编辑状态。 */
function SettingsSession({title = "设置", identity, fields, pages = [], children, onInfo, infoSummary,
  management, subscribeBack, ...layout}: DeviceSettingsPageProps) {
  const [current, setCurrent] = useState<string>();
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const origin = useRef<HTMLElement | null>(null);
  const error = fields && settingsError(fields.settings, {pageIds: pages.map(page => page.id)});
  const available = pages.filter(page => page.canOpen());
  const groups = fields && !error ? visibleGroups(fields.settings, fields.read, available.map(page => page.id)) : [];
  const item = groups.flatMap(group => group.items).find(item =>
    item.type === "page" ? item.id === current : item.type === "productPage" && item.pageId === current);
  const Page = item?.type === "productPage" ? available.find(page => page.id === current)?.component : undefined;

  function open(id: string) {
    origin.current = document.activeElement as HTMLElement | null;
    setCurrent(id);
  }
  function leave() {
    setConfirm(false);
    setDirty(false);
    setCurrent(undefined);
  }
  function back() {
    if (confirm) setConfirm(false);
    else if (dirty) setConfirm(true);
    else if (current) leave();
    else layout.onBack?.();
  }
  // 等弹框释放焦点约束后，再把焦点交回原入口。
  useEffect(() => {
    if (current && !item) leave();
    if (!current && origin.current) {
      origin.current.focus({preventScroll:true});
      origin.current = null;
    }
  }, [current, !!item]);
  useBrowserLayoutEffect(() => subscribeBack?.(() => {
    if (!current && !layout.onBack) return false;
    back();
    return true;
  }), [subscribeBack, current, confirm, dirty, layout.onBack]);

  return <SettingsBack.Provider value={subscribeBack}>
    <div className="cui-settings-home" hidden={!!item}>
      <SettingsPage title={title} {...layout}>
        {identity}
        {error ? <StatusView status="error">{error}</StatusView> : fields && <SettingsFields {...fields} groups={groups}
          disabled={fields.disabled || !!item} onPage={page => open(page.id)}
          onProductPage={page => { if (available.find(p => p.id === page.pageId)?.canOpen()) open(page.pageId); }}/>}
        {children}
        {onInfo && <SettingsGroup title="设备"><NavigationRow label="设备信息" icon={<Info/>}
          description={infoSummary} onClick={onInfo}/></SettingsGroup>}
        {management}
      </SettingsPage>
    </div>
    {item?.type === "page" && fields && <SettingsPage title={item.label} onBack={back}>
      <SettingsFields {...fields} groups={item.groups} onPage={page => open(page.id)}/>
    </SettingsPage>}
    {Page && <Page onBack={back} setDirty={setDirty}/>}
    <ConfirmDialog open={confirm} onOpenChange={setConfirm} title="放弃未保存的修改？"
      description="返回后将丢弃本页的修改。" cancelLabel="继续编辑" confirmLabel="放弃修改" danger onConfirm={leave}/>
  </SettingsBack.Provider>;
}
