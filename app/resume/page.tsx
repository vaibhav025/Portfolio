import type { Metadata } from "next";
import Link from "next/link";
import { ReleaseScroll } from "@/components/ui/ReleaseScroll";
import { ContentProvider } from "@/lib/contentContext";
import { getContent } from "@/lib/contentStore";
import { ResumeWindow } from "@/components/windows/ResumeWindow";

export const metadata: Metadata = {
  title: "Résumé | Vaibhav Singla",
  description: "Résumé of Vaibhav Singla: social media, video editing and technology.",
};

/** content is edited from /admin, so it is read per request */
export const dynamic = "force-dynamic";

export default async function ResumePage() {
  const content = await getContent();
  return (
    <ContentProvider value={content}>
    <main className="rz-page">
      <ReleaseScroll />
      <Link className="rz-back" href="/">
        ← Back to portfolio
      </Link>
      <ResumeWindow />
    </main>
    </ContentProvider>
  );
}
