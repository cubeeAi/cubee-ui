import {useState} from "react";
import {ArrowRight, CheckCircle2, ChevronRight, CircleX, Cloud, CloudOff, ExternalLink, LayoutGrid,
  LockKeyhole, Radio, SlidersHorizontal, ToggleRight, UnlockKeyhole, Wifi, WifiOff} from "lucide-react";
import {Lamp} from "../examples/lamp/device.jsx";
import {settings} from "../examples/lamp/settings.js";
import {lampRows} from "./rows.jsx";
import markup from "../examples/lamp/index.html?raw";
import declaration from "../examples/lamp/settings.js?raw";
import device from "../examples/lamp/device.jsx?raw";
import entry from "../examples/lamp/main.jsx?raw";
import rows from "./rows.jsx?raw";
import manifest from "../examples/lamp/package.json";
import {Code, Syntax} from "./code";

export const version = manifest.dependencies["@cubee-slide/cubee-ui"];
const install = "npm install --save-exact "+Object.entries(manifest.dependencies).map(([name,v])=>name+"@"+v).join(" ") +
  "\nnpm install -D --save-exact vite@"+manifest.devDependencies.vite;
const fields = [
  {id:"auto", name:"SwitchRow", label:"自动调光", icon:ToggleRight, detail:"用布尔值切换开关"},
  {id:"mode", name:"SelectRow", label:"灯光模式", icon:LayoutGrid, detail:"在阅读和夜间模式间切换"},
  {id:"brightness", name:"SliderRow", label:"亮度调节", icon:SlidersHorizontal, detail:"松手后提交 0 到 100 的数值"}
];

/** 工具栏改变会话条件，修改下一次回执时保留已确认值和待重试目标。 */
export function Simulator({react=false, home=false}:{react?:boolean; home?:boolean}){
  const [online, connect] = useState(true);
  const [writable, authorize] = useState(true);
  const [synced, sync] = useState(true);
  const [fail, reject] = useState(false);
  const controls = [
    {label:online?"在线":"离线", icon:online?Wifi:WifiOff, active:!online, click:()=>connect(!online)},
    {label:writable?"可写":"只读", icon:writable?UnlockKeyhole:LockKeyhole, active:!writable, click:()=>authorize(!writable)},
    {label:synced?"已上报":"未同步", icon:synced?Cloud:CloudOff, active:!synced, click:()=>sync(!synced)},
    {label:fail?"写入失败":"写入成功", icon:fail?CircleX:CheckCircle2, active:fail, click:()=>reject(!fail)}
  ];
  return <section className="simulator" aria-label="台灯模拟器">
    <div className="phone">
      <Lamp settings={react?undefined:settings} online={online} writable={writable} synced={synced} fail={fail}>
        {react?lampRows:undefined}
      </Lamp>
    </div>
    <div className="conditions" role="group" aria-label="切换模拟状态">
      {controls.map(({label,icon:Icon,active,click},index)=>
        <button key={index} aria-pressed={active} onClick={click}><Icon size={16}/>{label}</button>)}
    </div>
    {!home && <p className="simulation-hint" role="status">{!synced?"等待设备上报，所有控件暂停写入。":
      !online || !writable?"仅展示最近一次上报，不能写入。":
      fail?"下一次写入将失败。切回“写入成功”后，可重试原目标。":"本地模拟 · 写入后等待 800 ms 确认"}</p>}
  </section>;
}

/** 组件入口和示例中的属性一一对应，直达同一份图册。 */
function Fields({home=false}:{home?:boolean}){
  return <div className={home?"field-cards":"field-links"}>{fields.map(({id,name,label,icon:Icon,detail})=>
    <a key={id} href={"#"+name}>
      <span className="field-icon"><Icon size={22}/></span>
      <span><b>{label}</b> <code>{home?name:id}</code>{!home && <small>{detail}</small>}</span>
      <ChevronRight size={18}/>
    </a>)}</div>;
}

/** 首页保留完整可操作的设置页，预览只在浏览器内读写。 */
export function Home(){
  return <main className="home">
    <section className="hero">
      <div className="intro">
        <h1>Cubee <em>UI</em><small>v{version}</small></h1>
        <h2>面向智能设备的 React 组件库</h2>
        <p>用设置声明或 React 组件搭建设备界面。<br/>从一盏台灯开始，试试调光、切换模式和模拟写入。</p>
        <div className="ctas">
          <a href="#guide">快速开始 <ArrowRight size={18}/></a>
          <a href="#SliderRow"><LayoutGrid size={18}/>浏览组件</a>
        </div>
        <Code compact title="安装命令" source={"npm i @cubee-slide/cubee-ui@"+version}/>
      </div>
      <div className="showcase"><Simulator home/></div>
    </section>
    <section className="featured">
      <div className="line"><h2>台灯用到的组件</h2><a href="#lamp">查看完整示例 <ArrowRight size={16}/></a></div>
      <Fields home/>
    </section>
  </main>;
}

const consoleCode = `import React from "react";
import { mountProduct, ConsoleSettingsPage } from "@cubee-slide/cubee-ui/console";
import "@cubee-slide/cubee-ui/styles.css";
import { settings } from "./settings.js";

export { settings };
export const mount = mountProduct(({ device }) => (
  <ConsoleSettingsPage device={device} settings={settings}/>
));`;

/** 合并示例入口和行定义，复制到空目录时只需要公开依赖及页面自身的文件。 */
function source(react:boolean){
  const main=entry.replace('import { settings } from "./settings.js";',react?rows.replace('import React from "react";',"").trim():declaration.trim());
  return (react?main.replace("<Lamp settings={settings}/>","<Lamp>{lampRows}</Lamp>"):main).trim();
}

/** 快速开始和设备示例共用台灯实现，代码和预览一起切换。 */
export function Tutorial({guide,theme}:{guide:boolean;theme:string}){
  const [react, change] = useState(false);
  const [preview, show] = useState(false);
  return <main className={"tutorial split"+(preview?" previewing":"")}>
    <div className="mobile-bar">
      <div className="switcher"><button aria-pressed={!preview} onClick={()=>show(false)}>文档</button>
        <button aria-pressed={preview} onClick={()=>show(true)}>预览</button></div>
      <Syntax react={react} change={change}/>
    </div>
    <article className="document">
      <small className="eyebrow">{guide?"使用指南":"设备示例"} / v{version}</small>
      <h1>{guide?"快速开始":"智能台灯"}</h1>
      {guide?<><p>准备 Node.js 22 和 npm。在空目录运行以下命令，用 Vite 启动一盏本地台灯，无需登录或连接设备。</p>
        <h2>1. 安装依赖</h2>
        <Code title="终端" source={"npm init -y\n"+install}/>
        <h2>2. 创建页面</h2>
        <p>按文件名保存以下三个文件。入口只需引入一次 <code>@cubee-slide/cubee-ui/styles.css</code>。页面容器使用弹性布局，让设置页占满视口。</p>
        <Code title="index.html" source={markup.trim()}/>
      </>:<><p>将设备上报的三个属性绑定到控件。点击下方任意一行查看对应的组件文档。</p>
        <Fields/>
        <h2>验证设备回执</h2>
        <p>将“写入成功”切到“写入失败”，再调节亮度。失败时设备值保持不变。切回成功后点击重试，收到回执才更新亮度。切到未同步时，开关、模式和亮度均不显示推测值。</p>
        <a href="#guide">从空目录运行此示例 <ArrowRight size={16}/></a>
        <h2>台灯源码</h2></>}
      <div className="desktop-syntax"><Syntax react={react} change={change}/></div>
      <p>{react?"用 /react 里的三个受控组件自定义排版。value 来自已确认的上报，回调只提交目标。":"用包根的 defineSettings 声明分组和属性。DeviceSettingsPage 按读取和写入权限生成控件。"}</p>
      <Code title="main.jsx" source={source(react)}/>
      <p>本地宿主模拟设备回执。调整 Lamp 的 online、writable、synced 和 fail 可以复现工具栏中的状态。</p>
      <Code title="device.jsx" source={device.trim()}/>
      {guide && <>
        <h2>3. 启动预览</h2>
        <Code title="终端" source="npx vite --host 127.0.0.1"/>
        <p>打开终端显示的地址，拖动亮度滑杆，等待确认后查看新值。<a href="#lamp">试试离线与失败重试</a></p>
        <h2>接入 Cubee 控制台</h2>
        <p>只扩展已有设置页时，把下面的声明从产品入口导出，保留原有 mount。声明本身不加载 React 或 CSS。产品清单和设备授权需涵盖 auto、mode、brightness 的相应读写权限。</p>
        <Code title="settings.js" source={declaration.trim()}/>
        <p>独立产品需要 SDK 会话、导航和设备管理时使用 /console。下面的入口由平台传入 SDK，替换本地模拟宿主。仅在此场景追加安装以下依赖。</p>
        <Code title="终端" source="npm install --save-exact @cubee-slide/cubee-console-sdk@2.1.0 react-router-dom@7.18.4"/>
        <Code title="detail.jsx" source={consoleCode}/>
      </>}
    </article>
    <aside className="preview lamp-preview">
      <div className="line"><strong><Radio size={17}/>实时预览</strong><a href={"?sample=Lamp&theme="+theme+(react?"&react=1":"")} target="_blank" rel="noreferrer">独立预览 <ExternalLink size={15}/></a></div>
      <Simulator react={react}/>
    </aside>
  </main>;
}
