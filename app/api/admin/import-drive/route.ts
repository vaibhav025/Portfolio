import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { usingBlob } from "@/lib/contentStore";
import { driveId } from "@/lib/drive";

/** 60 s is the longest every Vercel plan accepts; a higher value can fail the deploy on a free plan */
export const maxDuration = 60;

const MAX_BYTES = 500 * 1024 * 1024;

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/**
 * Admin only. Takes a Google Drive share link ("Anyone with the link"), downloads
 * the video on the server and stores it on the site (Vercel Blob in production,
 * /public/uploads in local dev). Only drive.usercontent.google.com is ever contacted.
 */
export async function POST(req: Request) {
  if (!(await isAdmin())) return fail("Unauthorized", 401);
  const { url } = (await req.json().catch(() => ({}))) as { url?: string };
  const id = url ? driveId(url) : null;
  if (!id) return fail("That is not a Google Drive file link. Use Share → Copy link on the video file.");
  if (!usingBlob() && process.env.NODE_ENV === "production") return fail("Connect a Vercel Blob store first.", 501);

  let res: Response;
  try {
    res = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, { redirect: "follow" });
  } catch {
    return fail("Could not reach Google Drive. Try again.", 502);
  }
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || type.includes("text/html") || !res.body) {
    return fail("Drive refused the download. Set the file's sharing to “Anyone with the link” (Viewer) and try again.", 403);
  }
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) return fail(`Video is ${Math.round(len / 1048576)} MB; the limit is ${MAX_BYTES / 1048576} MB. Compress it first.`, 413);

  const disp = res.headers.get("content-disposition") ?? "";
  const ext = /\.webm\b/i.test(disp) || type.includes("webm") ? "webm" : "mp4";
  if (!type.startsWith("video/") && !/\.(mp4|webm|mov|m4v)\b/i.test(disp)) {
    return fail("That file does not look like a video (.mp4 / .webm).", 415);
  }
  const contentType = ext === "webm" ? "video/webm" : "video/mp4";

  try {
    if (usingBlob()) {
      const b = await put(`uploads/drive-${id}.${ext}`, res.body, { access: "public", contentType, addRandomSuffix: true });
      return NextResponse.json({ url: b.url });
    }
    const dir = path.join(process.cwd(), "public", "uploads");
    fs.mkdirSync(dir, { recursive: true });
    const name = `${Date.now()}-drive-${id}.${ext}`;
    await pipeline(Readable.fromWeb(res.body as never), fs.createWriteStream(path.join(dir, name)));
    return NextResponse.json({ url: `/uploads/${name}` });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Import failed", 500);
  }
}
