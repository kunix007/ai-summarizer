import { ProsePage } from "./ProsePage";
import type { NativeRouteProps } from "./registry";

export function TermsPage(props: NativeRouteProps) {
  return <ProsePage {...props} pathname="/terms/" />;
}
