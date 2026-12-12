import Site from "@/components/Site";
import { isTrack } from "@/lib/content";
import { getContent } from "@/lib/contentStore";
import { getMediaManifest } from "@/lib/media";

/** content is edited from /admin, so it is read per request */
export const dynamic = "force-dynamic";

/** ?for=video | ?for=overall picks the view; without it the admin's default view is used */
export default async function Home({ searchParams }: { searchParams: Promise<{ for?: string | string[] }> }) {
  const content = await getContent();
  const q = (await searchParams).for;
  const asked = (Array.isArray(q) ? q[0] : q)?.toLowerCase();
  // "tech" / "design" are accepted as aliases for the overall view
  const wanted = asked === "tech" || asked === "design" ? "overall" : asked;
  return <Site media={getMediaManifest()} content={content} initialTrack={isTrack(wanted) ? wanted : content.settings.defaultTrack} />;
}
