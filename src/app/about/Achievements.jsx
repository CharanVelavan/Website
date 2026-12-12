import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, FileText } from "lucide-react";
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

function Papers() {
  return (
    <section id="papers" className="bio-chapter" tabIndex={-1}>
      <header className="bio-heading">
        <h2>Published papers <sup>{papers.length}</sup></h2>
      </header>
      <ul className="bio-papers">
        {papers.map(({ title, meta, url }) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <span><FileText size={24} aria-hidden /> {meta}</span>
              <h3>{title}</h3>
              <span>DOI {url.split("doi.org/")[1]} <ArrowUpRight size={20} aria-hidden /></span>
            </a>
          </li>
        ))}
      </ul>
      {contribution && (
        <a className="bio-contribution" href="/papers/buildathon-itu-fgainn-215.pdf">
          <strong>{contribution.kind}</strong> {contribution.title} <ArrowUpRight size={20} aria-hidden />
        </a>
      )}
    </section>
  );
}

export default function Achievements() {
  return (
    <>
      <section id="achievements" className="bio-chapter" tabIndex={-1}>
        <header className="bio-heading">
          <h2>Achievements <sup>{awards.length}</sup></h2>
          <Link className="bio-link" href="/achievements">View all <ArrowUpRight size={18} aria-hidden /></Link>
        </header>
        <ul className="bio-awards">
          {awards.map(({ href, title, gallery, year, category }) => {
            const highlight = profile.highlights.find((item) => item.more === href);
            return (
              <li key={href} id={highlight ? `aw-${highlight.id}` : undefined} tabIndex={-1}>
                <Link href={href}>
                  <div className="bio-award-meta">
                    <span className="bio-year">{year}</span>
                    <span className="bio-category">{category}</span>
                  </div>
                  <div className="bio-cover">
                    <Image src={gallery[0].src} alt="" fill sizes="144px"
                      className={gallery[0].src.endsWith("Toastmasters.png") ? "object-contain p-2" : "object-cover"} />
                  </div>
                  <h3>{title}</h3>
                  <ArrowUpRight size={24} aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <Papers />
    </>
  );
}
