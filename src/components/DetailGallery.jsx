"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

export default function DetailGallery({ images, label = "Gallery" }) {
  const dialog = useRef(null);
  const [index, setIndex] = useState(0);
  const selected = images[index];
  const move = (step) => setIndex((i) => (i + step + images.length) % images.length);
  const control = "grid size-11 place-items-center rounded-full bg-(--tile) hover:text-(--acc)";

  return (
    <section aria-label={label}>
      <div className="flex gap-3 overflow-x-auto pb-3 snap-x snap-mandatory">
        {images.map(({ src, alt, caption }, i) => (
          <button key={src} type="button" onClick={() => { setIndex(i); dialog.current.showModal(); }}
            className="w-[78%] shrink-0 snap-start self-start rounded-2xl text-left only:w-full focus-visible:-outline-offset-4! sm:w-[44%]">
            <span className={`relative block rounded-2xl bg-(--tile) ${images.length > 1 ? "aspect-[4/3]" : "aspect-video"}`}>
            <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 48vw, 90vw"
              className="rounded-2xl object-contain" />
            </span>
            {caption && <span className="mt-2 block text-sm text-(--sub)">{caption}</span>}
          </button>
        ))}
      </div>
      <dialog ref={dialog} aria-label={label}
        className="fixed inset-0 m-auto w-[94vw] max-w-6xl rounded-2xl bg-(--solid) p-4 text-(--ink) backdrop:bg-black/75"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") move(-1);
          if (event.key === "ArrowRight") move(1);
        }}>
        <div className="relative h-[68svh]">
          <Image src={selected.src} alt={selected.alt} fill unoptimized className="object-contain" />
        </div>
        <div className="mt-3 flex items-center gap-2">
          {images.length > 1 && <>
            <button type="button" className={control} aria-label="Previous photo" onClick={() => move(-1)}><ArrowLeft /></button>
            <span aria-live="polite" className="text-sm">{index + 1} / {images.length}</span>
            <button type="button" className={control} aria-label="Next photo" onClick={() => move(1)}><ArrowRight /></button>
          </>}
          <button type="button" className={`ml-auto ${control}`} aria-label="Close" onClick={() => dialog.current.close()}><X /></button>
        </div>
      </dialog>
    </section>
  );
}
