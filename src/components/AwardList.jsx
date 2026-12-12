import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { awards } from "@/lib/award-pages";
import profile from "@/content/profile.json";

export default function AwardList({ compact = false }) {
  const Heading = compact ? "h3" : "h2";
  return (
    <ul className={compact ? "divide-y divide-(--line)" : "grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3"}>
      {awards.map(({ href, title, gallery, year, category, shortDescription, tags }, i) => {
        const highlight = profile.highlights.find((item) => item.more === href);
        return (
          <li key={href} id={highlight ? `aw-${highlight.id}` : undefined} data-reveal>
            <Link href={href} className={compact ? "flex items-center gap-5 py-5 md:gap-8" : "block rounded-2xl"}>
              <div className={`relative shrink-0 overflow-hidden rounded-2xl bg-(--tile) ${compact ? "size-20 md:h-24 md:w-40" : "aspect-video"}`}>
                <Image src={gallery[0].src} alt="" fill loading={!compact && i < 3 ? "eager" : "lazy"}
                  sizes={compact ? "160px" : "(min-width: 1280px) 384px, (min-width: 1024px) 32vw, (min-width: 640px) 48vw, 100vw"}
                  className={gallery[0].src.endsWith("Toastmasters.png") ? "object-contain p-3" : "object-cover"} />
              </div>
              <div className={compact ? "grow" : "mt-4"}>
                <div className="flex items-center justify-between text-sm font-semibold text-(--acc)">
                  {year} · {category}<ArrowUpRight size={18} aria-hidden />
                </div>
                <Heading className="my-2 text-[21px]!">{title}</Heading>
                {!compact && <>
                  <p className="text-(--sub)">{shortDescription}</p>
                  <p className="mt-3 text-sm text-(--mute)">{tags.slice(0, 3).join(" · ")}</p>
                </>}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
