import { Gobo } from "@/features/ops-console/Gobo";
import { opsNav } from "@/features/ops-console/nav";
import { WebShell } from "@/shared/ui";

export default function OpsGoboPage() {
  return (
    <WebShell who="운영사" nav={opsNav} active="/admin/control" title="고보판과 장비">
      <Gobo />
    </WebShell>
  );
}
