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
