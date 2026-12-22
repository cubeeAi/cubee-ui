import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {dirname,join} from "node:path";
import {pathToFileURL} from "node:url";
import {createRequire} from "node:module";

/** 从仓库外检查实际 npm 产物，确保用户按随包文档操作即可编译。 */
const root=await mkdtemp(join(tmpdir(),"cubee-ui-consume-"));
const cli=process.env.npm_execpath??(process.platform==="win32"?join(dirname(process.execPath),"node_modules/npm/bin/npm-cli.js"):null);
const npm=(cwd,...args)=>execFileSync(cli?process.execPath:"npm",cli?[cli,...args]:args,{cwd,encoding:"utf8"});
const file=relative=>join(root,relative);
const run=(entry,...args)=>execFileSync(process.execPath,[file(entry),...args],{cwd:root,stdio:"inherit"});
try{
  const pkg=JSON.parse(await readFile("package.json","utf8"));
  const [{filename}]=JSON.parse(npm(process.cwd(),"pack","--json","--pack-destination",root));
  assert.equal(pkg.name,"@cubee-slide/cubee-ui");
  await writeFile(file("package.json"),'{"private":true,"type":"module"}');
  npm(root,"install","--ignore-scripts","--no-audit","--no-fund",process.argv.includes("--registry")
    ?pkg.name+"@"+pkg.version:"./"+filename,
    "typescript@5.9.3","react@18.3.1","react-dom@18.3.1","@types/react@18.3.12","@types/react-dom@18.3.1",
    "@cubee-slide/cubee-console-sdk@2.0.0","react-router-dom@7.18.4","esbuild@0.25.12");
  const require=createRequire(file("package.json"));
  const installed=JSON.parse(await readFile(file("node_modules/"+pkg.name+"/package.json")));
  assert.equal(installed.version,pkg.version);
  for(const path of [".","./styles.css","./react","./product","./console"]) assert.ok(installed.exports[path],path);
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
  console.log("通过",filename,process.argv.includes("--registry")?"npm":"tgz");
}finally{await rm(root,{recursive:true,force:true,maxRetries:4});}
