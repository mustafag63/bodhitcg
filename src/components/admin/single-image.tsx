"use client";

import type { UploadedImage } from "@/lib/upload-images";
import { ImageUploader } from "./image-uploader";

/** One image, or none. */
export function SingleImage({
  image,
  onChange,
  onBusyChange,
  transparent,
}: {
  image: UploadedImage | null;
  onChange: (image: UploadedImage | null) => void;
  onBusyChange: (busy: boolean) => void;
  transparent?: boolean;
}) {
  return (
    <div className="max-w-xs">
      <ImageUploader
        single
        transparent={transparent}
        images={image ? [image] : []}
        onChange={(update) => onChange(update(image ? [image] : [])[0] ?? null)}
        onBusyChange={onBusyChange}
      />
    </div>
  );
}
