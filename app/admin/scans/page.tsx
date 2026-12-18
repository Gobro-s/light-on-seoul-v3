import { Scans } from "@/features/admin/ops/Scans";
import { opsNav } from "@/features/admin/ops/nav";
import { WebShell } from "@/shared/ui";

export default function OpsScansPage() {
  return (
    <WebShell who="운영사" nav={opsNav} active="/admin/scans" title="QR 집계와 우수작가">
      <Scans />
    </WebShell>
  );
}
