import fs from "node:fs/promises";
import path from "node:path";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { usingBlob } from "@/lib/contentStore";

const ALLOWED = ["video/mp4", "video/webm", "image/jpeg", "image/png", "image/webp", "image/avif", "application/pdf"];

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Production / Blob: browser uploads straight to Vercel Blob (no 4.5 MB function limit)
  if (usingBlob()) {
    try {
      const body = (await req.json()) as HandleUploadBody;
      const out = await handleUpload({
        body,
        request: req,
        onBeforeGenerateToken: async () => ({
          allowedContentTypes: ALLOWED,
          maximumSizeInBytes: 200 * 1024 * 1024,
          addRandomSuffix: true,
        }),
        onUploadCompleted: async () => {},
      });
      return NextResponse.json(out);
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Upload failed" }, { status: 400 });
    }
  }

  // Local dev fallback: write into /public/uploads
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Connect a Vercel Blob store to upload files." }, { status: 501 });
  }
  const file = (await req.formData()).get("file");
  if (!(file instanceof File) || !ALLOWED.includes(file.type)) return NextResponse.json({ error: "Unsupported file" }, { status: 400 });
  const name = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  await fs.mkdir(path.join(process.cwd(), "public", "uploads"), { recursive: true });
  await fs.writeFile(path.join(process.cwd(), "public", "uploads", name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/uploads/${name}` });
}
