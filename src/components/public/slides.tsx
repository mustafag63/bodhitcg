"use client";

import { useTranslations } from "next-intl";
import { Children, useRef, useState } from "react";
import { Icon } from "./icons";

/** Swipe or use the buttons. It never moves by itself, so there is time to read. */
export function Slides({ children }: { children: React.ReactNode }) {
  const t = useTranslations("Home");
  const common = useTranslations("Common");
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const slides = Children.toArray(children);

  const goTo = (index: number) => {
    const next = (index + slides.length) % slides.length;
    track.current?.scrollTo({ left: next * track.current.clientWidth, behavior: "smooth" });
  };
  const button = "grid size-12 place-items-center rounded-full bg-ink/70 text-snow hover:bg-ink";

  return (
    <section aria-roledescription="carousel" aria-label={t("slides")} className="relative border-b border-line">
      <div
        ref={track}
        onScroll={(event) => {
          const { scrollLeft, clientWidth } = event.currentTarget;
          if (clientWidth) setCurrent(Math.round(scrollLeft / clientWidth));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={t("slide", { number: i + 1, total: slides.length })}
            inert={i !== current}
            className="w-full shrink-0 snap-center"
          >
            {slide}
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="absolute right-3 top-3 flex items-center gap-2 lg:bottom-6 lg:right-6 lg:top-auto">
          <button type="button" aria-label={common("previous")} onClick={() => goTo(current - 1)} className={button}><Icon name="left" /></button>
          <button type="button" aria-label={common("next")} onClick={() => goTo(current + 1)} className={button}><Icon name="right" /></button>
        </div>
      )}
    </section>
  );
}
