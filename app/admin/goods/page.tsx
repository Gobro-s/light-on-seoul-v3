import { Gacha } from "@/features/ops-console/Gacha";
import { opsNav } from "@/features/ops-console/nav";
import { WebShell } from "@/shared/ui";

export default function OpsGachaPage() {
  return (
    <WebShell who="운영사" nav={opsNav} active="/admin/goods" title="뽑기 재고">
      <Gacha />
    </WebShell>
  );
}
