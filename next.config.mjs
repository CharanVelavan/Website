import { readFileSync } from "node:fs";
import LAB_CASES from "./src/content/lab-cases.json" with { type: "json" };

// the lab's case studies (site7.py checks this list against CASES in design/prototype/v7/cases.js), and the old projects
// that are achievements
const CASE_SLUGS = LAB_CASES.join("|");
const ACHIEVEMENT_PROJECTS = ["sih-23-finalist", "nbuc-24-first-place", "inventors-challenge-23", "sih-22-finalist"];

// Hashes of the lab's asset folders, written by site7.py before every dev and build. Without them the plain addresses work
let versions = {};
try { versions = JSON.parse(readFileSync(new URL("./public/asset-versions.json", import.meta.url), "utf8")); } catch {}
const assetBase = (folder) => (versions[folder] ? `/v/${versions[folder]}/${folder}` : `/${folder}`);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the workspace root — a stray lockfile two levels up otherwise makes
  // Next.js guess the wrong root and warn on every build.
  turbopack: {
    root: import.meta.dirname,
  },
  env: { MODELS_BASE: assetBase("models"), VENDOR_BASE: assetBase("vendor") },
  // The address holds a hash of the content, so a browser never needs to ask for the same file twice
  async headers() {
    return [{
      source: "/v/:hash/:folder(img|media|models|vendor)/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    }];
  },
  // The old Vercel host served a full duplicate of the site. Send it to the
  // real domain so search engines index one copy.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "charanvelavan-portfolio.vercel.app" }],
        destination: "https://www.charanvelavan.com/:path*",
        permanent: true,
      },
      // The 3D lab replaced the project pages: each case study is served at its own /projects/<slug> (rewrites below),
      // and the four old projects that were also achievements go to their achievement page. The old site is kept on the
      // website-legacy branch.
      ...ACHIEVEMENT_PROJECTS.map((slug) => ({ source: `/projects/${slug}`, destination: `/achievements/${slug}`, permanent: true })),
      { source: "/projects", destination: "/", permanent: true },
      // The short address for the résumé. Temporary, so it can become a page of its own later.
      { source: "/cv", destination: "/resume.pdf", permanent: false },
      // The older résumé pages are out of date; /about and the PDF replace them.
      { source: "/resume/internships", destination: "/about#internships", permanent: true },
      { source: "/resume/publications", destination: "/about#papers", permanent: true },
      { source: "/resume/:path*", destination: "/about", permanent: true },
    ];
  },
  // The home page is the 3D lab: a static page that design/prototype/site7.py builds into public/ before every build
  async rewrites() {
    // each case study is the lab opened on that project, with the plain case study in the HTML (site7.py builds them)
    return {
      beforeFiles: [
        { source: "/", destination: "/lab.html" },
        { source: "/v/:hash/:folder(img|media|models|vendor)/:path*", destination: "/:folder/:path*" },
        { source: `/projects/:slug(${CASE_SLUGS})`, destination: "/projects/:slug.html" },
        { source: `/projects/:slug(${CASE_SLUGS})/:sec((?!details(?:/|$))[^/]+)`, destination: "/projects/:slug.html" },
      ],
    };
  },
};

export default nextConfig;
