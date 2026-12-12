import type { Metadata, Viewport } from "next";
import { adminEnabled, isAdmin } from "@/lib/auth";
import { getContent, usingBlob } from "@/lib/contentStore";
import { AdminApp } from "./AdminApp";
import { Login } from "./Login";
import "./admin.css";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true },
};
export const viewport: Viewport = {
  themeColor: "#0b0b0d",
  colorScheme: "dark",
  interactiveWidget: "resizes-content",
};
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!adminEnabled()) {
    return (
      <main className="adm-center">
        <div className="adm-card">
          <h1>Admin is off</h1>
          <p>
            Set an <code>ADMIN_PASSWORD</code> environment variable (8+ characters) and restart. On Vercel: Project Settings → Environment
            Variables, then redeploy.
          </p>
        </div>
      </main>
    );
  }
  if (!(await isAdmin())) return <Login />;
  return <AdminApp initial={await getContent()} blob={usingBlob()} />;
}
