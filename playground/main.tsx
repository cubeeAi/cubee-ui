import {createRoot} from "react-dom/client";
import {useEffect,useRef,useState} from "react";
import {ChevronDown, ExternalLink, Github, Menu, Moon, Search, Sun, RotateCcw, X, Smartphone, SlidersHorizontal} from "lucide-react";
import {Icon, icons, ToastProvider, type IconName} from "../src/react";
import "../src/tokens.css";
import "../src/styles.css";
import "../src/datetime.css";
import "../src/controls.css";
import "../src/feedback.css";
import "../src/live-player.css";
import "./site.css";
import {Code, Syntax} from "./code";
import {Home, Tutorial, Simulator, version} from "./lamp";
import {codeVariant, fieldCode} from "./snippets";
import * as basicExamples from "./examples/base";
import * as controlExamples from "./examples/controls";
import * as dateExamples from "./examples/datetime";
import * as feedbackExamples from "./examples/feedback";
import * as settingsExamples from "./examples/settings";
import cube from "./cube.svg";
import type {Demo, DemoProps} from "./catalog";
import base from "./base";
import dates from "./datetime";
import controls from "./controls";
import feedback from "./feedback";
import figma from "./figma.json";
import api from "./props.json";
import tokens from "../src/tokens.css?raw";

const components = [...base,...dates,...controls,...feedback];
// 直接执行文档展示的 TSX 函数。控制台组件由独立的本地宿主提供设备参数。
const examples = {...basicExamples,...controlExamples,...dateExamples,...feedbackExamples,...settingsExamples};
const found = new Set(components.map(c=>c.name));
if (found.size !== components.length || figma.some(f=>!found.has(f.name))) throw Error("组件预览缺失或重复");
const foundations:Demo[] = [
  {name:"Tokens", title:"设计变量", category:"基础样式", description:"读取当前主题下的实际 CSS 值。", render:()=> <Tokens/>},
  {name:"Icon", title:"图标", category:"基础样式", description:"点击图标复制 TypeScript 示例。纯装饰图标自动隐藏朗读。",render:()=> <Icons/>}
];
const catalog = [...foundations,...components].map(c=>{
  const source = figma.find(x=>x.name===c.name);
  const variants = [...new Set([...(source?.variants??[]),...(c.variants??[])])];
  return {...c, id: source?.id, fileKey:source?.fileKey ?? "3LZqhiWg0ftFcmZXhzCHNA",
    variantIds:source?.variantIds, variants:variants.length?variants:["默认"]};
});
const groups = [...new Set(catalog.map(c=>c.category))];
const params = new URLSearchParams(location.search);
const defaultName = "SliderRow";
const widths=[320,360,375,390,430,768,1024];
const isPage = (name:string) => name.endsWith("Page");

// 目录包含设计稿名称。显示和复制代码时使用实际包入口与导出名称。
type Row = {key:string; type:string; required:boolean; doc:string; callback:boolean};
type ReferenceDoc = {usage:string; source?:string; rows:Row[]; entry:string; name:string; native:boolean; interaction?:string};
const references:Record<string,ReferenceDoc> = api;
if (Object.keys(api).some(id=>!catalog.some(item=>item.name===id)) ||
    catalog.some(item=>item.name!=="Tokens" && !references[item.name])) throw Error("组件目录与文档不匹配");

/** 区分事件、渲染回调和普通属性。保留长枚举的完整可选值，按需展开。 */
function Parameters({doc}:{doc:ReferenceDoc}) {
  const events = doc.rows.filter(row=>row.callback);
  const props = doc.rows.filter(row=>!row.callback);
  function entries(list:Row[]) {
    return <dl>{list.map(row=><div key={row.key}>
      <dt><strong>{row.key}</strong>{row.required && <small>必填</small>}</dt>
      <dd>{row.type.length>150
        ? <details><summary>查看全部可选值</summary><code>{row.type}</code></details>
        : <code>{row.type}</code>}
        <span>{row.doc}</span></dd>
    </div>)}</dl>;
  }
  return <section className="properties">
    <h2 id="events">事件与回调</h2>
    {events.length ? entries(events) : <p>{doc.interaction}</p>}
    <h2 id="props">属性</h2>
    {doc.native && <p>这里列出组件属性和常用的原生属性与事件。其他透传项可查看对应 HTML 元素的 React 类型。</p>}
    {entries(props)}
  </section>;
}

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
  const Example=variant===codeVariant && examples[(name+"Example") as keyof typeof examples];
  return <div className={"sample"+(isPage(name)?" page-example":"")} ref={root} data-node-id={item.variantIds?.[item.variants.indexOf(variant)]} data-name={name} data-variant={args.variant}>
    <ToastProvider>{Example?<Example/>:item.render(args)}</ToastProvider>
  </div>;
}

type Item = typeof catalog[number];
const links = [
  ["", "首页"], ["guide","指南"], [defaultName,"组件"], ["lamp","设备示例"]
];

/** 站内文档通过哈希切换。外部文档另开标签页，保留当前组件的模拟状态。 */
function Site(){
  const [selected,select]=useState(location.hash.slice(1));
  const [dark,toggle]=useState(params.get("theme")==="dark");
  const [menu,expand]=useState(false);
  const theme=dark?"dark":"light";
  const item=catalog.find(c=>c.name===selected);
  const tutorial=selected==="guide" || selected==="lamp";
  const active=item?defaultName:tutorial?selected:"";
  useEffect(()=>{
    function navigate(){select(location.hash.slice(1));expand(false);window.scrollTo(0,0);}
    function escape(event:KeyboardEvent){if(event.key==="Escape") expand(false);}
    window.addEventListener("hashchange",navigate);
    window.addEventListener("keydown",escape);
    return ()=>{
      window.removeEventListener("hashchange",navigate);
      window.removeEventListener("keydown",escape);
    };
  },[]);
  useEffect(()=>{
    document.documentElement.dataset.cuiTheme=theme;
    const url=new URL(location.href);
    if(dark) url.searchParams.set("theme","dark");
    else url.searchParams.delete("theme");
    history.replaceState(null,"",url);
  },[theme]);
  useEffect(()=>{
    document.title=(item?item.title+" "+item.name:selected==="guide"?"快速开始":selected==="lamp"?"智能台灯":"智能设备组件库")+" · Cubee UI";
  },[selected]);
  return <>
    <header className="mast">
      <div>
        <a className="brand" href="#" onClick={()=>expand(false)}><img src={cube} alt=""/>Cubee UI</a>
        <nav aria-label="站点导航" className={menu?"expanded":""}>
          {links.map(([name,label])=><a href={"#"+name} key={name} aria-current={name===active?"page":undefined}
            onClick={()=>expand(false)}>{label}</a>)}
          <a href="https://cubeeai.github.io/cubee-console-sdk/" target="_blank" rel="noreferrer" onClick={()=>expand(false)}>控制台 SDK <ExternalLink size={14} aria-hidden/></a>
          <a href="https://cubeeai.github.io/cubee-product-tools/" target="_blank" rel="noreferrer" onClick={()=>expand(false)}>产品工具 <ExternalLink size={14} aria-hidden/></a>
        </nav>
        <div className="utilities">
          <span>v{version}</span>
          <button aria-label={dark?"切换浅色":"切换深色"} onClick={()=>toggle(!dark)}>{dark?<Sun/>:<Moon/>}</button>
          <a href="https://github.com/cubeeAi/cubee-ui" target="_blank" rel="noreferrer" aria-label="GitHub 仓库"><Github/></a>
          <button className="menu-toggle" aria-label="站点导航" aria-expanded={menu} onClick={()=>expand(!menu)}>{menu?<X/>:<Menu/>}</button>
        </div>
      </div>
    </header>
    {item?<Reference item={item} theme={theme}/>:tutorial?<Tutorial key={selected} guide={selected==="guide"} theme={theme}/>:<Home/>}
  </>;
}

/** 目录搜索同时匹配中文、导出名和分类。窄屏在选中或按 Escape 后收起目录。 */
function Reference({item,theme}:{item:Item; theme:string}){
  const [search,filter]=useState("");
  const [menu,expand]=useState(false);
  const [preview,show]=useState(false);
  const opener=useRef<HTMLButtonElement>(null);
  const nav=useRef<HTMLElement>(null);
  const matches=catalog.filter(c=>(c.name+c.title+c.category).toLowerCase().includes(search.trim().toLowerCase()));
  useEffect(()=>{
    show(false);
    expand(false);
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({block:"nearest"});
  },[item]);
  useEffect(()=>{
    if(menu) nav.current?.querySelector("input")?.focus();
  },[menu]);
  return <main className={"reference split"+(preview?" previewing":"")} onKeyDown={event=>{
    if(menu && event.key==="Escape"){expand(false);opener.current?.focus();}
  }}>
    <div className="mobile-bar">
      <button ref={opener} aria-expanded={menu} onClick={()=>expand(!menu)}><Menu size={17}/>组件目录</button>
      <div className="switcher"><button aria-pressed={!preview} onClick={()=>show(false)}>文档</button>
        <button aria-pressed={preview} onClick={()=>show(true)}>预览</button></div>
    </div>
    <nav ref={nav} className={"directory"+(menu?" expanded":"")} aria-label="组件目录">
      <div className="find"><label className="search"><Search size={18}/><input placeholder="搜索组件" aria-label="搜索组件" type="search" value={search} onChange={e=>filter(e.target.value)}/></label>
      <div className="nav-links"><a href={"?gallery=1&theme="+theme}>组件总览</a>
        <a href={"?gallery=1&variants=all&theme="+theme}>全部变体</a></div></div>
      {!matches.length && <p>没有匹配的组件</p>}
      {groups.map(group=>{
        const items=matches.filter(c=>c.category===group);
        return items.length>0 && <section key={group}><h2>{group}</h2>{items.map(c=>
          <a key={c.name} aria-current={c===item?"page":undefined} href={"#"+c.name} onClick={()=>expand(false)}>{c.title}<small>{c.name}</small></a>)}</section>;
      })}
    </nav>
    <Details key={item.name} item={item} theme={theme}/>
  </main>;
}

/** 示例参数和独立预览使用同一份查询，切换组件后重置草稿。 */
function Details({item,theme}:{item:Item;theme:string}){
  const [width,resize]=useState(0);
  const [active,choose]=useState(item.variants[0]);
  const [value,change]=useState<number>();
  const [label,rename]=useState("");
  const [disabled,lock]=useState(false);
  const [version,reset]=useState(0);
  const [react,syntax]=useState(true);
  const doc=references[item.name];
  const query=new URLSearchParams({sample:item.name,theme,variant:active,label});
  if(value!==undefined)query.set("value",String(value));
  if(disabled)query.set("disabled","1");
  const url="?"+query.toString();
  const example=fieldCode(item.name,{variant:active,label,disabled,customized:value!==undefined,value:value??65});
  function restore(){choose(item.variants[0]);change(undefined);rename("");lock(false);reset(i=>i+1);}
  const variants=<label className="variant">{doc?.source?"预览内容":"状态与变体"}<select value={active} onChange={e=>choose(e.target.value)}>
    {doc?.source && <option>{codeVariant}</option>}
    {item.variants.map(v=><option key={v} value={v}>{doc?.source?"图册 · ":""}{v}</option>)}
  </select></label>;
  return <>
    <article className="document">
      <small className="eyebrow">组件 / {item.category}</small>
      <h1>{item.title} <code>{doc?.name ?? item.name}</code></h1>
      {doc && <div className="api-links">
        <code>@cubee-slide/cubee-ui/{doc.entry}</code>
        {["events","props"].map((id,i)=><button key={id} onClick={()=>document.getElementById(id)?.scrollIntoView()}>
          {i===0?"事件与回调":"属性"}
        </button>)}
      </div>}
      <p>{item.description}</p>
      {import.meta.env.DEV && item.id && <a href={"https://www.figma.com/design/"+item.fileKey+"/?node-id="+(item.variantIds?.[item.variants.indexOf(active)]??item.id).replace(":","-")} target="_blank" rel="noreferrer">Figma <ExternalLink size={16}/></a>}
      <h2>使用示例</h2>
      {doc && <p className="usage">{doc.usage}</p>}
      {(doc?.source || item.variants.length>1) && variants}
      {example && <Syntax react={react} change={syntax}/>}
      <Code title={!doc?"CSS":example && !react?"settings.js":"React · TSX"}
        source={example?(react?example.react:example.declaration):doc?.source ?? ".panel { background: var(--cui-surface); color: var(--cui-text); }"}/>
      {example?<p>{react?"示例使用本地状态。接入设备后，收到确认再更新 value。":"声明描述属性和控件，权限、快照与回执状态由宿主提供。"} <a href="#lamp">查看台灯示例</a></p>:
        doc && <p>{doc.entry==="console"?"此示例接收控制台详情页参数。请在 mountProduct 挂载的页面内使用。":"复制到 React 项目的 .tsx 文件即可使用。"}
          {" "}<a href="#guide">安装和样式引入</a></p>}
      {doc && <Parameters doc={doc}/>}

    </article>
    <aside className="preview">
      <div className="line"><strong><Smartphone size={17}/>实时预览</strong>
        <a href={url} target="_blank" rel="noreferrer">独立预览 <ExternalLink size={15}/></a></div>
      <div className="mobile-variant">{variants}</div>
      <div className="tools">
        <label>画布 <select value={width} onChange={e=>resize(Number(e.target.value))}><option value={0}>自适应</option>{widths.map(w=><option key={w} value={w}>{w} px</option>)}</select></label>
        <button onClick={restore}><RotateCcw size={15}/>重置</button>
      </div>
      {active!==codeVariant && item.category!=="基础样式" && <details className="params">
        <summary><SlidersHorizontal size={16}/>示例参数<ChevronDown size={16}/></summary>
        <label>自定义文案<input value={label} placeholder="使用示例文案" onChange={e=>rename(e.target.value)}/></label>
        <label>示例数值 · {value ?? "图册默认"}<input type="range" min="0" max="100" value={value ?? 65} onChange={e=>change(Number(e.target.value))}/></label>
        <label className="lock"><input type="checkbox" checked={disabled} onChange={e=>lock(e.target.checked)}/>禁用操作</label>
        <small>仅作用于支持该属性的示例。</small>
      </details>}
      <div className="stage"><iframe key={version} width={width || "100%"} title={item.title+"预览"} src={url}/></div>
    </aside>
  </>;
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
createRoot(document.getElementById("root")!).render(params.has("gallery")?<Gallery/>:sampleName==="Lamp"?<div className="standalone"><Simulator react={params.has("react")}/></div>:sampleName?<Sample params={params} name={sampleName}/>:<Site/>);
