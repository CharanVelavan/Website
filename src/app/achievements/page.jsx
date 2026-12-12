import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { awards } from "@/lib/award-pages";

export default function AchievementsPage() {
  return (
    <main className="mx-auto max-w-[1264px] px-5 pt-8 pb-20 md:px-8 md:pt-14">
      <h1 className="mb-10">Achievements <span className="text-(--acc)">&amp; awards</span></h1>
      <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {awards.map(({ href, title, gallery, year, category, shortDescription, tags }, i) => (
          <li key={href}>
            <Link href={href} className="group block rounded-2xl">
              <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-(--tile)">
                <Image src={gallery[0].src} alt="" fill loading={i < 3 ? "eager" : "lazy"}
                  sizes="(min-width: 1280px) 384px, (min-width: 1024px) 32vw, (min-width: 640px) 48vw, 100vw"
                  className={gallery[0].src.endsWith("Toastmasters.png") ? "object-contain p-5" : "object-cover"} />
              </div>
              <div className="mt-4 flex items-center justify-between text-sm font-semibold text-(--acc)">
                {year} · {category}<ArrowUpRight size={18} aria-hidden />
              </div>
              <h2 className="my-2 text-[21px]!">{title}</h2>
              <p className="text-(--sub)">{shortDescription}</p>
              <p className="mt-3 text-sm text-(--mute)">{tags.slice(0, 3).join(" · ")}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
