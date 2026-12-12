import Link from "next/link";
import { notFound } from "next/navigation";
import DetailNav from "@/components/DetailNav";
import DetailGallery from "@/components/DetailGallery";
import { awards } from "@/lib/award-pages";
import { SITE_URL } from "@/lib/site-config";
import person from "@/content/person.ld.json";

const sections = {
  context: "Context", challenge: "The challenge", solution: "Our solution",
  myRole: "My role", impact: "Impact and results", recognition: "Recognition",
};
const labels = {
  website: "Event website", report: "Read the report", github: "GitHub",
  certificate: "View certificate", news: "News article",
};

export default async function AchievementDetailPage({ params }) {
  const { slug } = await params;
  const award = awards.find((item) => item.slug === slug);
  if (!award) notFound();

  const links = Object.entries(award.links).filter(([key, url]) => url && key !== "project");
  const schema = {
    "@context": "https://schema.org", "@type": "CreativeWork", name: award.title,
    description: award.shortDescription, url: SITE_URL + award.href,
    image: SITE_URL + award.gallery[0].src, award: `${award.event} · ${award.result}`,
    author: { "@type": person["@type"], "@id": person["@id"], name: person.name, url: person.url },
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-5 pb-20 lg:grid-cols-[280px_1fr] lg:gap-12 lg:px-8 lg:pt-7">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <DetailNav label="Achievements" items={awards} current={slug} />
      <main className="min-w-0 space-y-10">
        <Link href="/achievements" className="inline-block text-sm font-semibold">← All achievements</Link>
        <header>
          <p className="mb-4 text-sm font-semibold text-(--acc)">{award.category} · {award.year} · {award.result}</p>
          <h1>{award.title}</h1>
          <p className="mt-6 max-w-3xl text-xl text-(--sub)">{award.summary}</p>
          <ul className="mt-6 flex flex-wrap gap-2 text-sm">
            {award.tags.map((tag) => <li key={tag} className="rounded-full bg-(--tile) px-3 py-1">{tag}</li>)}
          </ul>
        </header>
        {award.project && <a className="flex justify-between rounded-2xl bg-(--tile) p-5 font-semibold text-(--acc)" href={award.project}>
          View the project in the lab <span aria-hidden>→</span>
        </a>}
        <DetailGallery images={award.gallery} />
        {award.timeline && <section>
          <h2 className="mb-6">Timeline of awards</h2>
          <ol className="space-y-6 border-l border-(--line) pl-6">
            {award.timeline.map((item) => (
              <li key={item.date + item.title} className="relative rounded-2xl bg-(--tile) p-5">
                <span className="absolute top-6 -left-[30px] size-2.5 rounded-full bg-(--acc)" />
                <p className="text-sm text-(--acc)">{item.date} · {item.level} · {item.result}</p>
                <h3 className="my-2 text-xl">{item.title}</h3>
                <p className="text-(--sub)">{item.description}</p>
              </li>
            ))}
          </ol>
        </section>}
        {Object.entries(sections).map(([key, heading]) => award.details[key] && (
          <section key={key} className={key === "myRole" ? "rounded-2xl bg-(--tile) p-6" : ""}>
            <h2 className="mb-4">{heading}</h2>
            <p className="max-w-[75ch] text-lg leading-relaxed text-(--sub)">{award.details[key]}</p>
          </section>
        ))}
        {links.length > 0 && <nav aria-label="Related links" className="flex flex-wrap gap-5">
          {links.map(([key, href]) => <a key={key} className="font-semibold text-(--acc) hover:underline" href={href}>{labels[key]} ↗</a>)}
        </nav>}
        <Link href="/achievements" className="block border-t border-(--line) pt-6 text-center">← All achievements</Link>
      </main>
    </div>
  );
}
