import Link from "next/link";
import AwardList from "@/components/AwardList";
import { awards } from "@/lib/award-pages";
import profile from "@/content/profile.json";

// The Journal of Optics PDF and v7/cases.js give the publication year and DOI.
// The older profile lists the submission year and links to the lab.
const papers = profile.more.filter((item) => item.kind === "Paper").map((item) =>
  item.url === "/projects/thz-bandpass-filter" ? {
    title: "Design and implementation of miniaturized dual-mode terahertz bandpass filter based on swastik slotted fractals",
    meta: "Journal of Optics · 2025",
    url: "https://doi.org/10.1007/s12596-025-02915-0",
  } : item
);
const contribution = profile.more.find((item) => item.kind === "ITU contribution");

export default function Achievements() {
  return (
    <section id="achievements">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2>Achievements <span data-count>{awards.length}</span></h2>
        <Link className="py-2 text-sm font-semibold text-(--acc) hover:underline" href="/achievements">View all →</Link>
      </div>
      <AwardList compact />
      <section id="papers" className="mt-16">
        <h3 className="mb-6 text-2xl">Published papers <span data-count>{papers.length}</span></h3>
        <ul className="grid gap-4 md:grid-cols-2">
          {papers.map(({ title, meta, url }) => (
            <li key={url} data-reveal>
              <a className="flex h-full flex-col gap-4 rounded-2xl bg-(--tile) p-6" href={url} target="_blank" rel="noopener noreferrer">
                <span className="text-sm text-(--sub)">{meta}</span>
                <strong className="text-xl leading-tight font-semibold">{title}</strong>
                <span className="mt-auto text-sm text-(--acc)">DOI {url.split("doi.org/")[1]} ↗</span>
              </a>
            </li>
          ))}
        </ul>
        {contribution && <a href="/papers/buildathon-itu-fgainn-215.pdf" className="mt-4 inline-block py-2 text-(--sub)">
          <span className="font-semibold">{contribution.kind}</span> · {contribution.title} ↗
        </a>}
      </section>
    </section>
  );
}
