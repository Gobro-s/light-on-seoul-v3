import { Tag, WebShell } from "@/shared/ui";
import { nextQuarter } from "@/entities/bonseon/data";
import { cityNav, who } from "@/features/city-common/nav";
import { Calls } from "@/features/city-calls/Calls";

export default function CityCalls() {
  return (
    <WebShell who={who} nav={cityNav} active="/admin/calls" title="테마와 공모" actions={<Tag tone="accent">{nextQuarter.label}</Tag>}>
      <Calls />
    </WebShell>
  );
}
