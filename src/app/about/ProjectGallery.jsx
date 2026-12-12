"use client";

import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, LayoutGrid, List } from "lucide-react";

export default function ProjectGallery({ count, children }) {
  const rail = useRef(null);
  const pages = Math.ceil(count / 2);

  // The CSS timeline and keyboard navigation share the same vertical range.
  function range() {
    const box = rail.current;
    const stage = box.firstElementChild;
    const distance = box.offsetHeight - stage.offsetHeight;
    const start = box.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top);
    return { distance, start };
  }

  useEffect(() => {
    const box = rail.current;
    const [prev, next] = box.querySelectorAll("button");
    function sync() {
      if (!prev.offsetWidth) return;
      const { distance, start } = range();
      prev.setAttribute("aria-disabled", scrollY <= start + 1);
      next.setAttribute("aria-disabled", scrollY >= start + distance - 1);
    }
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    const resize = new ResizeObserver(sync);
    resize.observe(box);
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", sync);
    };
  }, []);

  function advance(direction) {
    const { distance, start } = range();
    const step = distance / (pages - 1);
    const page = Math.round((scrollY - start) / step);
    const target = Math.max(0, Math.min(pages - 1, page + direction));
    window.scrollTo({ top: start + target * step, behavior: "smooth" });
  }

  function reveal(event) {
    const link = event.target;
    if (!link.matches("a:focus-visible")) return;
    const { distance, start } = range();
    if (!distance) return;
    const index = Array.from(rail.current.querySelectorAll("li a")).indexOf(link);
    const page = Math.floor(index / 2);
    window.scrollTo({ top: start + (distance * page) / (pages - 1), behavior: "instant" });
  }

  return (
    <div className="project-rail" ref={rail} style={{ "--project-count": count }} onFocusCapture={reveal}>
      <div className="project-stage">
        <header className="bio-heading">
          <h2>Projects <sup>{count}</sup></h2>
          <fieldset className="project-layout" onChange={() => rail.current.parentElement.scrollIntoView({ behavior: "instant" })}>
            <legend className="sr-only">Project layout</legend>
            <label>
              <input type="radio" name="layout" value="grid" className="sr-only" defaultChecked />
              <LayoutGrid aria-hidden size={18} /> Gallery
            </label>
            <label>
              <input type="radio" name="layout" value="list" className="sr-only" />
              <List aria-hidden size={18} /> List
            </label>
          </fieldset>
        </header>
        <div className="project-window">
          <ul className="bio-projects">{children}</ul>
        </div>
        <div className="project-controls">
          <div className="project-progress" aria-hidden />
          <button type="button" aria-label="Previous projects" onClick={() => advance(-1)}><ArrowLeft size={21} /></button>
          <button type="button" aria-label="Next projects" onClick={() => advance(1)}><ArrowRight size={21} /></button>
        </div>
      </div>
    </div>
  );
}
