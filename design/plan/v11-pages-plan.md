# v11 pages

Work on v11-pages only. Leave the lab sources and generated assets out of commits.
Claude owns browser review at 1440×900 and 1280×800, then phone and reduced motion.

| Step | Files and work | Risk and check |
| --- | --- | --- |
| 1 | Trace the Next layouts, lab tokens, source data and site7.py output | Compare slugs, routing order and SEO before changes |
| 2 | Share a lab shell in src/components and scope it in src/app | Check theme startup, auto mode, typography and isolation from legacy pages |
| 3 | Rebuild src/app/achievements from the achievements array | Check every entry and destination |
| 4 | Adapt the legacy achievement detail layout and metadata | Compare content and structured data with generated HTML |
| 5 | Separately switch next.config.mjs and site7.py to Next achievement pages | Preserve sitemap, check fresh output and SEO checker compatibility |
| 6 | Map lab cases to src/lib/projects and fill the three gaps from case content | Check all ten slugs and asset paths |
| 7 | Add src/app/projects/[slug]/details and exclude details from section rewrites | Check case, section and detail routing and back links |
| 8 | Inspect DeskBot reference and GLB, build terrain and track dynamics in src/app/drive | Test ground contact, steering, collisions and boundaries |
| 9 | Connect the model, chase camera, keyboard and touch input | Check loading, reduced motion, input release and cleanup |
| 10 | Lint, build and run production HTTP checks | Check all requested URLs, metadata, sitemap and git status |

Commit each working step locally. Report sandbox limits and hand off visual checks to Claude.

## Two-tab update

The FLOW agent owns the home page and its navigation. Keep /achievements, all detail routes and /drive.
Complete the project routes first so the new /about tiles have live destinations. Then commit each section in order.

| Section | Files and work | Check |
| --- | --- | --- |
| #about | src/app/about, shared shell and lab bar, current work, portrait and linked logos | Compare profile.json and Meet Charan, test canonical and sitemap |
| #projects | Ten linked tiles from the shared project records and lab covers | Check all ten destinations and images |
| #achievements and #papers | Share the award list, add published papers and DOI links | Check six awards and verify links against profile.json |
| #internships | Four roles, dates, logos and contributions from the profile | Check names, logo destinations and order |
| #contact | Match lab contact links, add restrained reveals, hover and counters | Check anchors, keyboard focus and reduced-motion defaults |

Repeat lint, production build, HTTP and SEO checks including /about. Use a temporary build copy with local dependencies
because Turbopack rejects the worktree dependency symlink. The sandbox blocks normal index and HEAD locks, so preserve
the local v11-pages commit chain with a temporary Git index and metadata and verify a bundle for handoff.
