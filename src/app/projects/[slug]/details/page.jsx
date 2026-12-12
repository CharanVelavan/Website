import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import LabBar from "@/components/LabBar";
import DetailNav from "@/components/DetailNav";
import DetailGallery from "@/components/DetailGallery";
import { projectDetails } from "@/lib/project-details";
import { clipDescription } from "@/lib/site-config";

function findProject(slug) {
  const project = projectDetails.find((p) => p.slug === slug);
  if (!project) notFound();
  return project;
}

export async function generateMetadata({ params }) {
  const project = findProject((await params).slug);
  const { title, href } = project;
  const description = clipDescription(project.summary);
  const images = [project.images?.[0] || project.media?.images?.[0]?.src || "/img/sw-dash.webp"];
  return {
    title, description, alternates: { canonical: href },
    openGraph: { type: "article", url: href, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

function ProjectMedia({ project }) {
  const media = project.media?.enabled ? project.media : {};
  const videos = media.videos || (media.video ? [media.video] : []);
  // The captioned media often duplicates the gallery. Keep each photo once.
  const sources = new Set([...(project.images || []), ...(media.images || []).map((item) => item.src)]);
  const images = [...sources].map((src, i) => {
    const item = media.images?.find((image) => image.src === src);
    return { src, alt: item?.alt || item?.caption || `${project.title}, image ${i + 1}`, caption: item?.caption };
  });
  return (
    <>
      {images.length > 0 && <DetailGallery images={images} />}
      {videos.map(({ src, caption }) => (
        <figure key={src}>
          <video src={src} controls playsInline preload="metadata" className="max-h-[65svh] w-full rounded-2xl bg-(--tile)" />
          <figcaption className="mt-2 text-sm text-(--sub)">{caption}</figcaption>
        </figure>
      ))}
    </>
  );
}

function Companies({ items }) {
  return (
    <aside className="self-start rounded-2xl bg-(--tile) p-5 xl:sticky xl:top-24 lg:max-xl:col-start-2">
      <h2 className="mb-4 text-base!">Associated with</h2>
      <ul className="flex flex-wrap gap-5 text-sm xl:flex-col">
        {items.map(({ name, logo, url }) => (
          <li key={name} className="flex items-center gap-3">
            {logo && logo !== "/images/logos/nmcg.png" &&
              <Image src={logo} alt="" width={44} height={44} className="size-11 shrink-0 rounded-lg bg-white object-contain p-1" />}
            {url ? <a href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a> : name}
          </li>
        ))}
      </ul>
    </aside>
  );
}

function Description({ content }) {
  if (!Array.isArray(content)) return <p className="text-(--sub)">{content}</p>;
  return <ul className="list-disc space-y-2 pl-5 text-(--sub) marker:text-(--acc)">
    {content.map((item) => <li key={item}>{item}</li>)}
  </ul>;
}

export default async function ProjectDetailsPage({ params }) {
  const { slug } = await params;
  const project = findProject(slug);
  const { links, recognition, metrics, companies, role, architecture, details } = project;
  const associated = companies?.enabled && companies.list.length > 0;

  return (
    <>
      <LabBar back={`/projects/${slug}`} />
      <div className={`mx-auto grid gap-8 px-5 pb-20 lg:grid-cols-[260px_1fr] lg:px-8 lg:pt-7 ${associated ? "max-w-[1520px] xl:grid-cols-[260px_1fr_224px]" : "max-w-7xl"}`}>
        <DetailNav label="Projects" items={projectDetails} current={slug} />
        <main className="min-w-0 space-y-12 leading-relaxed">
          <header>
            <Link href="/about#projects" className="mb-5 inline-block text-sm font-semibold">← All projects</Link>
            <h1>{project.title}</h1>
            <p className="mt-6 max-w-3xl text-lg text-(--sub)">{project.summary}</p>
            {(links?.demo || links?.report) && (
              <a href={links.demo || links.report} target="_blank" rel="noopener noreferrer"
                className="mt-6 inline-flex rounded-full bg-(--acc) px-5 py-3 text-sm font-semibold text-(--ai) hover:text-(--ai)! hover:underline">
                {links.customButtonText || (links.demo ? "View demo" : "Read the report")} ↗
              </a>
            )}
          </header>
          {recognition?.enabled && <nav aria-label="Recognition" className="flex flex-wrap gap-4 rounded-2xl bg-(--tile) p-5 text-sm font-semibold">
            Recognition
            {recognition.achievements.map((award) => <Link key={award.slug} className="text-(--acc) hover:underline" href={`/achievements/${award.slug}`}>{award.title} →</Link>)}
          </nav>}
          {metrics?.enabled && <dl className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(155px,1fr))]">
            {metrics.results.map(({ label, value, description }) => (
              <div key={label} className="flex flex-col rounded-2xl bg-(--tile) p-4 text-sm">
                <dt className="font-semibold">{label}</dt>
                <dd className="order-first mb-1 text-xl font-semibold text-(--acc)">{value}</dd>
                {description && <dd className="mt-2 text-(--sub)">{description}</dd>}
              </div>
            ))}
          </dl>}
          <ProjectMedia project={project} />
          {role && role.enabled !== false && <section className="space-y-4 rounded-2xl bg-(--tile) p-6">
            <h2>My role</h2>
            <h3 className="text-xl">{role.position}</h3>
            <Description content={role.responsibilities} />
            {role.technologies?.length > 0 && <p className="text-sm text-(--sub)">{role.technologies.join(" · ")}</p>}
          </section>}
          {architecture?.enabled && <section>
            <h2 className="mb-4">Architecture</h2>
            <DetailGallery label="Architecture" images={[{ src: architecture.diagram, alt: architecture.caption, caption: architecture.caption }]} />
          </section>}
          {["problem", "approach", "outcome"].map((key) => (
            <section key={key}>
              <h2 className="mb-4 capitalize">{key}</h2>
              <Description content={details[key]} />
            </section>
          ))}
          <section>
            <h2 className="mb-4">Tech stack</h2>
            <ul className="flex flex-wrap gap-2 text-sm">{project.tags.map((tag) =>
              <li key={tag} className="rounded-full bg-(--tile) px-3 py-1">{tag}</li>)}</ul>
          </section>
          <a href={`/projects/${slug}`} className="block border-t border-(--line) pt-6 text-center">← Back to the lab</a>
        </main>
        {associated && <Companies items={companies.list} />}
      </div>
    </>
  );
}
