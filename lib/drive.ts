/** Google Drive share link -> file id (null if it is not a Drive file link) */
export function driveId(url: string): string | null {
  const m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]{10,})/) ?? url.match(/drive\.google\.com\/.*[?&]id=([\w-]{10,})/);
  return m ? m[1] : null;
}

/** Drive's own player page for a file (fallback when the video cannot be copied to the site) */
export const driveEmbed = (id: string) => `https://drive.google.com/file/d/${id}/preview`;

/** an already-stored Drive player link -> its id */
export function embedId(url: string | undefined): string | null {
  const m = url?.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]{10,})\/preview$/);
  return m ? m[1] : null;
}
