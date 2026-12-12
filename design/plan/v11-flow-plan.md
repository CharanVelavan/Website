# v11 lab flow

Work on v11-flow in design/prototype/v7. Commit each numbered step separately. Keep generated lab pages, assets and fonts out of Git.

| Step | Change | Risk and check |
| --- | --- | --- |
| §4 | Coordinate frame.js lab exit with Experience styles and header. | Scrub both directions. Check the outgoing card, room edge and sticky header at 1440×900 and 1280×800. |
| §5 | Trace drive.js, pilot.js and lab.js through entry, input and exit. Add the delayed /drive link. | Check actual movement, input focus, prompt timing and restored controls. |
| §6 | Add the slug-specific detail link to the shared case UI. | Check all ten paths and retain /achievements. |
| §2 | Reposition stats and Now building in the hero, add the live DeskBot and actions. | Check grid fit, count links, theme and reduced motion on desktop and phone. |
| §1 | Reorder Meet, hero and lab in the existing intro and frame engine. Share the photo and project tile destinations. | Test interruption, reverse scrub, direct navigation, reduced motion and the guide through Contact. |
| §3 | Compare the read-only Deskbot viewers with deskbot.js and the intro models. Reuse the rig and lighting across all three placements. | Check scroll poses, drive controls, loading and offscreen work. |

Regenerate with site7.py, run lint and build, and add focused Playwright coverage under design/prototype/tools. Record any browser or sandbox limits for coordinator review.
