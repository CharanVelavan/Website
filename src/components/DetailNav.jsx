import Link from "next/link";

export default function DetailNav({ label, items, current }) {
  return (
    <nav aria-label={label} className="sticky top-[68px] z-[1] self-start bg-(--bg) py-2 lg:top-24 lg:max-h-[calc(100svh-120px)] lg:overflow-auto lg:rounded-2xl lg:bg-(--tile) lg:p-5">
      <p className="mb-4 hidden justify-between font-semibold lg:flex">
        {label}<span className="text-(--acc)">{items.length}</span>
      </p>
      <ol className="flex gap-2 overflow-x-auto p-1 text-sm lg:block lg:overflow-visible">
        {items.map(({ slug, title, href, year }) => (
          <li key={slug} className="shrink-0 lg:relative lg:border-l lg:border-(--line) lg:pl-4 lg:last:border-transparent">
            <Link href={href} aria-current={slug === current ? "page" : undefined}
              className="block rounded-xl bg-(--tile) px-3 py-2 text-(--sub) aria-[current]:font-semibold lg:py-2.5 lg:aria-[current]:bg-(--solid)">
              <span aria-hidden className={`absolute top-4 -left-[5px] hidden size-[9px] rounded-full lg:block ${slug === current ? "bg-(--acc)" : "bg-(--mute)"}`} />
              {year && <span className="hidden text-(--mute) lg:block">{year}</span>}
              {title}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
