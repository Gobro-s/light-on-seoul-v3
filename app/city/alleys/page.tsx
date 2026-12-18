import { WebShell } from "@/shared/ui";
import { cityNav, who } from "@/features/city-common/nav";
import { AlleyTable } from "@/features/city-alleys/AlleyTable";

export default function CityAlleys() {
  return (
    <WebShell who={who} nav={cityNav} active="/city/alleys" title="테마길">
      <AlleyTable />
    </WebShell>
  );
}
