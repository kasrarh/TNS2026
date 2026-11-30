/**
 * Browser upload to S3 through a presigned POST from /api/upload-token.
 * Uses XMLHttpRequest so large files (sponsor videos) can report progress.
 */

export type UploadFolder = "abstracts" | "speakers" | "sponsors";

export interface UploadResult {
  objectUrl: string;
  key: string | null;
}

export async function uploadToS3(
  file: File,
  folder: UploadFolder,
  onProgress?: (fraction: number) => void
): Promise<UploadResult> {
  const tokenResponse = await fetch("/api/upload-token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: file.name,
      // Some formats (.ai, .eps) have no browser MIME type.
      contentType: file.type || "application/octet-stream",
      folder,
    }),
  });

  if (!tokenResponse.ok) {
    const data = await tokenResponse.json().catch(() => null);
    throw new Error(data?.error || "Could not start the upload. Please try again.");
  }

  const { presignedUrl, fields, objectUrl, key } = await tokenResponse.json();
  if (!presignedUrl || !fields || !objectUrl) {
    throw new Error("Could not start the upload. Please try again.");
  }

  const data = new FormData();
  Object.entries(fields as Record<string, string>).forEach(([k, v]) => data.append(k, v));
  data.append("file", file);

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", presignedUrl);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error("The upload failed. Please try again."));
    xhr.onerror = () => reject(new Error("The upload failed. Please check your connection and try again."));
    xhr.send(data);
  });

  return { objectUrl: objectUrl as string, key: (key as string) || null };
}
