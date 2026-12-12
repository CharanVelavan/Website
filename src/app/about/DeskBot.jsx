"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import poster from "./deskbot.webp";
import { ArrowUpRight, Rotate3D } from "lucide-react";

export default function DeskBot() {
  const figure = useRef(null);
  const canvas = useRef(null);
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    const allowed = matchMedia("(min-width: 900px) and (prefers-reduced-motion: no-preference)");
    const node = figure.current;
    let release;
    let visible = false;

    function sync() {
      if (!allowed.matches) {
        release?.();
        release = null;
        setInteractive(false);
        return;
      }
      if (!visible || release) return;
      let cancelled = false;
      let dispose;
      release = () => {
        cancelled = true;
        dispose?.();
      };
      import("./deskbot-scene").then(({ mountDeskBot }) => {
        if (!cancelled) dispose = mountDeskBot(canvas.current, setInteractive);
      }).catch(() => {
        // The poster remains available if the scene chunk cannot load.
      });
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    allowed.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      allowed.removeEventListener("change", sync);
      release?.();
    };
  }, []);

  return (
    <figure className="bio-bot" ref={figure} data-live={interactive}>
      <div className="bio-stage">
        <div aria-hidden className="bio-orbit"><i /><i /><i /><i /></div>
        <Image src={poster} alt="DeskBot T1, a tracked desk robot with twin LCD eyes"
          fill loading="eager" fetchPriority="high" unoptimized />
        <canvas ref={canvas} aria-hidden={!interactive} tabIndex={interactive ? 0 : -1}
          aria-label="DeskBot T1. Drag or use the left and right arrows to rotate. Home resets the view." />
      </div>
      <figcaption>
        <Link href="/projects/deskbot/details">DeskBot T1 <ArrowUpRight size={16} /></Link>
        {interactive && <span><Rotate3D size={17} /> Drag to rotate</span>}
      </figcaption>
    </figure>
  );
}
