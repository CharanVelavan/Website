"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpLeft, Gamepad2, Menu, Moon, Sun, X } from "lucide-react";
import Lenis from "lenis";
import { revealTheme } from "@/lib/theme-reveal";

// The lab is a static HTML rewrite and needs a full document navigation.
const lab = "/";
const sections = ["About", "Projects", "Internships", "Achievements", "Papers", "Contact"];

function ThemeButton() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const system = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      const mode = document.documentElement.dataset.labTheme;
      setDark(mode === "dark" || (mode !== "light" && system.matches));
    }
    const changes = new MutationObserver(sync);
    changes.observe(document.documentElement, { attributeFilter: ["data-lab-theme"] });
    system.addEventListener("change", sync);
    sync();
    return () => {
      changes.disconnect();
      system.removeEventListener("change", sync);
    };
  }, []);

  function toggle(event) {
    const mode = dark ? "light" : "dark";
    revealTheme(event.currentTarget, !dark, () => { document.documentElement.dataset.labTheme = mode; });
    try {
      localStorage.setItem("lab-theme", mode);
    } catch {
      // Keep the in-page theme when storage is disabled.
    }
  }

  return (
    <button type="button" onClick={toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
      {dark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}

export default function Navigation() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("about");
  const menu = useRef(null);
  const bar = useRef(null);

  useEffect(() => {
    const targets = sections.map((label) => document.getElementById(label.toLowerCase()));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let scroll;
    function motion() {
      scroll?.destroy();
      scroll = reduce.matches ? null : new Lenis({ autoRaf: true, lerp: 0.12 });
    }
    function update() {
      const current = targets.findLast((section) => section.getBoundingClientRect().top <= innerHeight * 0.36);
      setActive(current?.id ?? "about");
    }
    // Keep native hash navigation for initial loads, history and reduced motion.
    // Only animate plain clicks within this document. Lenis reads scroll-margin.
    function follow(event) {
      if (!scroll || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href^="#"]');
      const target = link && document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      target.focus({ preventScroll: true });
      // Focus or a layout switch may have moved the document since the last scroll event.
      scroll.resize();
      scroll.scrollTo(target, { duration: 1.05, easing: (t) => 1 - (1 - t) ** 4 });
    }
    motion();
    update();
    reduce.addEventListener("change", motion);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    document.addEventListener("click", follow);
    return () => {
      scroll?.destroy();
      reduce.removeEventListener("change", motion);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("click", follow);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event) {
      if (!bar.current.contains(event.target)) setOpen(false);
    }
    function escape(event) {
      if (event.key === "Escape") {
        setOpen(false);
        menu.current.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <header ref={bar} className="bio-bar">
      <div className="bio-width">
        <a className="bio-home" href={lab} aria-label="Charan Velavan, back to the lab">
          <strong>CV<span>.</span></strong>
          <span><ArrowUpLeft size={16} /> Back to lab</span>
        </a>
        <div className="bio-tools">
          <ThemeButton />
          <a href="/drive"><Gamepad2 size={19} /> Drive me</a>
          <button ref={menu} className="bio-menu" type="button" aria-expanded={open}
            aria-controls="bio-nav" aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <nav id="bio-nav" aria-label="On this page" data-open={open}>
          {sections.map((label) => (
            <a key={label} href={`#${label.toLowerCase()}`} onClick={() => setOpen(false)}
              aria-current={active === label.toLowerCase() ? "location" : undefined}>
              {label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
