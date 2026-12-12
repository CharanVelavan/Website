import Image from "next/image";
import Link from "next/link";
import profile from "@/content/profile.json";

export default function Internships() {
  return (
    <section id="internships" className="grid items-start gap-8 lg:grid-cols-[1fr_2.5fr]">
      <h2 className="lg:sticky lg:top-24">Internships <span data-count>{profile.experience.length}</span></h2>
      <div className="space-y-12">
        {profile.experience.map((job) => (
          <article key={job.id} id={`xp-${job.id}`} data-reveal className="border-t border-(--line) pt-6">
            <header className="flex flex-wrap items-center gap-4">
              <Image src={`/img/${job.logo}`} alt="" width={96} height={60} unoptimized
                className="h-16 w-24 rounded-xl border border-(--line) bg-white object-contain p-2" />
              <div>
                <h3 className="mb-1 text-[21px]">{job.company}</h3>
                <p className="text-(--sub)">{job.role}</p>
              </div>
              <p className="text-sm font-semibold text-(--acc) md:ml-auto">{job.dates.replace(" - ", " – ")}</p>
            </header>
            <ul className="mt-6 list-disc space-y-2 pl-5 text-(--sub) marker:text-(--acc)">
              {job.delivered.map((line) => (
                <li key={line}>{job.id === "ssn" ? line.replace("; published in the Journal of Optics, 2024", ". Published in the Journal of Optics in 2025.") : line}</li>
              ))}
            </ul>
            {job.note && <p className="mt-3 text-sm text-(--mute)">{job.note}</p>}
            {job.link && <Link className="mt-3 inline-block py-2 text-sm font-semibold text-(--acc) hover:underline" href={`${job.link}/details`}>
              View project →
            </Link>}
          </article>
        ))}
      </div>
    </section>
  );
}
