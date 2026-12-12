import { achievements } from "./achievements.js";
import profile from "../content/profile.json" with { type: "json" };

// Match site7's cover and gallery order. Some legacy entries also reference
// another event's photos, and Buildathon only has a lab highlight.
export const awards = achievements.map((award) => {
  const href = `/achievements/${award.slug}`;
  const highlight = profile.highlights.find((item) => item.more === href);
  const folder = `/images${href}/`;
  const local = award.images.filter((src) => src.startsWith(folder));
  const sources = local.length
    ? [...new Set([...local, ...Object.keys(award.photoAlts).map((name) => folder + name)])]
    : award.images.length ? award.images : [`/img/${highlight.photo}.webp`];
  const gallery = sources.map((src) => ({
    src,
    alt: award.photoAlts[src.split("/").pop()] ||
      award.media?.images?.find((item) => item.src === src)?.caption || award.title,
  }));
  return { ...award, href, gallery, project: award.links.project || highlight?.project };
}).sort((a, b) => b.year.slice(-4).localeCompare(a.year.slice(-4)));
