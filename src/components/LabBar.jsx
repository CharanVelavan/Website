import { ArrowLeft } from "lucide-react";

// Full document navigation is required for the static lab and its case studies.
const home = "/";

export default function LabBar({ back = home, children }) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-(--bg) px-4 py-3 text-sm font-semibold">
      <a href={home} className="flex min-h-11 items-center gap-2.5" aria-label="Charan Velavan">
        <span className="grid size-[30px] place-items-center rounded-lg bg-(--ink) text-(--solid)">CV</span>
        <span className="hidden sm:inline">Charan Velavan</span>
      </a>
      {children}
      <a href={back} className="flex min-h-11 items-center gap-2 rounded-full bg-(--tile) px-4">
        <ArrowLeft size={16} aria-hidden /> Back to the lab
      </a>
    </header>
  );
}
