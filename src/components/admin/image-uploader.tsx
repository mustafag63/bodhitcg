"use client";

import { ImagePlus, LoaderCircle, Star, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { uploadImage, type UploadedImage } from "@/lib/upload-images";
import { SortableList } from "./sortable-list";

const MAX_IMAGES = 20;

export function ImageUploader({
  images,
  onChange,
  onBusyChange,
  single = false,
  transparent = false,
}: {
  images: UploadedImage[];
  /** Receives an updater, because several uploads can finish at the same time. */
  onChange: (update: (images: UploadedImage[]) => UploadedImage[]) => void;
  onBusyChange: (busy: boolean) => void;
  single?: boolean;
  /** Keeps see-through parts, for a logo. */
  transparent?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const waiting = useRef(0);
  const [pending, setPending] = useState(0);
  const [dragOver, setDragOver] = useState(false);

  const count = (change: number) => {
    waiting.current += change;
    setPending(waiting.current);
    onBusyChange(waiting.current > 0);
  };

  async function add(files: File[]) {
    const room = single ? 1 : MAX_IMAGES - images.length - waiting.current;
    const photos = files.filter((f) => f.type.startsWith("image/") || /\.hei[cf]$/i.test(f.name));
    if (photos.length > room) toast.error(`You can use at most ${MAX_IMAGES} photos per product.`);
    const batch = photos.slice(0, Math.max(0, room));
    count(batch.length);
    // One by one: phones run out of memory when they open many large photos at once.
    for (const file of batch) {
      try {
        const image = await uploadImage(file, transparent);
        onChange((current) => (single ? [image] : [...current, image]));
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "The upload failed. Try again.", { duration: 8000 });
      } finally {
        count(-1);
      }
    }
  }

  const tile = (image: UploadedImage, handle: React.ReactNode) => {
          const index = images.findIndex((i) => i.path === image.path);
          return (
            <>
              <div className={`relative bg-muted ${single ? "aspect-video" : "aspect-[63/88]"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- shown once, straight after upload */}
                <img src={image.url} alt={`Photo ${index + 1}`} className="size-full object-contain" />
                {index === 0 && !single && (
                  <span className="absolute left-2 top-2 rounded-sm bg-brand px-2 py-0.5 text-xs font-bold text-ink">
                    Cover
                  </span>
                )}
              </div>
              <div className="flex justify-between">
                {!single && handle}
                {!single && index > 0 && (
                  <button
                    type="button"
                    aria-label={`Use photo ${index + 1} as cover`}
                    title="Use as cover"
                    className="grid size-11 place-items-center rounded-md text-muted-foreground hover:bg-muted"
                    onClick={() =>
                      onChange((current) => [
                        ...current.filter((i) => i.path === image.path),
                        ...current.filter((i) => i.path !== image.path),
                      ])
                    }
                  >
                    <Star className="size-5" aria-hidden />
                  </button>
                )}
                <button
                  type="button"
                  aria-label={single ? "Remove image" : `Remove photo ${index + 1}`}
                  className="ml-auto grid size-11 place-items-center rounded-md text-destructive hover:bg-muted"
                  onClick={() => onChange((current) => current.filter((i) => i.path !== image.path))}
                >
                  <X className="size-5" aria-hidden />
                </button>
              </div>
            </>
          );
  };

  const showAdd = !single || images.length === 0;

  return (
    <div
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        setDragOver(false);
        void add([...event.dataTransfer.files]);
      }}
    >
      {single ? (
        images.map((image) => (
          <div key={image.path} className="mb-3 overflow-hidden rounded-lg border bg-card">{tile(image, null)}</div>
        ))
      ) : (
      <SortableList
        items={images.map((image) => ({ ...image, id: image.path }))}
        onReorder={(next) => onChange(() => next.map(({ path, previewPath, width, height, url }) => ({ path, previewPath, width, height, url })))}
        label={(image) => `photo ${images.findIndex((i) => i.path === image.path) + 1}`}
        className="mb-3 grid grid-cols-2 gap-3 empty:hidden sm:grid-cols-4"
        itemClassName="overflow-hidden rounded-lg border bg-card"
      >
        {tile}
      </SortableList>
      )}

      {showAdd && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className={`flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-center hover:border-foreground ${dragOver ? "border-foreground bg-muted" : "border-input"}`}
        >
          {pending > 0 ? (
            <>
              <LoaderCircle className="size-6 animate-spin" aria-hidden />
              <span className="font-medium" role="status">
                Uploading {pending} {pending === 1 ? "photo" : "photos"}...
              </span>
            </>
          ) : (
            <>
              <ImagePlus className="size-6" aria-hidden />
              <span className="font-medium">{single ? "Add image" : "Add photos"}</span>
              <span className="text-sm text-muted-foreground">
                Take a picture, choose from your gallery, or drop files here.
              </span>
            </>
          )}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple={!single}
        className="sr-only"
        tabIndex={-1}
        aria-label={single ? "Image file" : "Photo files"}
        onChange={(event) => {
          void add([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />
    </div>
  );
}
