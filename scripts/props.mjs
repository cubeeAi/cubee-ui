import ts from "typescript";
import {writeFile} from "node:fs/promises";

// 从实际入口提取类型，避免手写参数表与声明不同步。原生透传属性只列常用项。
const config = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
const {fileNames, options} = ts.parseJsonConfigFileContent(config.config, ts.sys, ".");
const program = ts.createProgram(fileNames, options);
const checker = program.getTypeChecker();
const docs = {};
for (const path of ["src/react.tsx", "src/console.tsx"]) {
  const file = program.getSourceFile(path);
  for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(file))) {
    const name = symbol.name;
    if (!/^[A-Z]/.test(name) || docs[name]) continue;
    const sig = checker.getTypeOfSymbolAtLocation(symbol,file).getCallSignatures()[0];
    const arg = sig?.getParameters()[0];
    if (!arg) continue;
    const props = checker.getTypeOfSymbolAtLocation(arg,file);
    const rows = new Map();
    for (const type of props.isUnion()?props.types:[props]) {
      for (const prop of type.getProperties()) {
        const key = prop.name;
        const at = prop.declarations?.[0];
        if (at?.getSourceFile().fileName.includes("node_modules") &&
          !["disabled","onChange","onClick","children","readOnly","value","defaultValue","className","style","placeholder","type","required","name","min","max","step","aria-label"].includes(key)) continue;
        const actual = checker.getTypeOfSymbolAtLocation(prop,at ?? file);
        const text = checker.typeToString(actual,file,ts.TypeFormatFlags.NoTruncation)
          .replaceAll(/import\("[^"]+"\)\./g,"").replace(/ \| undefined$/,"");
        const previous = rows.get(key);
        rows.set(key,{key, type: previous && previous.type !== text ? previous.type + " | " + text : text,
          required: !!props.getProperty(key) && !(prop.flags & ts.SymbolFlags.Optional),
          doc: ts.displayPartsToString(prop.getDocumentationComment(checker))});
      }
    }
    if (rows.size) docs[name] = [...rows.values()].sort((a,b)=>Number(b.required)-Number(a.required));
  }
}
await writeFile("playground/props.json",JSON.stringify(docs));
