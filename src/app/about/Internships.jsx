import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import profile from "@/content/profile.json";

export default function Internships() {
  return (
    <section id="internships" className="bio-chapter" tabIndex={-1}>
      <header className="bio-heading">
        <h2>Internships <sup>{profile.experience.length}</sup></h2>
      </header>
      <div className="bio-timeline">
        {profile.experience.map((job) => (
          <article key={job.id} id={`xp-${job.id}`} tabIndex={-1}>
            <header>
              <div>
                <p>{job.dates.replace(" - ", " – ")}</p>
                <h3>{job.company}</h3>
              </div>
              <div className="bio-employer">
                <Image src={`/img/${job.logo}`} alt="" fill unoptimized className="object-contain" />
              </div>
            </header>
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
          </article>
        ))}
      </div>
    </section>
  );
}
