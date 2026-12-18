import { Applications } from "@/features/ops-console/Applications";
import { opsNav } from "@/features/ops-console/nav";
import { WebShell } from "@/shared/ui";

export default function OpsApplicationsPage() {
  return (
    <WebShell who="운영사" nav={opsNav} active="/admin/applications" title="공모 심사">
      <Applications />
    </WebShell>
  );
}
