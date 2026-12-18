import { Tag, WebShell } from "@/shared/ui";
import { quarter } from "@/entities/bonseon/data";
import { cityNav, who } from "@/features/city-common/nav";
import { Overview } from "@/features/city-overview/Overview";

export default function CityHome() {
  return (
    <WebShell who={who} nav={cityNav} active="/admin" title="한눈에 보기" actions={<Tag tone="accent">{quarter.label}</Tag>}>
      <Overview />
    </WebShell>
  );
}
