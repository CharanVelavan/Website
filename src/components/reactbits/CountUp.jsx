"use client";

// React Bits CountUp (JS + Tailwind, 1eeb6f1) by David Haz.
// MIT + Commons Clause License Condition v1.0, see LICENSE.md.
// Adapted for the installed Framer Motion package and server-rendered totals.
import { useInView, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useRef } from "react";

export default function CountUp({ to, duration = 0.55 }) {
  const ref = useRef(null);
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, { duration: duration * 1000, bounce: 0 });
  const isInView = useInView(ref, { once: true, margin: "0px" });

  useEffect(() => {
    if (!isInView) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;
    const unsubscribe = springValue.on("change", (latest) => {
      if (ref.current) ref.current.textContent = Math.round(latest);
    });
    const finish = () => springValue.jump(to);
    reduce.addEventListener("change", finish);
    motionValue.set(to);
    return () => {
      unsubscribe();
      reduce.removeEventListener("change", finish);
    };
  }, [isInView, motionValue, springValue, to]);

  return (
    <span className="tabular-nums">
      <span aria-hidden ref={ref}>{to}</span>
      <span className="sr-only">{to}</span>
    </span>
  );
}
