import ts from "typescript";
import {readFile, readdir, writeFile} from "node:fs/promises";
import {descriptions, interactions} from "./descriptions.mjs";

// 四种设置行根据预览参数生成 React 和 settings.js 两种写法，见 playground/snippets.ts。
const examples = {
  SwitchRow: {usage:"点开关会请求切换到相反状态。示例用本地状态模拟确认。接设备时返回写入的 Promise，并从上报更新 value，未知时传 null。"},
  SelectRow: {usage:"展开后选“夜间”，收到的是选项值 night。重复选择当前模式只收起面板。切到“未知”可检查没有匹配上报时的占位。"},
  SliderRow: {usage:"拖动时先预览目标。选手动变体后，要点“应用”才提交，取消会恢复原值。接设备时把最新上报传给 value，等待中的请求值传给 target。"},
  InformationRow: {usage:"序列号放在 value，复制按钮单独放在 action。切到“可复制”查看完整写法，缺测时应隐藏复制操作。"}
};

// 每个示例都是参与 playground 类型检查的函数。只提取该函数引用的具名导入，复制时无需其他示例。
const dir = "playground/examples";
for (const file of await readdir(dir)) {
  if (!file.endsWith(".tsx")) continue;
  const source = ts.createSourceFile(file, await readFile(dir+"/"+file,"utf8"), ts.ScriptTarget.Latest, true);
  const imports = source.statements.filter(ts.isImportDeclaration);
  for (const fn of source.statements.filter(ts.isFunctionDeclaration)) {
    const id = fn.name.text.replace(/Example$/, "");
    const usage = fn.jsDoc?.[0]?.comment;
    if (examples[id] || !/[\u4e00-\u9fff]/.test(usage)) throw Error("缺少中文用法或示例重名 "+id);
    const names = new Set();
    function collect(node) {
      if (ts.isIdentifier(node)) names.add(node.text);
      ts.forEachChild(node, collect);
    }
    collect(fn);
    const lines = [];
    for (const item of imports) {
      const used = item.importClause.namedBindings.elements.filter(s=>names.has(s.name.text));
      if (used.length) lines.push(`import { ${used.map(s=>s.getText()).join(", ")} } from ${item.moduleSpecifier.getText()};`);
    }
    lines.push('import "@cubee-slide/cubee-ui/styles.css";', "", fn.getText().replace("export function","export default function"));
    examples[id] = {usage, source:lines.join("\n")};
  }
}

// 只列与当前 HTML 元素有关的常用透传项，不把 input 的 children 或 button 的 onChange 当作组件能力。
const element = ["className","style","aria-label","onClick"];
const button = [...element,"name","value","disabled"];
const input = [...button,"defaultValue","placeholder","readOnly","required","onChange","onBlur","autoComplete","id"];
const limits = ["min","max","step"];
const native = {
  Button:[...button,"children","type"], SettingRow:button, NavigationRow:button, OptionRow:button,
  TextField:[...input,...limits,"type","maxLength"], PasswordField:[...input,"maxLength"],
  NumberField:[...input,...limits], TimeField:[...input,...limits],
  ProductImage:[...element,"src","alt","width","height","loading","onLoad","onError"]
};
const config = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
const {fileNames, options} = ts.parseJsonConfigFileContent(config.config, ts.sys, ".");
const program = ts.createProgram(fileNames, options);
const checker = program.getTypeChecker();
const docs = {};
for (const path of ["src/react.tsx", "src/console.tsx"]) {
  const file = program.getSourceFile(path);
  for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(file))) {
    const name = symbol.name;
    if (!/^[A-Z]/.test(name)) continue;
    const sig = checker.getTypeOfSymbolAtLocation(symbol,file).getCallSignatures()[0];
    const arg = sig?.getParameters()[0];
    if (!arg) continue;
    const id = path==="src/console.tsx" && name==="DeviceIdentityCard" ? "ConsoleDeviceIdentityCard" : name;
    const props = checker.getTypeOfSymbolAtLocation(arg,file);
    const rows = new Map();
    for (const type of props.isUnion()?props.types:[props]) {
      for (const prop of type.getProperties()) {
        const key = prop.name;
        const at = prop.declarations?.[0];
        if (at?.getSourceFile().fileName.includes("node_modules") && !native[name]?.includes(key)) continue;
        const actual = checker.getTypeOfSymbolAtLocation(prop,at ?? file);
        const text = checker.typeToString(actual,file,ts.TypeFormatFlags.NoTruncation)
          .replaceAll(/import\("[^"]+"\)\./g,"").replace(/ \| undefined$/,"");
        const previous = rows.get(key);
        const doc = descriptions[id]?.[key] ?? descriptions.common[key];
        if (!/[\u4e00-\u9fff]/.test(doc)) throw Error("缺少中文属性说明 "+id+"."+key);
        const required = !!props.getProperty(key) && !(prop.flags & ts.SymbolFlags.Optional);
        const union = previous && previous.type !== text;
        const combined = union && text.includes("=>") && !text.startsWith("((")
          ? `(${previous.type}) | (${text})` : union ? previous.type + " | " + text : text;
        rows.set(key,{key, type: combined,
          required: required && (previous?.required ?? true), doc});
      }
    }
    if (!rows.size) continue;
    if (docs[id] || !examples[id]) throw Error("重复导出或缺少示例 "+id);
    const list = [...rows.values()].sort((a,b)=>Number(b.required)-Number(a.required));
    for (const row of list) {
      row.callback = /^(on[A-Z]|dismiss$|subscribeBack$|render[A-Z]|panel$|format$|validate$|optionLabel$)/.test(row.key);
    }
    if (!list.some(row=>row.callback) && !interactions[id]) throw Error("缺少交互说明 "+id);
    docs[id] = {...examples[id],name,entry:path==="src/console.tsx"?"console":"react",
      native:!!native[name],interaction:interactions[id],rows:list};
  }
}
if (!examples.ActionButton) throw Error("缺少主要操作示例");
docs.ActionButton = {...docs.Button,...examples.ActionButton};
await writeFile("playground/props.json",JSON.stringify(docs));
