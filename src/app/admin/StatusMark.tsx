import type { Status } from "@/lib/admin-rules";
import { STATUS_LABEL } from "@/lib/admin-view";

/** Status as a dot plus a text label, so colour is never the only signal. */
export function StatusMark({ status }: { status: Status }) {
  return (
    <span className="a-adm-status">
      <span className={`a-sdot a-sdot-${status}`} aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}
