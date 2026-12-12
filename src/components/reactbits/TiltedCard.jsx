// React Bits TiltedCard (JS + Tailwind), Copyright (c) 2026 David Haz.
// MIT + Commons Clause License Condition v1.0. See LICENSE.md.
// https://github.com/DavidHDev/react-bits/blob/main/src/tailwind/Components/TiltedCard/TiltedCard.jsx
// Project variant: retain the pointer spring and glare, use a server-rendered
// next/image child, and leave navigation to the enclosing link.
"use client";

import { useEffect, useRef } from "react";

const step = (state, key, target, omega, zeta, dt) => {
  const velocity = `v${key}`;
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  for (let index = 0; index < steps; index++) {
    state[velocity] += (omega * omega * (target - state[key]) - 2 * zeta * omega * state[velocity]) * h;
    state[key] += state[velocity] * h;
  }
  const settled = Math.abs(target - state[key]) < 0.001 && Math.abs(state[velocity]) < 0.01;
  if (settled) {
    state[key] = target;
    state[velocity] = 0;
  }
  return !settled;
};

export default function TiltedCard({ children, className = "", rotateAmplitude = 4 }) {
  const figureRef = useRef(null);
  const bodyRef = useRef(null);

  useEffect(() => {
    const figure = figureRef.current;
    const body = bodyRef.current;
    const motion = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const state = { rx: 0, vrx: 0, ry: 0, vry: 0 };
    let inputX = 0, inputY = 0, raf = 0, last = 0;

    function frame(now) {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const x = step(state, "rx", -inputY * rotateAmplitude, 15, 0.9, dt);
      const y = step(state, "ry", inputX * rotateAmplitude, 15, 0.9, dt);
      body.style.transform = `rotateX(${state.rx}deg) rotateY(${state.ry}deg)`;
      body.style.setProperty("--tc-gx", `${50 + (state.ry / rotateAmplitude) * 46}%`);
      body.style.setProperty("--tc-gy", `${50 - (state.rx / rotateAmplitude) * 46}%`);
      if (x || y) raf = requestAnimationFrame(frame);
    }

    function wake() {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function track(event) {
      if (!motion.matches || event.pointerType === "touch") return;
      const rect = figure.getBoundingClientRect();
      inputX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      inputY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      wake();
    }
    function leave() {
      if (!motion.matches) return;
      inputX = inputY = 0;
      wake();
    }
    function reset() {
      cancelAnimationFrame(raf);
      inputX = inputY = raf = 0;
      state.rx = state.ry = state.vrx = state.vry = 0;
      body.style.removeProperty("transform");
    }

    motion.addEventListener("change", reset);
    figure.addEventListener("pointermove", track);
    figure.addEventListener("pointerleave", leave);
    return () => {
      reset();
      motion.removeEventListener("change", reset);
      figure.removeEventListener("pointermove", track);
      figure.removeEventListener("pointerleave", leave);
    };
  }, [rotateAmplitude]);

  return (
    <div ref={figureRef} className={`relative [perspective:1000px] ${className}`}>
      <div ref={bodyRef} className="absolute inset-0 overflow-hidden rounded-[inherit]">
        {children}
        <span aria-hidden className="project-glare pointer-events-none absolute inset-0" />
      </div>
    </div>
  );
}
