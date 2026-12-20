import "server-only";
import { imageUrl } from "./images";
import type { UploadedImage } from "./upload-images";

/** A saved image in the shape the uploader works with. Only its path is saved again. */
export const storedImage = (path: string | null): UploadedImage | null =>
  path ? { path, previewPath: null, width: 1, height: 1, url: imageUrl(path) } : null;
