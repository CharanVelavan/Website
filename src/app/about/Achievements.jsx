import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, MicVocal, FileText } from "lucide-react";
import { awards } from "@/lib/award-pages";
import CountUp from "@/components/reactbits/CountUp";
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
        <h2>Published papers <sup><CountUp to={papers.length} /></sup></h2>
      </header>
      <ul className="bio-papers">
        {papers.map(({ title, meta, url }) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <span className="record-journal">{meta}</span>
              <div>
                <h3>{title}</h3>
                <span className="record-doi">DOI {url.split("doi.org/")[1]}</span>
              </div>
              <ArrowUpRight size={30} aria-hidden />
            </a>
          </li>
        ))}
      </ul>
      {contribution && (
        <a className="bio-contribution" href="/papers/buildathon-itu-fgainn-215.pdf">
          <span className="record-journal">{contribution.kind}</span>
          <span>{contribution.title}</span>
          <span className="record-pdf"><FileText size={17} aria-hidden /> PDF</span>
        </a>
      )}
    </section>
  );
}

// Use the presentation and judging photos for these events rather than
// repeating the hardware photos in Projects.
const portraits = {
  "nbuc-24-first-place": "/6.jpg",
  "sih-22-finalist": "/judging-demo.jpeg",
};

function Award({ award }) {
  const { href, title, gallery, slug, year, category } = award;
  const highlight = profile.highlights.find((item) => item.more === href);
  const photo = gallery.find(({ src }) => src.endsWith(portraits[slug])) || gallery[0];

  return (
    <li id={highlight ? `aw-${highlight.id}` : undefined} tabIndex={-1}>
      <Link href={href}>
        {slug === "toastmasters-awards" ? (
          <div className="record-speech" aria-hidden>
            <MicVocal strokeWidth={1.1} size={100} />
          </div>
        ) : (
          <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 639px) 90vw, (max-width: 960px) 46vw, 38vw"
            className="object-cover" />
        )}
        <div className="record-caption">
          <p>{year} <span>·</span> {category}</p>
          <h3>{title}</h3>
        </div>
        <ArrowUpRight size={20} aria-hidden />
      </Link>
    </li>
  );
}

export default function Achievements() {
  return (
    <>
      <section id="achievements" className="bio-chapter" tabIndex={-1}>
        <header className="bio-heading">
          <h2>Achievements <sup><CountUp to={awards.length} /></sup></h2>
          <Link className="bio-link" href="/achievements">View all <ArrowUpRight size={18} aria-hidden /></Link>
        </header>
        <ul className="bio-awards">
          {awards.map((award) => <Award key={award.href} award={award} />)}
        </ul>
      </section>
      <Papers />
    </>
  );
}
