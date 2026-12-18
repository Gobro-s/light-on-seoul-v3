import { Orders } from "@/features/ops-console/Orders";
import { opsNav } from "@/features/ops-console/nav";
import { WebShell } from "@/shared/ui";

export default function OpsOrdersPage() {
  return (
    <WebShell who="운영사" nav={opsNav} active="/admin/orders" title="주문과 정산">
      <Orders />
    </WebShell>
  );
}
