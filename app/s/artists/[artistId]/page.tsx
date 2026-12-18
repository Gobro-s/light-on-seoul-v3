import { notFound } from "next/navigation";
import { artistById, artists } from "@/entities/bonseon/data";
import { ArtistScreen } from "@/features/citizen-app/ArtistScreen";

export function generateStaticParams() {
  return artists.map((a) => ({ artistId: a.id }));
}

export default async function Page({ params }: PageProps<"/s/artists/[artistId]">) {
  const { artistId } = await params;
  if (!artistById(artistId)) notFound();
  return <ArtistScreen artistId={artistId} />;
}
