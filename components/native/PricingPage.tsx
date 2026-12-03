import { ProsePage } from "./ProsePage";
import type { NativeRouteProps } from "./registry";

export function PricingPage(props: NativeRouteProps) {
  return <ProsePage {...props} pathname="/pricing/" />;
}
