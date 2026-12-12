"use client";

import { useEffect } from "react";

// Leave the document visible until a section enters the viewport. This keeps
// deep links, keyboard focus and the no-JS page usable without an entrance delay.
export default function Reveals() {
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches || !window.IntersectionObserver) return;
    const active = new Set();
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (target.matches(":focus-within, :target")) continue;
        const animation = target.animate(
          [{ opacity: 0.55, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }],
          { duration: 360, easing: "cubic-bezier(.23,1,.32,1)" }
        );
        active.add(animation);
        animation.onfinish = () => active.delete(animation);
      }
    });
    document.querySelectorAll(".about-page [data-reveal], .about-page [data-count]").forEach((el) => observer.observe(el));
    const stop = () => {
      observer.disconnect();
      active.forEach((animation) => animation.cancel());
      active.clear();
    };
    reduced.addEventListener("change", stop);
    return () => {
      stop();
      reduced.removeEventListener("change", stop);
    };
  }, []);
  return null;
}
