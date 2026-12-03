import { ProsePage } from "./ProsePage";
import type { NativeRouteProps } from "./registry";

export function RefundsPage(props: NativeRouteProps) {
  return <ProsePage {...props} pathname="/refunds/" />;
}
