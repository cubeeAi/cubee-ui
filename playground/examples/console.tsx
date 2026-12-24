import { defineSettings } from "@cubee-slide/cubee-ui";
import { type DetailProps, DeviceDeleteRow, DeviceIdentityCard,
  DeviceSharingSettingsGroup, ConsoleSettingsPage } from "@cubee-slide/cubee-ui/console";

/** 在 mountProduct 挂载的详情组件里直接用 DetailProps。这里从 device 取名称、图片和在线状态。手工组装这些字段请使用 /react 的同名组件。 */
export function ConsoleDeviceIdentityCardExample({device, ProductImage}: Pick<DetailProps, "device" | "ProductImage">) {
  return <DeviceIdentityCard device={device} product="阅读台灯"
    ProductImage={ProductImage}/>;
}

/** 在 mountProduct 提供的 SDK 和 Toast 上下文中单独展示删除入口。已绑定机主点击后进入宿主确认页，组件本身不删除设备。 */
export function DeviceDeleteRowExample({device}: Pick<DetailProps, "device">) {
  return <DeviceDeleteRow device={device}/>;
}

/** 作为 mountProduct 的详情内容使用。机主分支给删除行传递设备，直接分享的接收者只会看到符合条件的移除入口。 */
export function DeviceSharingSettingsGroupExample({device}: Pick<DetailProps, "device">) {
  return <DeviceSharingSettingsGroup device={device}>
    <DeviceDeleteRow/>
  </DeviceSharingSettingsGroup>;
}

/** 在 mountProduct 的详情组件中使用，属性 auto 需与产品物模型一致。页面从当前 SDK 读取权限并发起真实写入。右侧预览使用本地宿主。 */
export function ConsoleSettingsPageExample({device, onRefresh}: Pick<DetailProps, "device" | "onRefresh">) {
  const settings = defineSettings({groups:[{title:"灯光", items:[
    {type:"switch", property:"auto", label:"自动调光"}
  ]}]});
  return <ConsoleSettingsPage device={device} settings={settings}
    infoSummary={device.model ?? "设备详情"} onRefresh={onRefresh}/>;
}
