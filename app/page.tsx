import Site from "@/components/Site";
import { getContent } from "@/lib/contentStore";
import { getMediaManifest } from "@/lib/media";

/** content is edited from /admin, so it is read per request */
export const dynamic = "force-dynamic";

export default async function Home() {
  return <Site media={getMediaManifest()} content={await getContent()} />;
}
