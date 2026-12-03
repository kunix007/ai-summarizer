import { ProsePage } from "./ProsePage";
import type { NativeRouteProps } from "./registry";

export function PrivacyPage(props: NativeRouteProps) {
  return <ProsePage {...props} pathname="/privacy/" />;
}
