import { Tag, WebShell } from "@/shared/ui";
import { quarter } from "@/entities/bonseon/data";
import { cityNav, who } from "@/features/city-common/nav";
import { ExhibitList } from "@/features/city-exhibits/ExhibitList";

export default function CityExhibits() {
  return (
    <WebShell who={who} nav={cityNav} active="/admin/exhibits" title="전시 확인서" actions={<Tag tone="accent">{quarter.label}</Tag>}>
      <ExhibitList />
    </WebShell>
  );
}
