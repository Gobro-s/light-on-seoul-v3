import { Artists } from "@/features/ops-console/Artists";
import { opsNav } from "@/features/ops-console/nav";
import { WebShell } from "@/shared/ui";

export default function OpsArtistsPage() {
  return (
    <WebShell who="운영사" nav={opsNav} active="/admin/artists" title="작가와 참가비">
      <Artists />
    </WebShell>
  );
}
