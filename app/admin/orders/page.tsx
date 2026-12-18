import { Orders } from "@/features/admin/ops/Orders";
import { opsNav } from "@/features/admin/ops/nav";
import { WebShell } from "@/shared/ui";

export default function OpsOrdersPage() {
  return (
    <WebShell who="운영사" nav={opsNav} active="/admin/orders" title="주문과 정산">
      <Orders />
    </WebShell>
  );
}
