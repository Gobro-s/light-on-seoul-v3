import { Tag, WebShell } from "@/shared/ui";
import { quarter } from "@/entities/bonseon/data";
import { cityNav, who } from "@/features/city-common/nav";
import { Report } from "@/features/city-report/Report";

export default function CityReport() {
  return (
    <WebShell who={who} nav={cityNav} active="/admin/records" title="리포트" actions={<Tag tone="accent">{quarter.label}</Tag>}>
      <Report />
    </WebShell>
  );
}
