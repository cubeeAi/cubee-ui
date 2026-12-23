import type {ReactNode} from "react";

/** 各分册直接渲染组件，variant 使用图册中的中文状态名，参数由预览面板提供。 */
export interface DemoProps {
  variant: string;
  label: string;
  value: number;
  /** 用户明确调过数值时覆盖图册中的示例读数。 */
  customized?: boolean;
  disabled: boolean;
}
export interface Demo {
  name: string;
  title: string;
  category: string;
  example: string;
  description: string;
  render: (props: DemoProps) => ReactNode;
  variants?: string[];
}
