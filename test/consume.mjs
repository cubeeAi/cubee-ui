import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {JSDOM} from "jsdom";
import {cp,mkdtemp,realpath,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {dirname,join} from "node:path";
import {pathToFileURL} from "node:url";
import {createRequire} from "node:module";

/** 从仓库外检查实际 npm 产物，确保用户按随包文档操作即可编译。 */
// Windows 的临时目录可能使用 8.3 短路径，Vite 的入口与模块必须使用相同的实际路径。
const temp=await realpath(tmpdir());
const root=await mkdtemp(join(temp,"cubee-ui-consume-"));
const cli=process.env.npm_execpath??(process.platform==="win32"?join(dirname(process.execPath),"node_modules/npm/bin/npm-cli.js"):null);
const npm=(cwd,...args)=>execFileSync(cli?process.execPath:"npm",cli?[cli,...args]:args,{cwd,encoding:"utf8"});
const file=relative=>join(root,relative);
const run=(entry,...args)=>execFileSync(process.execPath,[file(entry),...args],{cwd:root,stdio:"inherit"});
try{
  const pkg=JSON.parse(await readFile("package.json","utf8"));
  const [{filename}]=JSON.parse(npm(process.cwd(),"pack","--json","--pack-destination",root));
  assert.equal(pkg.name,"@cubee-slide/cubee-ui");
  await writeFile(file("package.json"),'{"private":true,"type":"module"}');
  npm(root,"install","--prefer-offline","--ignore-scripts","--no-audit","--no-fund",process.argv.includes("--registry")
    ?pkg.name+"@"+pkg.version:"./"+filename,
    "typescript@5.9.3","react@18.3.1","react-dom@18.3.1","@types/react@18.3.12","@types/react-dom@18.3.1",
    "@cubee-slide/cubee-console-sdk@2.1.0","react-router-dom@7.18.4","esbuild@0.25.12");
  const require=createRequire(file("package.json"));
  const installed=JSON.parse(await readFile(file("node_modules/"+pkg.name+"/package.json")));
  assert.equal(installed.version,pkg.version);
  for(const path of [".","./styles.css","./react","./console"]) assert.ok(installed.exports[path],path);
  assert.equal(installed.exports["./product"], undefined);
  const components=await import(pathToFileURL(file("node_modules/"+pkg.name+"/dist/react.js")).href);
  for (const name of ["DeviceSettingsButton","ProductImage","WifiSignal","getWifiSignal","NumberWheel","MessageRow"]) assert.ok(components[name],name);
  const readme=(await readFile(file("node_modules/"+pkg.name+"/README.md"),"utf8")).replaceAll("\r\n","\n");
  assert.ok(readme.includes(filename));
  for(const [ext,name] of [["ts","detail.ts"],["tsx","App.tsx"]]){
    const example=readme.split("```"+ext+"\n")[1]?.split("```")[0];
    assert.ok(example,"缺少 "+name+" 示例");
    await writeFile(file(name),example);
  }
  run("node_modules/typescript/bin/tsc","--noEmit","--strict","--module","esnext","--moduleResolution","bundler",
    "--jsx","react-jsx","--target","es2020","detail.ts","App.tsx");
  const {build,stop}=require("esbuild");
  try{
    await build({absWorkingDir:root,entryPoints:["detail.ts","App.tsx"],outdir:"dist",format:"esm",
      bundle:true,jsx:"automatic",platform:"browser"});
  }finally{await stop();}
  const detail=await import(pathToFileURL(file("dist/detail.js")));
  const ui=await import(pathToFileURL(file("node_modules/"+pkg.name+"/dist/index.js")));
  assert.equal(typeof detail.mount,"function");
  assert.ok(ui.isSettings(detail.settings));
  assert.ok((await readFile(file("dist/App.css"))).length);
  assert.equal(typeof (await import(pathToFileURL(file("dist/App.js")))).default,"function");
  // 每个示例使用独立目录和自己的依赖。SDK 示例必须在没有 UI 包的情况下启动。
  for(const [name,expected] of [["lamp","亮度"],["camera","检测区域"],["custom","开启灯光"]]){
    const dir=await mkdtemp(join(temp,"cubee-"+name+"-"));
    try{
      await cp(file("node_modules/"+pkg.name+"/examples/"+name),dir,{recursive:true});
      const manifest=join(dir,"package.json");
      const json=JSON.parse(await readFile(manifest,"utf8"));
      if(name!=="custom" && !process.argv.includes("--registry")){
        json.dependencies[pkg.name]="file:"+file(filename).replaceAll("\\","/");
        await writeFile(manifest,JSON.stringify(json));
      }
      npm(dir,"install","--ignore-scripts","--prefer-offline","--no-audit","--no-fund");
      if(name==="custom") await assert.rejects(readFile(join(dir,"node_modules",pkg.name,"package.json")),{code:"ENOENT"});
      npm(dir,"run","build");
      const html=await readFile(join(dir,"dist/index.html"),"utf8");
      const script=html.match(/src="\/([^"]+\.js)"/)?.[1];
      assert.ok(script,name);
      const {window}=new JSDOM(html,{pretendToBeVisual:true});
      for(const key of ["window","document","HTMLElement","HTMLInputElement","NodeFilter","Node","Element",
        "MutationObserver","Event","CustomEvent","getComputedStyle","DocumentFragment"]) globalThis[key]=window[key];
      await import(pathToFileURL(join(dir,"dist",script)));
      const root=window.document.querySelector("#root");
      for(let i=0; i<50 && !root.textContent.includes(expected); i++)
        await new Promise(resolve=>window.requestAnimationFrame(resolve));
      assert.ok(root.textContent.includes(expected),name+" 未渲染预期内容");
      window.dispatchEvent(new window.Event("pagehide"));
      window.close();
      console.log("示例启动通过",name);
    }finally{await rm(dir,{recursive:true,force:true,maxRetries:4});}
  }
  console.log("通过",filename,process.argv.includes("--registry")?"npm":"tgz");
}finally{await rm(root,{recursive:true,force:true,maxRetries:4});}
