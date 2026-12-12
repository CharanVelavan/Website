"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { mountCourse } from "./scene";

// The lab case is static HTML and needs a full document navigation.
const caseUrl = "/projects/deskbot";
const pad = [
  ["forward", ArrowUp, "col-start-2", "KeyW", "ArrowUp"],
  ["left", ArrowLeft, "row-start-2", "KeyA", "ArrowLeft"],
  ["reverse", ArrowDown, "row-start-2", "KeyS", "ArrowDown"],
  ["right", ArrowRight, "row-start-2", "KeyD", "ArrowRight"],
];
const keys = new Map(pad.flatMap(([action, , , letter, arrow]) => [[letter, action], [arrow, action]]));

export default function Drive() {
  const canvas = useRef(null);
  const padRef = useRef(null);
  const [status, setStatus] = useState("Loading DeskBot…");

  useEffect(() => {
    const held = new Map();
    const buttons = Array.from(padRef.current.querySelectorAll("button"));
    const active = new Set();
    function controls() {
      return {
        throttle: Number(active.has("forward")) - Number(active.has("reverse")),
        turn: Number(active.has("left")) - Number(active.has("right")),
      };
    }
    let course;
    try {
      course = mountCourse(canvas.current, controls, setStatus);
    } catch (error) {
      console.error("DeskBot renderer", error);
      const id = requestAnimationFrame(() => setStatus("This drive needs WebGL. Check hardware acceleration in your browser."));
      return () => cancelAnimationFrame(id);
    }

    function sync() {
      active.clear();
      held.forEach((action) => active.add(action));
      buttons.forEach((button) => button.setAttribute("aria-pressed", String(active.has(button.name))));
      course.drive();
    }
    function down(event) {
      const action = keys.get(event.code);
      if (event.altKey || event.metaKey || event.ctrlKey || !action) return;
      event.preventDefault();
      if (event.repeat) return;
      held.set(event.code, action);
      sync();
    }
    function release(event) {
      if (held.delete(event.pointerId ?? event.code)) sync();
    }
    function press(event) {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      held.set(event.pointerId, event.currentTarget.name);
      sync();
    }
    function reset() {
      held.clear();
      sync();
      course.stop();
    }
    const controller = new AbortController();
    const options = { signal: controller.signal };
    for (const button of buttons) {
      button.addEventListener("pointerdown", press, options);
      button.addEventListener("lostpointercapture", release, options);
      button.addEventListener("keydown", (event) => {
        if (event.code !== "Space" && event.code !== "Enter") return;
        event.preventDefault();
        held.set(event.code, button.name);
        sync();
      }, options);
    }
    window.addEventListener("keydown", down, options);
    window.addEventListener("keyup", release, options);
    window.addEventListener("pointerup", release, options);
    window.addEventListener("pointercancel", release, options);
    window.addEventListener("blur", reset, options);
    document.addEventListener("visibilitychange", reset, options);
    return () => {
      controller.abort();
      course.destroy();
    };
  }, []);

  return (
    <main className="fixed inset-0 isolate overflow-hidden bg-(--bg)">
      <canvas ref={canvas} className="absolute inset-0 -z-10 size-full" aria-label="DeskBot on an outdoor track with ramps and rocks" />
      <a href={caseUrl} className="absolute top-4 left-4 flex min-h-11 items-center gap-2 rounded-full bg-(--solid) px-4 text-sm font-semibold">
        <ArrowLeft size={16} aria-hidden /> Back to the lab
      </a>
      {status && <p role="status" className="absolute top-1/2 left-1/2 w-fit max-w-[90%] -translate-1/2 rounded-2xl bg-(--solid) px-5 py-3">{status}</p>}
      <p className="absolute bottom-5 left-5 hidden rounded-full bg-(--solid) px-5 py-3 text-sm sm:block">
        <strong className="mr-3 font-semibold text-(--acc)">DeskBot T1</strong> Drive with WASD or the arrow keys
      </p>
      <div ref={padRef} role="group" aria-label="Hold to drive" className="absolute right-5 bottom-5 grid touch-none grid-cols-3 gap-1.5 select-none">
        {pad.map(([name, Icon, position]) => (
          <button type="button" key={name} name={name} aria-label={name} aria-pressed="false"
            className={`${position} grid size-14 place-items-center rounded-2xl bg-(--solid) hover:aria-[pressed=false]:text-(--acc) aria-pressed:bg-(--acc) aria-pressed:text-(--ai)`}>
            <Icon size={23} aria-hidden />
          </button>
        ))}
      </div>
    </main>
  );
}
