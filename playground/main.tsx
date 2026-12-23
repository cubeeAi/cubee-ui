import {createRoot} from "react-dom/client";
import {useEffect,useRef,useState} from "react";
import {Box, ChevronDown, ExternalLink, Moon, Search, Sun, RotateCcw} from "lucide-react";
import {Icon, icons, ToastProvider, type IconName} from "../src/react";
import "../src/tokens.css";
import "../src/styles.css";
import "../src/datetime.css";
import "../src/controls.css";
import "../src/feedback.css";
import "./site.css";
import type {Demo, DemoProps} from "./catalog";
import base from "./base";
import dates from "./datetime";
import controls from "./controls";
import feedback from "./feedback";
import figma from "./figma.json";
import api from "./props.json";
import tokens from "../src/tokens.css?raw";

const components = [...base,...dates,...controls,...feedback];
const found = new Set(components.map(c=>c.name));
if (found.size !== components.length || figma.some(f=>!found.has(f.name))) throw Error("组件预览缺失或重复");
const foundations:Demo[] = [
  {name:"Tokens", title:"设计变量", category:"基础样式", description:"读取当前主题下的实际 CSS 值。", render:()=> <Tokens/>,example:".panel { background: var(--cui-surface); color: var(--cui-text); }"},
  {name:"Icon", title:"图标", category:"基础样式", description:"点击图标复制 TypeScript 示例。纯装饰图标自动隐藏朗读。",render:()=> <Icons/>,example:'<Icon name="lamp" label="台灯"/>'}
];
const catalog = [...foundations,...components].map(c=>{
  const source = figma.find(x=>x.name===c.name);
  const variants = [...new Set([...(source?.variants??[]),...(c.variants??[])])];
  return {...c, id: source?.id, variantIds:source?.variantIds, variants:variants.length?variants:["默认"]};
});
const groups = [...new Set(catalog.map(c=>c.category))];
const params = new URLSearchParams(location.search);
const defaultName = "DeviceSettingsPage";
const widths=[320,360,375,390,430,768,1024];
const isPage = (name:string) => name.endsWith("Page");
const propsDescriptions:Record<string,string>={
  value:"受控值或设备当前值",defaultValue:"非受控初值",onChange:"用户修改后回传新值",onClick:"触发操作",onConfirm:"提交当前选择",onCancel:"放弃本次操作",
  label:"可读名称",title:"标题",children:"自定义内容",icon:"图标插槽",description:"说明或摘要",hint:"标签右侧状态说明",disabled:"禁止操作",readOnly:"只读展示",loading:"处理中",
  status:"由调用方提供的状态",target:"待确认目标值",variant:"外观或行为变体",className:"附加样式类",style:"局部样式",open:"面板是否打开",
  onOpenChange:"请求切换面板可见性",error:"错误原因",onRetry:"显式重试",min:"下限",max:"上限",step:"步长",unit:"单位",options:"可选项",onBack:"返回上一层",
  onRefresh:"请求刷新",telemetry:"已授权的设备快照",read:"允许展示的属性",write:"允许写入的属性",onWrite:"提交指定属性的写入意图",
  backLabel:"返回文案",backAriaLabel:"返回按钮的朗读名称",headerActions:"右侧操作区",bottomActions:"底部操作区",contentClassName:"正文样式类",
  scrollRef:"正文滚动容器引用",name:"名称或图标标识",product:"产品显示名",image:"设备图片",online:"设备是否在线",type:"原生控件类型",action:"附加操作",
  selected:"是否选中",suffix:"输入框尾部内容",placeholder:"空值提示",required:"必填约束",container:"弹层挂载节点",trigger:"打开面板的触发元素",
  confirmLabel:"确认操作文案",cancelLabel:"取消操作文案",danger:"危险操作强调",confirmDisabled:"禁止确认",spec:"设备信息声明",commit:"松手或手动应用",
  sessionKey:"会话变化时重置草稿",identity:"设备摘要",fields:"设置声明与读写参数",pages:"注册的独立页面",onInfo:"打开设备信息",infoSummary:"信息页摘要",
  management:"管理操作区",subscribeBack:"订阅系统返回并提供解除函数",groups:"已过滤的设置分组",onPage:"打开声明子页",onProductPage:"请求进入产品子页",
  renderField:"自定义单项渲染",trailing:"行尾内容",panel:"对应内容面板",indeterminate:"部分选中",count:"当前数量",total:"总数",actions:"可用操作列表",
  format:"数值显示格式",defaultOpen:"非受控初始展开状态",footer:"底部补充内容",triggerRef:"触发元素引用",loadingLabel:"等待期间文案",samples:"按时间排列的采样",
  emptyLabel:"缺测提示",tone:"语义颜色",minLabel:"下限名称",maxLabel:"上限名称",blocked:"不可操作的方向或范围",position:"当前位置",today:"今天的本地日期",
  hasRecord:"当天是否有记录",adjacent:"是否在相邻月份",range:"日期所在区间",tabIndex:"键盘聚焦顺序",mode:"选择模式",records:"有记录的日期",recordLabel:"记录提示",
  onMonthChange:"可见月份变更",allowAll:"允许全选",startLabel:"起点名称",endLabel:"终点名称",precision:"选择精度",date:"本地日期",timeZoneLabel:"时区提示",
  validate:"返回业务校验结果",values:"可选数值",onStart:"请求启动",onPause:"请求暂停",onResume:"请求继续",start:"开始时刻",end:"结束时刻",endsNextDay:"是否跨日",
  items:"按显示顺序排列的数据",retryLabel:"重试文案",thumbnail:"缩略图",duration:"时长",missing:"内容是否缺失",onManage:"打开管理入口",manageLabel:"管理入口文案",
  statusLabel:"自定义阶段说明",empty:"空内容",currentVersion:"设备上报的当前版本",targetVersion:"目标固件版本",progress:"模块独立进度，未知时省略",
  modules:"独立模块及各自状态",notice:"升级期间提示",onComplete:"用户完成并离开结果页",completeLabel:"完成按钮文案",size:"图标尺寸",fallback:"图片不可用时显示的内容",
  rssi:"信号强度，单位 dBm",connected:"是否连接网络",showValue:"显示强度数值",hideUnknown:"隐藏缺测信号",optionLabel:"选项的朗读名称",item:"提示内容与语气",
  dismiss:"关闭当前提示",offline:"离线时只显示最近上报值",renderAction:"为已授权的非空信息添加操作",device:"本次授权范围内的设备快照",removalDisabled:"禁止移除或删除",settings:"产品设置声明"
};

function Tokens(){
  const style=getComputedStyle(document.documentElement);
  const keys=[...new Set([...tokens.matchAll(/(--cui-[\w-]+):/g)].map(m=>m[1]))];
  return <div className="token-list">{keys.map(key=>{
    const value=style.getPropertyValue(key).trim();
    return <div key={key}><i style={{backgroundColor:CSS.supports("color",value)?value:"transparent"}}/><code>{key}</code><span>{value}</span></div>;
  })}</div>;
}

function Icons(){
  const [hint,setHint]=useState("");
  return <><output>{hint}</output><div className="symbols">{(Object.keys(icons) as IconName[]).map(name=>
    <button key={name} onClick={async()=>{
      const example='<Icon name="'+name+'"/>';
      try { await navigator.clipboard.writeText(example); setHint("已复制 "+name); } catch { setHint(example); }
    }}><Icon name={name}/>{name}</button>)}</div></>;
}

/** 独立视口运行真实组件，使媒体查询、固定底栏和弹层使用所选设备宽度。 */
function Sample({name,params}: {name:string;params:URLSearchParams}) {
  const item=catalog.find(c=>c.name===name);
  const root=useRef<HTMLDivElement>(null);
  const variant=params.get("variant")||item?.variants[0]||"";
  // 并列图册不能争抢焦点，仅在单例画布中进入真实键盘焦点态。
  useEffect(()=>{
    if(!location.search.includes("gallery") && /焦点|聚焦/.test(variant))
      root.current?.querySelector<HTMLElement>('input,button,[tabindex="0"]')?.focus({preventScroll:true});
  },[variant]);
  if(!item) return <a href="./">返回组件目录</a>;
  const args:DemoProps={variant,label:params.get("label")||"",
    disabled:params.has("disabled"),customized:params.has("value"),value:Number(params.get("value")??65)};
  return <div className={"sample"+(isPage(name)?" page-example":"")} ref={root} data-node-id={item.variantIds?.[item.variants.indexOf(variant)]} data-name={name} data-variant={args.variant}>
    <ToastProvider>{item.render(args)}</ToastProvider>
  </div>;
}

function Guide(){
  const [search,filter]=useState("");
  const [selected,select]=useState(location.hash.slice(1)||defaultName);
  const [dark,toggle]=useState(params.get("theme")==="dark");
  const [width,resize]=useState(()=>matchMedia("(max-width: 520px)").matches?0:390);
  const [variant,choose]=useState("");
  const [value,change]=useState<number>();
  const [label,rename]=useState("");
  const [disabled,lock]=useState(false);
  const [version,reset]=useState(0);
  const [menu,expand]=useState(false);
  const item=catalog.find(c=>c.name===selected)??catalog.find(c=>c.name===defaultName)!;
  const active=variant||item.variants[0];
  const nodeId=item.variantIds?.[item.variants.indexOf(active)]??item.id;
  const theme=dark?"dark":"light";
  const codeName=item.name==="ActionButton"?"Button":item.name;
  const endpoint=["DeviceDeleteRow","DeviceSharingSettingsGroup","ConsoleSettingsPage"].includes(codeName)?"console":"react";
  const list=api[codeName as keyof typeof api]??[];
  const query=new URLSearchParams({sample:item.name,theme,variant:active,label});
  if(value!==undefined)query.set("value",String(value));
  if(disabled)query.set("disabled","1");
  const url="?"+query.toString();
  const matches=catalog.filter(c=>(c.name+c.title+c.category).toLowerCase().includes(search.trim().toLowerCase()));
  function restore(){choose("");change(undefined);rename("");lock(false);reset(i=>i+1);}
  useEffect(()=>{
    function navigate(){select(location.hash.slice(1)||defaultName);restore();expand(false);window.scrollTo(0,0);}
    window.addEventListener("hashchange",navigate);
    return ()=>window.removeEventListener("hashchange",navigate);
  },[]);
  useEffect(()=>{document.documentElement.dataset.cuiTheme=theme;},[theme]);
  return <div className="guide" data-cui-theme={theme}>
    <header className="mast">
      <a href="#DeviceSettingsPage"><Box size={28}/>Cubee UI</a>
      <button className="menu-toggle" onClick={()=>expand(!menu)} aria-expanded={menu}>目录<ChevronDown size={16}/></button>
      <span>雾青组件图册</span>
      <button onClick={()=>toggle(!dark)}>{dark?<Sun/>:<Moon/>}{dark?"浅色":"深色"}</button>
    </header>
    <nav className={menu?"expanded":""} aria-label="组件目录">
      <label className="search"><Search size={18}/><input placeholder="搜索组件" aria-label="搜索组件" type="search" value={search} onChange={e=>filter(e.target.value)}/></label>
      {!matches.length && <p>没有匹配的组件</p>}
      {groups.map(group=>{
        const items=matches.filter(c=>c.category===group);
        return items.length>0 && <section key={group}><h2>{group}</h2>{items.map(c=>
          <a key={c.name} aria-current={c===item?"page":undefined} href={"#"+c.name} onClick={()=>expand(false)}>{c.title}<small>{c.name}</small></a>)}</section>;
      })}
    </nav>
    <main>
      <div className="heading"><div><small>{item.category}</small><h1>{item.title} <code>{item.name}</code></h1></div>
        {nodeId && <a href={"https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id="+nodeId.replace(":","-")} target="_blank" rel="noreferrer">Figma <ExternalLink size={16}/></a>}</div>
      <p>{item.description}</p>
      <div className="workbench">
        <div className="canvas">
          <div className="tools"><label>画布 <select value={width} onChange={e=>resize(Number(e.target.value))}><option value={0}>自适应</option>{widths.map(w=><option key={w} value={w}>{w} px</option>)}</select></label>
            <a href={"?gallery=1&theme="+theme}>组件总览</a>
            <a href={"?gallery=1&variants=all&theme="+theme}>全部变体</a>
            <a href={url} target="_blank" rel="noreferrer">独立预览 <ExternalLink size={16}/></a></div>
          <div className="stage"><iframe key={version} width={width || "100%"} height={isPage(item.name)?844:600} title={item.title+"预览"} src={url}/></div>
        </div>
        <aside className="params">
          <div className="tools"><h2>示例参数</h2><button onClick={restore}><RotateCcw size={16}/>重置</button></div>
          <label>状态与变体<select value={active} onChange={e=>choose(e.target.value)}>{item.variants.map(v=><option key={v}>{v}</option>)}</select></label>
          {item.category!=="基础样式" && <>
            <label>自定义文案<input value={label} placeholder="使用示例文案" onChange={e=>rename(e.target.value)}/></label>
            <label>示例数值 · {value ?? "图册默认"}<input type="range" min="0" max="100" value={value ?? 65} onChange={e=>change(Number(e.target.value))}/></label>
            <label className="lock"><input type="checkbox" checked={disabled} onChange={e=>lock(e.target.checked)}/>禁用操作</label>
            <small>参数只作用于支持该属性的示例。悬停、按下和焦点请在画布内操作。</small>
          </>}
          <h2>TypeScript</h2>
          <pre>{item.name==="Tokens"?item.example:'import { '+(codeName==="Toast"?"ToastProvider, useToast":codeName)+' } from "@cubee-slide/cubee-ui/'+endpoint+'";\n\n'+item.example}</pre>
        </aside>
      </div>
      {list.length>0 && <section className="properties"><h2>Props 与事件</h2>
        <p>星号表示必填。原生透传属性仅列常用项，联合类型按当前模式使用。</p>
        {list.map(row=><div key={row.key}><strong>{row.key}{row.required?" *":""}</strong><code>{row.type}</code><span>{row.doc || propsDescriptions[row.key] || row.key}</span></div>)}
      </section>}
    </main>
  </div>;
}
/** 按类别并列查看全部控件。整页组件使用自己的滚动容器。 */
function Gallery(){
  return <div className="catalog">{groups.map(group=><section key={group}>
    <h2>{group}</h2><div className="gallery">{catalog.filter(c=>c.category===group).map(c=>
      (params.get("variants")==="all" ? c.variants : [c.variants[0]]).map(variant=>{
        const query=new URLSearchParams(params);
        query.set("variant",variant);
        return <article key={c.name+"-"+variant}><a href={(params.get("theme")==="dark"?"?theme=dark":"./")+"#"+c.name}>{c.title} · {c.name} · {variant}</a>
          <Sample name={c.name} params={query}/>
        </article>;
      }))}</div>
  </section>)}</div>;
}
const sampleName=params.get("sample");
document.documentElement.dataset.cuiTheme=params.get("theme")??"light";
createRoot(document.getElementById("root")!).render(params.has("gallery")?<Gallery/>:sampleName?<Sample params={params} name={sampleName}/>:<Guide/>);
