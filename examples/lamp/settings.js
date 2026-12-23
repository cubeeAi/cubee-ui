import { defineSettings } from "@cubee-slide/cubee-ui";

/** 产品只导出声明，预览宿主的 React 和 CSS 不进入产品声明。 */
export const settings = defineSettings({
  groups: [{title:"灯光", items:[
    {type:"switch", label:"自动调光", property:"auto", icon:"sun"},
    {type:"select", label:"灯光模式", property:"mode", icon:"palette", options:[
      {label:"阅读", value:"read"}, {label:"夜间", value:"night"}
    ]},
    {type:"slider", label:"亮度", property:"brightness", icon:"brightness",
      min:0, max:100, step:1, unit:"%", commit:"release"}
  ]}]
});
