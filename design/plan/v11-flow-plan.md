# v11 lab flow — revised for the short home page

Work on v11-flow in design/prototype. Keep generated pages, assets and fonts out of Git. The PAGES branch owns the detailed /about page and the /drive and detail destinations.

| Step | Change | Risk and check |
| --- | --- | --- |
| Done §5 | Accept DeskBot taps from overview, preserve drive controls and offer /drive after two seconds of movement. | Check movement, parking and the new tab. |
| Done §6 | Link all ten case overviews to /projects/<slug>/details. | Verify generated paths. |
| Done §2 | Move the linked stats and Now building. Use a live DeskBot in the freed cell. | Check desktop fit, count animation and phone fallback. |
| Revised 1 | Remove home-only job and awards data, rendering, styles and turntables from site7.py, assemble7.py and v7. Route navigation to /about anchors. | Check no dangling selectors or imports. Preserve individual award and project generation. |
| Revised 2 | Replace the superseded §4 handoff with a direct lab-to-Contact camera move in frame.js. | Scrub both ways for clipping, overlap and bands. |
| Revised 3 | Send the hero and Contact calls to action to /about in the same tab. | Check focus, links, contrast and motion preferences. |
| Revised 4 | Light the two logo rails on entry. | Check both themes and reduced motion. |
| Revised 5 | Show a linked honours bar where case evidence supports it. | Check each claim against cases.js, profile.json or achievements.js and verify slugs and DOIs. |
| §1 | Finish Meet → hero → lab in the existing intro and frame engine, then play the planned tour through Contact. | Check interruption, reverse scrub, the shared photo, per-project destinations, resting hero, Enter guide and reduced motion. |
| §3 | Study the four read-only Deskbot viewers and share motion across the lab, hero and intro. | Check poses, drive interaction and offscreen work. |

Commit each item separately. Regenerate with site7.py, run lint and build, and add focused Playwright coverage in tools for 1440×900, 1280×800 and phone. Report sandbox limits to the coordinator.
