import { WebShell } from "@/shared/ui";
import { cityNav, who } from "@/features/admin/common/nav";
import { AlleyTable } from "@/features/admin/map/AlleyTable";

export default function CityAlleys() {
  return (
    <WebShell who={who} nav={cityNav} active="/admin/map" title="테마길">
      <AlleyTable />
    </WebShell>
  );
}
