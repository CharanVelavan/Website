import { achievements } from "@/lib/achievements";
import { SITE_URL as BASE_URL } from "@/lib/site-config";
import LAB_CASES from "@/content/lab-cases.json";

// the home page is the 3D lab; each case study has its own /projects/<slug> page (next.config.mjs, site7.py)
export default function sitemap() {
  const achievementPages = achievements.map((a) => ({
    url: `${BASE_URL}/achievements/${a.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [
    { url: BASE_URL, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    ...LAB_CASES.map((slug) => ({ url: `${BASE_URL}/projects/${slug}`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 })),
    { url: `${BASE_URL}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/achievements`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE_URL}/resume`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/resume/skills`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/resume/internships`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/resume/certifications`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/resume/publications`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/resume/educations`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    ...achievementPages,
  ];
}
