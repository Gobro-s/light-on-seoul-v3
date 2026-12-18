import { opsNav } from "@/features/ops-console/nav";
import { ResetButton, Today } from "@/features/ops-console/Today";
import { WebShell } from "@/shared/ui";

export default function OpsToday() {
  return (
    <WebShell who="운영사" nav={opsNav} active="/admin/ops" title="오늘" actions={<ResetButton />}>
      <Today />
    </WebShell>
  );
}
