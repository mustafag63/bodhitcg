"use client";

import { createUploads, type UploadType } from "@/actions/products";

export type UploadedImage = {
  path: string;
  previewPath: string | null;
  width: number;
  height: number;
  url: string;
};

const MAX_SIDE = 1600;
const PREVIEW_SIDE = 800;
const LOGO_SIDE = 512;

function draw(source: ImageBitmap, maxSide: number, transparent = false) {
  const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext("2d")!;
  if (!transparent) {
    // JPEG has no transparency: without this, see-through parts turn black.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const toBlob = (canvas: HTMLCanvasElement, type: UploadType, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

async function compress(file: File, transparent: boolean) {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`"${file.name}" cannot be opened here. Save it as JPG or PNG and try again.`);
  }
  const canvas = draw(bitmap, transparent ? LOGO_SIDE : MAX_SIDE, transparent);
  const small = draw(bitmap, PREVIEW_SIDE);
  bitmap.close();

  // Browsers that cannot make WebP quietly return another type. Those get a JPEG.
  let main = transparent ? await toBlob(canvas, "image/png", 1) : await toBlob(canvas, "image/webp", 0.82);
  if (!transparent && main?.type !== "image/webp") main = await toBlob(canvas, "image/jpeg", 0.85);
  const preview = await toBlob(small, "image/jpeg", 0.8);
  if (!main || !preview) throw new Error(`"${file.name}" could not be processed. Try another photo.`);
  return { main, preview, width: canvas.width, height: canvas.height };
}

async function send(url: string, blob: Blob) {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "content-type": blob.type, "cache-control": "max-age=31536000" },
    body: blob,
  });
  if (!response.ok) throw new Error("The upload failed. Check your internet and try again.");
}

/** Shrinks a photo in the browser and sends it straight to storage. */
export async function uploadImage(file: File, transparent = false): Promise<UploadedImage> {
  const { main, preview, width, height } = await compress(file, transparent);
  const result = await createUploads([main.type as UploadType, preview.type as UploadType]);
  if (!result.ok) throw new Error(result.error);
  const [mainUpload, previewUpload] = result.uploads;
  await Promise.all([send(mainUpload.uploadUrl, main), send(previewUpload.uploadUrl, preview)]);
  return { path: mainUpload.path, previewPath: previewUpload.path, width, height, url: mainUpload.url };
}
