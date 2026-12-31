"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Navbar from "./Navbar";
import MobileTabBar from "./MobileTabBar";
import { ThemeProvider } from "./ThemeProvider";

// Also runs inline before the first paint. Keep this independent of module state.
function readLabTheme() {
  let mode;
  try {
    mode = localStorage.getItem("lab-theme");
  } catch {
    // Storage may be disabled. Fall back to the system preference.
  }
  document.documentElement.dataset.labTheme =
    mode === "light" || mode === "dark" ? mode : "auto";
}

function LabShell({ children }) {
  useEffect(() => {
    readLabTheme();
    window.addEventListener("storage", readLabTheme);
    window.addEventListener("pageshow", readLabTheme);
    return () => {
      window.removeEventListener("storage", readLabTheme);
      window.removeEventListener("pageshow", readLabTheme);
      delete document.documentElement.dataset.labTheme;
    };
  }, []);

  return (
    <div className="lab-page">
      <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=switzer@400,600&display=swap" precedence="default" />
      <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `(${readLabTheme.toString()})()` }} />
      {children}
      {/* opens the résumé inside the page (public/cv/) */}
      <script async src="/cv/viewer.js" />
      <script async src="/theme/transitions.js" />
    </div>
  );
}

export default function SiteShell({ children }) {
  const path = usePathname();
  if (path === "/about" || path === "/drive" || /^\/achievements(\/|$)/.test(path) || /^\/projects\/[^/]+\/details$/.test(path)) {
    return <LabShell>{children}</LabShell>;
  }
  return (
    <ThemeProvider>
      <Navbar />
      <MobileTabBar />
      {children}
      <script async src="/theme/transitions.js" />
    </ThemeProvider>
  );
}
