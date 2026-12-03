import { ProsePage } from "./ProsePage";
import type { NativeRouteProps } from "./registry";

export function AboutPage(props: NativeRouteProps) {
  return <ProsePage {...props} pathname="/about/" />;
}
