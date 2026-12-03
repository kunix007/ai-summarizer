import { ProsePage } from "./ProsePage";
import type { NativeRouteProps } from "./registry";

export function HowSummariesAreMadePage(props: NativeRouteProps) {
  return <ProsePage {...props} pathname="/how-summaries-are-made/" />;
}
