import { Gobo } from "@/features/admin/ops/Gobo";
import { opsNav } from "@/features/admin/ops/nav";
import { WebShell } from "@/shared/ui";

export default function OpsGoboPage() {
  return (
    <WebShell who="운영사" nav={opsNav} active="/admin/control" title="고보판과 장비">
      <Gobo />
    </WebShell>
  );
}
