import { awards } from "@/lib/award-pages";
import { SITE_NAME } from "@/lib/site-config";

export function generateStaticParams() {
  return awards.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const award = awards.find((item) => item.slug === slug);
  if (!award) return {};

  const title = `${award.title} · ${SITE_NAME}`;
  const description = award.shortDescription;
  const images = [award.gallery[0].src];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: award.href },
    openGraph: { type: "website", url: award.href, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default function AchievementSlugLayout({ children }) {
  return children;
}
