import type {ControlStatus} from "../src/react";
import type {Field} from "../src/index";
import type {Demo, DemoProps} from "./catalog";

export const modes = [{label:"阅读",value:"read"},{label:"夜间",value:"night"}];

/** 文档代码与图册用相同的边界值和初始回执，区分默认值与手动覆盖。 */
export function initialLevel(name:string, {variant:v, value, customized}:DemoProps){
  return name==="NumberWheel"?(v==="当前值"?46:50):v==="已确认"&&!customized?66:v==="下限"?0:v==="上限"?100:v==="小数"?42.5:value;
}

export function intentState(v:string, settled:boolean, loading:boolean){
  const status: ControlStatus = settled?"idle":["预览","手动草稿","手动失败"].includes(v)?"editing":v==="离线"?"offline":v==="同步中"?"syncing":v==="发送中"?"submitting":
    loading?"pending":v==="已确认"?"confirmed":v==="结果未知"?"timeout":"idle";
  const error = settled?undefined:v==="拒绝"?"设备拒绝了调整":v==="失败"?"模式未切换，请重试":
    v==="手动失败"?"应用失败，已保留目标值。":v==="结果未知"?"暂未确认结果，请先同步设备状态。":
    /设备拒绝|提交失败/.test(v)?"设备拒绝了调整，请检查后重试。":undefined;
  return {status,error};
}

/** 声明只包含物模型和控件定义，状态、错误和回调留给 React 宿主。 */
export function fieldCode(name:string, props:DemoProps){
  const {variant:v,label,disabled}=props;
  const level=initialLevel(name,props);
  const {status,error}=intentState(v,false,v.includes("等待"));
  let field:Field;
  let value:unknown;
  switch(name){
    case "SwitchRow":
      field={type:"switch",property:"auto",icon:"sun",label:label||"自动调光"};
      value=v==="未知"?null:v!=="关";
      break;
    case "SelectRow":
      field={type:"select",property:"mode",icon:"palette",label:label||"灯光模式",options:modes};
      value=v==="未知"?null:v==="夜间"?"night":"read";
      break;
    case "SliderRow":
      field={type:"slider",property:"brightness",icon:"brightness",label:label||(v==="长标题"?"夜间自动调光亮度上限":"亮度"),
        min:0,max:100,step:v==="小数"?0.5:1,unit:"%",commit:v.startsWith("手动")?"apply":"release"};
      value=v==="未上报"?undefined:level;
      break;
    case "InformationRow":
      field={type:"info",property:v==="文本"?"model":v==="缺测"?"version":"sn",label:label||(v==="文本"?"设备型号":v==="缺测"?"固件版本":"序列号")};
      value=v==="文本"?"CB-LGT-001":v==="缺测"?null:"CBL9K2A074";
      break;
    default:return;
  }

  const declaration=`import { defineSettings } from "@cubee-slide/cubee-ui";

export const settings = defineSettings({
  groups: [{ title: "${field.type==="info"?"设备":"灯光"}", items: [
    ${JSON.stringify(field,null,2).replace(/\n/g,"\n    ")}
  ] }]
});`;
  const {type,property,icon,...attributes}=field;
  const lines=Object.entries(attributes).map(([key,val])=>"    "+key+"={"+JSON.stringify(val)+"}");
  if(icon) lines.push(`    icon={<Icon name="${icon==="brightness"?"sun-medium":icon}"/>}`);
  if(type!=="info"){
    if(disabled||v==="禁用") lines.push("    disabled");
    if(v==="只读"||v==="禁用") lines.push("    readOnly");
    if(status!=="idle") lines.push(`    status="${status}"`);
    if(type==="slider" && ["pending","submitting","syncing","editing"].includes(status)) lines.push(`    target={${Math.min(100,level+1)}}`);
    if(error) lines.push(`    error="${error}"`);
    lines.push(`    ${type==="slider"?"onConfirm":"onChange"}={setValue}`);
  }
  const imports=icon?", Icon":v==="可复制"?", Button":"";
  if(v==="可复制") lines.push('    action={<Button variant="text" onClick={() => navigator.clipboard.writeText(value)}>复制</Button>}');
  const react=`import React from "react";
import { ${name}${imports} } from "@cubee-slide/cubee-ui/react";
import "@cubee-slide/cubee-ui/styles.css";

export default function Example() {
  const [value${type==="info"?"":", setValue"}] = React.useState(${JSON.stringify(value)});
  return <${name}
${lines.join("\n")}
    value={value}/>;
}`;
  return {react,declaration};
}

/** 其余示例沿用各分册的用法片段，管理组件从控制台入口导入。 */
export function reactSnippet(item:Demo,codeName:string){
  if(item.name==="Tokens") return item.example;
  const endpoint=["DeviceDeleteRow","DeviceSharingSettingsGroup","ConsoleSettingsPage"].includes(codeName)?"console":"react";
  const imports=codeName==="Toast"?"ToastProvider, useToast":codeName;
  return `import { ${imports} } from "@cubee-slide/cubee-ui/${endpoint}";
import "@cubee-slide/cubee-ui/styles.css";

${item.example}`;
}
