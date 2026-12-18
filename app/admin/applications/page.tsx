import { Applications } from "@/features/admin/ops/Applications";
import { opsNav } from "@/features/admin/ops/nav";
import { WebShell } from "@/shared/ui";

export default function OpsApplicationsPage() {
  return (
    <WebShell who="운영사" nav={opsNav} active="/admin/applications" title="공모 심사">
      <Applications />
    </WebShell>
  );
}
