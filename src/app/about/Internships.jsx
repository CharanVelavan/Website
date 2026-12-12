import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import CountUp from "@/components/reactbits/CountUp";
import LogoLoop from "@/components/reactbits/LogoLoop";
import profile from "@/content/profile.json";
import "./record.css";

export function LogoStrip() {
  const groups = Object.entries({ worked: "Worked at", recognised: "Recognised by" }).map(([key, label]) => ({
    label,
    logos: profile.logos.filter(({ group }) => group === key).map(({ file, mono, ...logo }) => ({
      ...logo, src: `/img/${mono ? file.replace(/\.png$/, "-black.png") : file}`,
    })),
  }));
  return <LogoLoop groups={groups} ariaLabel="Employers and recognition" />;
}

export default function Internships() {
  return (
    <section id="internships" className="bio-chapter" tabIndex={-1}>
      <header className="bio-heading">
        <h2>Internships <sup><CountUp to={profile.experience.length} /></sup></h2>
      </header>
      <div className="bio-timeline">
        {profile.experience.map((job) => (
          <article key={job.id} id={`xp-${job.id}`} tabIndex={-1}>
            <div className="record-period">
              <div className="record-employer">
                <Image src={`/img/${job.logo}`} alt="" fill unoptimized className="object-contain object-left" />
              </div>
              <p>{job.dates.replace(" - ", " – ")}</p>
            </div>
            <div className="record-job">
              <h3>{job.company}</h3>
              <p>{job.role}</p>
              <ul>
                {job.delivered.map((line) => (
                  <li key={line}>{job.id === "ssn" ? line.replace("; published in the Journal of Optics, 2024", ". Published in the Journal of Optics in 2025.") : line}</li>
                ))}
              </ul>
              {job.note && <small>{job.note}</small>}
              {job.link && <Link className="bio-link" href={`${job.link}/details`}>
                View project <ArrowUpRight size={18} aria-hidden />
              </Link>}
            </div>
            <p className="record-figure"><strong>{job.figure[0]}</strong>{job.figure[1]}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
