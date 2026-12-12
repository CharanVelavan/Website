"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

const large = { columns: 99, rows: 43, pinPitch: .225, fps: 24 };
const small = { columns: 65, rows: 29, pinPitch: .30, fps: 12 };

// Cut the site's CV. monogram and the pin-one marker into the top of the package.
function lid(u, v, time) {
  const radius = (u + .43) ** 2 + v ** 2;
  const emblemC = radius > .036 && radius < .113 && (u < -.43 || Math.abs(v) > .1);
  const emblemV = Math.abs(v) < .325 && Math.abs(Math.abs(u - .23) - (.148 - v * .36)) < .081;
  const period = Math.abs(u - .66) < .075 && Math.abs(v - .25) < .075;
  const marker = (u + .77) ** 2 + (v + .77) ** 2 < .008;
  if (emblemC || emblemV || period || marker) return " ";
  if (Math.max(Math.abs(u), Math.abs(v)) > .94) return "#";
  const light = Math.cos(u * 3 + v * 2 - time * 1.4);
  return "ox+*%##W@"[Math.round(4 + 4 * light)];
}

// Sample parallel rays from the lid down to the feet. Each cell keeps the
// first surface it hits, so the back pins disappear behind the body as it turns.
function frame({ columns, rows, pinPitch }, { time, x, y }) {
  const turn = .49 + .23 * Math.sin(time * .56) + .18 * x;
  const pitch = .823 + .036 * Math.sin(time * .84) - .08 * y;
  const c = Math.cos(turn), s = Math.sin(turn);
  const vertical = Math.sin(pitch);
  const slope = Math.cos(pitch) / vertical;
  const lift = .094 + .045 * Math.sin(time * 1.2);

  function sample(horizontal, depth) {
    for (let layer = 0; layer <= 11; layer++) {
      const z = depth + (.158 - layer * .037) * slope;
      const u = horizontal * c + z * s;
      const v = z * c - horizontal * s;
      const across = Math.max(Math.abs(u), Math.abs(v));
      const along = Math.min(Math.abs(u), Math.abs(v));

      if (layer < 7 && across <= 1 && across + along < 1.92) {
        if (layer === 0) return lid(u, v, time);
        if (layer === 4) return "-";
        return Math.abs(u) > Math.abs(v) ? "=" : "+";
      }
      // Each lead has a shoulder, a vertical bend and a flat foot.
      if (layer < 4 || along > .9 || Math.abs(along / pinPitch % 1 - .5) > .25) continue;
      if (layer === 4 && across < 1.21) return "+";
      if (layer === 11 && across > 1.10 && across < 1.42) return "@";
      if (Math.abs(across - 1.16) < .06) return "M";
    }
    return " ";
  }

  const lines = [];
  for (let row = 0; row < rows; row++) {
    // Leave a margin at the extremes of rotation and pointer tilt.
    const depth = (((row + .5) / rows - .5) * 3.14 + lift) / vertical;
    let line = "";
    for (let col = 0; col < columns; col++) {
      line += sample(((col + .5) / columns - .5) * 3.74, depth);
    }
    lines.push(line);
  }
  return lines.join("\n");
}

const still = { time: 0, x: 0, y: 0 };
const poster = frame(large, still);

export default function AsciiChip() {
  const art = useRef(null);
  const pose = useRef({ ...still });
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const node = art.current;
    const compact = matchMedia("(max-width: 959px)");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const current = pose.current;
    let visible = false;
    let timer, last;
    let grid = compact.matches ? small : large;
    let targetX = 0, targetY = 0;

    function tick() {
      const now = performance.now();
      const dt = Math.min(.1, (now - last) / 1000);
      last = now;
      current.time += dt;
      const ease = 1 - Math.exp(-6 * dt);
      current.x += (targetX - current.x) * ease;
      current.y += (targetY - current.y) * ease;
      node.textContent = frame(grid, current);
      timer = setTimeout(tick, 1000 / grid.fps);
    }

    function sync() {
      clearTimeout(timer);
      if (visible && !paused && !reduce.matches && !document.hidden) {
        last = performance.now();
        timer = setTimeout(tick, 1000 / grid.fps);
      }
    }

    function resetGrid() {
      grid = compact.matches ? small : large;
      node.style.setProperty("--columns", grid.columns);
      node.textContent = frame(grid, reduce.matches ? still : current);
      sync();
    }

    function aim(event) {
      if (event.pointerType !== "mouse" || reduce.matches || paused) return;
      const box = node.getBoundingClientRect();
      targetX = 2 * (event.clientX - box.left) / box.width - 1;
      targetY = 2 * (event.clientY - box.top) / box.height - 1;
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    const events = new AbortController();
    const options = { signal: events.signal };
    compact.addEventListener("change", resetGrid, options);
    reduce.addEventListener("change", resetGrid, options);
    document.addEventListener("visibilitychange", sync, options);
    node.addEventListener("pointermove", aim, options);
    node.addEventListener("pointerleave", () => { targetX = targetY = 0; }, options);
    resetGrid();
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      events.abort();
    };
  }, [paused]);

  return (
    <div className="bio-signal">
      <pre aria-hidden="true" ref={art}>{poster}</pre>
      <button type="button" onClick={() => setPaused(!paused)}
        aria-label={paused ? "Play chip animation" : "Pause chip animation"}>
        {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
      </button>
    </div>
  );
}
