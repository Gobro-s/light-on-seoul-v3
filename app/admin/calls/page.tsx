import { Tag, WebShell } from "@/shared/ui";
import { nextQuarter } from "@/entities/bonseon/data";
import { cityNav, who } from "@/features/admin/common/nav";
import { Calls } from "@/features/admin/calls/Calls";

export default function CityCalls() {
  return (
    <WebShell who={who} nav={cityNav} active="/admin/calls" title="테마와 공모" actions={<Tag tone="accent">{nextQuarter.label}</Tag>}>
      <Calls />
    </WebShell>
  );
}
