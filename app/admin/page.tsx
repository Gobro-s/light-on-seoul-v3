import { Tag, WebShell } from "@/shared/ui";
import { quarter } from "@/entities/bonseon/data";
import { cityNav, who } from "@/features/admin/common/nav";
import { Overview } from "@/features/admin/overview/Overview";

export default function CityHome() {
  return (
    <WebShell who={who} nav={cityNav} active="/admin" title="한눈에 보기" actions={<Tag tone="accent">{quarter.label}</Tag>}>
      <Overview />
    </WebShell>
  );
}
