"use client";

/**
 * Browser-side video compression (ffmpeg.wasm). Runs on the admin's own computer,
 * so it has no Vercel limits. Output: 720p H.264 .mp4 with "fast start".
 *
 * The small ffmpeg wrapper is served from /public/ffmpeg (same origin, so its worker
 * loads) and added with a <script> tag, because bundlers cannot handle its worker.
 * The ffmpeg core (~30 MB) comes from a CDN, only the first time it is needed.
 */
const CORE = "https://unpkg.com/@ffmpeg/core@0.12.10/dist/umd";

type FF = {
  load(o: { coreURL: string; wasmURL: string }): Promise<boolean>;
  on(ev: "progress", cb: (e: { progress: number }) => void): void;
  writeFile(name: string, data: Uint8Array): Promise<boolean>;
  readFile(name: string): Promise<Uint8Array | string>;
  exec(args: string[]): Promise<number>;
  terminate(): void;
};
type Lib = { FFmpeg: new () => FF };

function loadWrapper(): Promise<Lib> {
  const w = window as unknown as { FFmpegWASM?: Lib };
  if (w.FFmpegWASM) return Promise.resolve(w.FFmpegWASM);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "/ffmpeg/ffmpeg.js";
    s.onload = () => (w.FFmpegWASM ? resolve(w.FFmpegWASM) : reject(new Error("Compressor failed to load.")));
    s.onerror = () => reject(new Error("Compressor failed to load."));
    document.head.appendChild(s);
  });
}

/** download through a blob: URL so the worker can load it regardless of CORS */
async function blobURL(url: string, type: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not download the compressor (check your internet).");
  return URL.createObjectURL(new Blob([await res.arrayBuffer()], { type }));
}

export async function compressVideo(file: File, onProgress: (pct: number, stage: string) => void): Promise<File> {
  onProgress(0, "Loading compressor…");
  const { FFmpeg } = await loadWrapper();
  const ff = new FFmpeg();
  await ff.load({
    coreURL: await blobURL(`${CORE}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await blobURL(`${CORE}/ffmpeg-core.wasm`, "application/wasm"),
  });
  ff.on("progress", ({ progress }) => onProgress(Math.min(99, Math.max(0, Math.round(progress * 100))), "Compressing…"));
  const ext = (file.name.split(".").pop() || "mp4").replace(/[^a-z0-9]/gi, "").slice(0, 5) || "mp4";
  const input = `in.${ext}`;
  await ff.writeFile(input, new Uint8Array(await file.arrayBuffer()));
  const code = await ff.exec([
    "-i", input,
    "-vf", "scale='min(1280,iw)':-2",
    "-c:v", "libx264", "-crf", "28", "-preset", "veryfast",
    "-c:a", "aac", "-b:a", "96k",
    "-movflags", "+faststart",
    "out.mp4",
  ]);
  if (code !== 0) {
    ff.terminate();
    throw new Error("Compression failed (the file may be too large for the browser, or not a video).");
  }
  const data = (await ff.readFile("out.mp4")) as Uint8Array;
  ff.terminate();
  return new File([new Uint8Array(data)], file.name.replace(/\.[^.]+$/, "") + "-compressed.mp4", { type: "video/mp4" });
}
