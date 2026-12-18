import { Tag, WebShell } from "@/shared/ui";
import { quarter } from "@/entities/bonseon/data";
import { cityNav, who } from "@/features/admin/common/nav";
import { ExhibitList } from "@/features/admin/exhibits/ExhibitList";

export default function CityExhibits() {
  return (
    <WebShell who={who} nav={cityNav} active="/admin/exhibits" title="전시 확인서" actions={<Tag tone="accent">{quarter.label}</Tag>}>
      <ExhibitList />
    </WebShell>
  );
}
