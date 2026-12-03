import { ProsePage } from "./ProsePage";
import type { NativeRouteProps } from "./registry";

export function AccountPage(props: NativeRouteProps) {
  return <ProsePage {...props} pathname="/account/" />;
}
