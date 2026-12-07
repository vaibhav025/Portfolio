import { ReleaseScroll } from "@/components/ui/ReleaseScroll";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ReleaseScroll />
      {children}
    </>
  );
}
