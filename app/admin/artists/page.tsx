import { Artists } from "@/features/admin/ops/Artists";
import { opsNav } from "@/features/admin/ops/nav";
import { WebShell } from "@/shared/ui";

export default function OpsArtistsPage() {
  return (
    <WebShell who="운영사" nav={opsNav} active="/admin/artists" title="작가와 참가비">
      <Artists />
    </WebShell>
  );
}
