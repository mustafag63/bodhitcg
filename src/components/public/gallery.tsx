"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { useRef, useState } from "react";
import { Dialog } from "./dialog";
import { Icon } from "./icons";

type Photo = { url: string; width: number; height: number };

/** Swipe through the photos, and tap one to see it full screen. Tap again to zoom in. */
export function Gallery({ photos, name, dimmed, children }: { photos: Photo[]; name: string; dimmed: boolean; children?: React.ReactNode }) {
  const t = useTranslations("Product");
  const common = useTranslations("Common");
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const goTo = (index: number) => {
    const next = (index + photos.length) % photos.length;
    setCurrent(next);
    setZoomed(false);
    track.current?.scrollTo({ left: next * track.current.clientWidth, behavior: "smooth" });
  };
  const alt = (i: number) => t("photo", { name, number: i + 1, total: photos.length });

  if (photos.length === 0) {
    return (
      <div className="relative grid aspect-[63/88] place-items-center rounded-xl bg-panel text-muted">
        {t("noPhoto")}
        {children}
      </div>
    );
  }

  return (
    <div>
      <div className="relative overflow-hidden lg:rounded-xl">
        <div
          ref={track}
          onScroll={(event) => {
            const { scrollLeft, clientWidth } = event.currentTarget;
            if (clientWidth) setCurrent(Math.round(scrollLeft / clientWidth));
          }}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((photo, i) => (
            <button
              key={photo.url}
              type="button"
              aria-label={t("zoom", { number: i + 1 })}
              onClick={() => {
                setCurrent(i);
                setZoomed(false);
                dialog.current?.showModal();
              }}
              className="relative aspect-square w-full shrink-0 cursor-zoom-in snap-center bg-panel -outline-offset-4 sm:aspect-[4/5] lg:aspect-auto lg:h-[min(44rem,calc(100dvh-13rem))]"
            >
              <Image
                src={photo.url}
                alt={alt(i)}
                fill
                sizes="(min-width: 1024px) 600px, 100vw"
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                className={`object-contain p-4 ${dimmed ? "opacity-60 grayscale" : ""}`}
              />
            </button>
          ))}
        </div>
        {children}
      </div>

      {photos.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto p-1 max-lg:px-4">
          {photos.map((photo, i) => (
            <li key={photo.url}>
              <button
                type="button"
                aria-label={t("goToPhoto", { number: i + 1 })}
                aria-current={i === current ? "true" : undefined}
                onClick={() => goTo(i)}
                className="relative block h-20 w-15 overflow-hidden rounded bg-panel opacity-70 outline-accent-on-ink aria-[current]:opacity-100 aria-[current]:outline-3"
              >
                <Image src={photo.url} alt="" fill sizes="64px" className="object-contain" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog ref={dialog} label={name} onClose={() => setZoomed(false)} className="inset-0 h-dvh w-full bg-ink text-snow">
        <div className="h-full overflow-auto overscroll-contain">
          <button
            type="button"
            aria-label={t("zoom", { number: current + 1 })}
            aria-pressed={zoomed}
            onClick={() => setZoomed(!zoomed)}
            className={`relative block ${zoomed ? "h-[200%] w-[200%] cursor-zoom-out" : "h-full w-full cursor-zoom-in"}`}
          >
            <Image src={photos[current].url} alt={alt(current)} fill sizes={zoomed ? "200vw" : "100vw"} className="object-contain" />
          </button>
        </div>
        <button type="button" aria-label={common("close")} onClick={() => dialog.current?.close()} className="fixed right-2 top-2 grid size-12 place-items-center bg-ink">
          <Icon name="close" />
        </button>
        {photos.length > 1 && (
          <div className="fixed inset-x-0 bottom-4 flex items-center justify-center gap-4">
            <button type="button" aria-label={t("previous")} onClick={() => goTo(current - 1)} className="grid size-12 place-items-center bg-ink">
              <Icon name="left" />
            </button>
            <span className="bg-ink px-2 py-1 tabular-nums" aria-hidden>{current + 1} / {photos.length}</span>
            <button type="button" aria-label={t("next")} onClick={() => goTo(current + 1)} className="grid size-12 place-items-center bg-ink">
              <Icon name="right" />
            </button>
          </div>
        )}
      </Dialog>
    </div>
  );
}
