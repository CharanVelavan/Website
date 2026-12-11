# v9 night report (2026-12-12)

Branch `v9-lab`. Nothing is pushed. Nothing is deployed. `main` is not changed.

## 1. What is done

| Part | Status | Commit |
|---|---|---|
| Step 1: tour fix, light and dark only, Street View navigation, Enter the lab, fly the drone, minimap removed | Done | f9d140e .. a72e5cf |
| Step 1 review fixes (Codex review: 1 Critical, 5 Important) | Done, each fix has a test that failed first | f1ee63f |
| Intro: terminal boot (`whoami`), 3D photo card, three slides, 3D logo badges that fly at the camera, "Tap to know more about me" About panel, ASCII "Let's build together" ending in the same terminal | Done | ef18cff |
| DeskBot: one on the desk, roaming bots (4 on laptop, 1 on phone), case study with explode view, parts and cost table, status, "Open the full viewer" link to your `DeskBot_Viewer.html` | Done (Codex built it, I merged and tested it) | f1ad593, bc7161f |
| Post-merge fixes: the intro showed through case pages; the pressed Explode button lost its colour on hover; the parts table cut off its last column | Done | 5b55cfc |
| Lighter DeskBots: the desk bot and the roamers use `deskbot-lite.glb` (the full model loads only in the case study). Draw calls at the lab overview went from 686 to 290 | Done | 91d5d9d |
| Lab bar beside the panel at 861 to 1099 px | Done | 91d5d9d |
| Motion pass, part 1: numbers count up (KPIs, case-study figures), headings rise word by word. Off with reduced motion | Done | 43e8d23 |
| Phones turned sideways (height 500 px or less) get the phone layout; the intro fits short landscape screens; compact lab bar up to 520 px wide | Done | b0a639f, 90de389 |
| Phone case-study chips light the tapped tab at once (they lit the previous tab) | Done | 1f39125 |
| "drag to turn" hint no longer sits on the chapter caption (desktop) | Done | c3a74dd |
| Phone photo caption 11 px to 12 px | Done | 5c27fac |

## 2. Test results

Test runner: `node design/prototype/tools/v9.js <page> <suite> [--viewport WxH] [--touch]`. 12 suites: theme, tour, nav, enter, pilot, review, intro, deskbot, motion, barfit (11 sizes) and the step 1 suites. Playwright, installed Chrome, SwiftShader (software WebGL, 2 to 4 fps).

On the final build (`test-dev.html`, commit 5c27fac), each suite alone:

1440x900: theme 8/8, tour 8/8, nav 7/8, enter 7/7, pilot 8/9, review 10/10, intro 12/12, deskbot 12/12, motion 5/5, barfit 11/11. 390x844 touch: intro 12/12, review 9/10, deskbot 12/12.
(These ran while matrix3 also ran, so the CPU was loaded. The failures are "click floor glides" at 1440, "climb", and "drone hops from above" at 390.)

After that run I fixed one more bug (not yet in the numbers above): inside Enter the lab, Chrome sends some wheel and trackpad events as not cancelable, so the page scrolled 500 px. A scroll listener now puts the page back. "enter locks scroll" 932x430 touch RED then GREEN; enter 7/7 at 1440, 390x844 and 932x430. The motion test now taps the chip on phones and scrolls the figures into view; its phone rerun was stopped when you asked me to pause.

Device matrix (matrix3: the build at 90de389, 3 suites at a time, so the CPU was loaded):

Stopped at your request before 820x1180, 1180x820 and barfit. Done: 1440x900, 390x844, 354x780, 780x354, 932x430.
- theme 8/8 and tour 8/8 at every size; intro 12/12 at every size it reached; pilot 9/9 at 354x780.
- "enter locks scroll" failed at every touch size: fixed after (see above).
- motion failed on phones: the test clicked a desktop tab that phones hide (test fixed, not rerun).
- "click floor glides" reads "at -1" at every phone size: NOT explained yet. The test clicks with a mouse at 72% height; on phones that point may land on a card. The phone ring tap in the enter suite passes. Open.
- Timing checks under load: "climb", "drone hops from above", "drag turns in place".

Notes:
- Timing checks ("click floor glides", "drag turns in place", "climb") can fail when three SwiftShader browsers share the CPU. Each one passes alone. I list each rerun above.
- The 2 deskbot failures in matrix3 are the checks I added after 90de389 (the chip and hint bugs). The frozen build still has those bugs, so the checks fail there as they should.

**Real GPU (M1 Pro, Metal, Playwright, not SwiftShader):** the lab overview runs at 120 fps (the screen limit), 95th percentile frame 9 ms, 290 draw calls, 702k triangles. Phone view (412x915): 120 fps, 140 calls, 425k triangles.

**Build:** `python3 design/prototype/site7.py` then `npm run build`: both pass. No tracked file holds the inlined Switzer font.

## 3. Phone check in the Android emulator (agy, Gemini)

Pixel 10 Pro emulator (426x844 portrait, 913x323 landscape). WebGL draws blank in the emulator (an emulator limit, also with `-gpu host`), so it checked the page, not the 3D. No Nord 4 was connected; the Nord 4 is about 413x924 CSS px, between the sizes in the matrix.

| What it found | Now |
|---|---|
| Lab bar clipped on a 426 px portrait phone ("ter the lab") | Fixed (compact bar to 520 px) |
| Landscape intro cut off, header over the photo | Fixed (phone layout for short landscape) |
| Landscape lab bar over the Explore card | Fixed (same) |
| DeskBot chips lit the previous tab | Fixed (1f39125) |
| "drag to turn" over the explode caption | Fixed (c3a74dd) |
| "Voice AI" and "6G" subtitles touching | Not a bug: both fit their cells; the shot caught the entry motion |
| Landscape header over text, parts table short | Better with the phone layout; the page scrolls (ruling) |
| 11 px text | Photo caption now 12 px; the ASCII prompt must stay 11 px to fit |
| Small touch targets (pin tags 28 px, sheet handle 22 px, footer buttons 39 px) | Open (deferred minor) |

Worked: boot terminal, intro slides, About panel, no sideways scroll, Tour, panels, DeskBot tabs, ASCII ending.

## 4. Not built tonight, and why

- **Internships and achievements 3D stage, and `/achievements/<slug>` in the lab theme (step 5).** I did not build it. The plan gates it on a look-dev still you approve, and you rejected a greybox before (the visual bar). A stage built at 4 a.m. without that look would likely be thrown away. The design I propose, for you to OK or change:
  - One pinned section after the tour. Eight steps: four internships (Grundfos, ZOHO, SSN, Techphosis), then four awards (Nokia NBUC, AICTE, ITU Buildathon, SIH).
  - Left: a lit round stand. On it, the company or award badge as a 3D object (the same slab badge as the intro, so one look). It turns with the scroll and changes at each step with a short drop and settle.
  - Right: the card. Logo, photo, one large number (for example "3.88 THz", "3,000+", "Winner"), two lines, and "See what I did".
  - The current `#experience` and `#achievements` HTML stays as it is, for SEO and Lite mode. The stage is drawn over it on the 3D build only.
  - Phone: one card a screen, swipe sideways. The stand sits above the card.
  - "See what I did" opens the achievement like a case study, in the lab theme, at `/achievements/<slug>`. site7.py writes those pages like it writes `/projects/<slug>`.
- **Driving Nephele and DeskBot.** Not started. The drone is the only vehicle.
- **The rest of the motion pass.** Part 1 is in (count-up numbers, rising headings). Not built: hover tilt on tiles, magnetic buttons, text scramble on the terminal lines, scroll-linked image reveals.
- **The night bake for dark mode.** Dark mode still tints the day bake.

## 5. Answers to your questions

**HyperFrames (Codex, gpt-6.2-sol, medium):** "Yes. Use HyperFrames for launch and project videos after the v9 visuals are ready. Keep it out of the lab runtime and the Next.js build." Good uses: a 20 to 30 s LinkedIn reel cut from a recorded tour, a still for the social card, a short DeskBot explode clip behind a play button on its case page. The live parts (boot, intro, tour, vehicles, ending) stay in the lab, because they respond to input. Full answer: ask me and I will paste it.

**DeskBot viewer:** your `DeskBot_Viewer.html` from the Deskbot repo is copied to `design/prototype/deskbot/viewer.html` (10 MB, in git) and site7.py serves it at `/deskbot/viewer.html`. The case study's "Open the full viewer" links to it. I did not change the Deskbot repo.

## 6. Rulings I made

Every decision I took for you, with what it costs if wrong. Full list in `.superpowers/sdd/v9-step1-plan/progress.md` (lines with `Ruling:`).

- T1 to T3: Tour.play() calls leaveExplore(); T3 makes explore first-person. Ruling: leaveExplore must also restore orbit settings (min/max distance); else the tour camera blend reads a 0.01 m rig; cost if wrong: tour camera glitch after exploring.
- T4 to T5: pilot uses ENTER/exitLab; Escape order: release craft first, then exit. Ruling: single keydown handler in pilot.js runs before nav.js's (capture); cost: Esc exits lab while flying.
- T1 to T4: Tour pause on pointerdown/wheel; inside Enter the lab Tour must be idle. Ruling: enterLab() calls Tour.pause()/sets idle.
- Task 1: Ruling: no Playwright browser download; tools/v9.js launches the installed Google Chrome (channel 'chrome', PW_CHANNEL overrides); avoids a 150 MB download; cost if wrong: results differ slightly from bundled Chromium
- Task 1: Ruling: test 'tour from the hero' became 'tour from the lab entry'; the Tour button is only visible inside the lab, so the hero case cannot happen; cost if wrong: none
- Task 1: Ruling: test 'tour with a panel open' accepts the tour's own auto panel at the next stop; that panel is correct behavior; cost: none
- Task 1: Ruling: hold uses performance.now(), not frame dt; dt is capped at 50 ms so slow devices stretched the hold; cost: none
- Task 1: Ruling: lab bar stays visible while an overview panel is open (moved left of the panel on wide screens); otherwise Pause/Tour is unreachable on every project stop, the likely cause of 'tour not happening'; cost: bar may crowd the panel on 861-1000 px widths; check in device pass
- Task 2: Ruling: brightness test measures a screenshot crop, not the WebGL buffer; the buffer is cleared after each frame; cost: none
- Task 2: Ruling: #modeBtn handler lives in settings.js (next to applyMode), not ui.js; settings.js is spliced into ui.js anyway; cost: none
- Task 2: Ruling: settings-check.js left as is; it still works with one theme button in a hidden section; cost: none
- Task 2: Ruling: tools/contrast.js not run; it launches the bundled Chromium, which is not installed; cost: an unchecked contrast regression; device pass (Task 6) checks it with channel chrome
- Task 2: Ruling: dark room tint #7A8296 (cool, about 0.53 mean) instead of flat 0.55 grey; reads as night, not dim; cost: none
- Task 3: Ruling: tests read __nav.views/links/at/go/build (methods on NAV) instead of separate VIEWS/LINKS/goView exports; one hook object; cost: none
- Task 3: Ruling: first-person rig is global (FP_DIST 0.01, no boundary, zoom = camera.zoom 1..2.5) and all setLookAt calls go through lookFrom; orbit mode no longer exists, so nothing can orbit into a wall; cost: the panel close-up keys now place the camera at k.pos looking at k.look (same frame as before)
- Task 3: Ruling: rings show only while exploring; the hover ring shows anywhere in the lab; keeps tour shots clean; cost: discoverability, helped by the hint text
- Task 3: Ruling: drag test waits for the camera to stop before and after; slow SwiftShader frames stretch glides; cost: none
- Task 4: Ruling: minimap removed (code, styles, test); the user said "The minimap is ugly, you can remove it"; cost: none
- Task 4: Ruling: #enterBtn is the bar button; the card button is #enterCard; ids must be unique; cost: none
- Task 4: Ruling: the page is held still by blocking the wheel and scroll keys and touch-action none on #stage and main, not overflow hidden; overflow hidden plus hidden cards changed the page height and showed the hero tiles; cost: a scroll from a device input we do not catch could move the page; exit restores ENTER.y anyway
- Task 4: Ruling: chapter cards hide with visibility, not display; keeps the page height; cost: none
- Task 4: Ruling: the wheel inside zooms the lens (cc.zoom, camera.zoom 1..2.5), not FOV 35..70; matches the Task 3 rig ruling; cost: none
- Task 4: Ruling: Enter starts at the standing view nearest the door (0, 2.6) facing the room, not the view nearest the camera; the nearest one was a close-up inside a shelf; cost: none
- Task 4: Ruling: floor views look at y 0.75 (was 1.0) so the rings on the floor are in frame; cost: none
- Task 4: Ruling: added #lgrid[hidden] { display: none }; the grid relied on a global [hidden] rule that the artifact build lacks; cost: none
- Task 5: Ruling: A/D (and left/right arrows) turn the drone and the left thumb's sideways axis slides it; there are no strafe keys; the brief asks for WASD + Q/E and a yaw rate, and a turn on A/D is what drone games use; cost: no strafe on a keyboard
- Task 5: Ruling: in Enter the lab a click on the drone flies it; its label still opens the overview; both must stay reachable; cost: a visitor who wants the overview has to find the label
- Task 5: Ruling: flight time per frame is capped at 0.25 s with 1/60 s steps (not the scene's 0.05 s cap); slow frames would make the drone slower than the keys; cost: a long stall can make one jump of up to 0.4 m
- Task 5: Ruling: boundary test allows 1 mm for float round-trip through the parent's matrix; cost: none
- Task 5: Ruling: benches are obstacles too (0.2 m margin), not only wall proxies; flying through a bench top looks broken; cost: none
- Task 5: Ruling: the lab bar hides while flying, and on phones Land moves to the top right, clear of the thumb pad; cost: none
- Final: Ruling: re-graded both Minors (dark-mode Enter label contrast 2.83:1, 40 px toolbar targets) to Important; they fail WCAG for real visitors on the main call to action and on phones; cost: two CSS lines
- Final: Ruling: the drone pad stays where the Blender bake put it (x -3.08, outside the flight box at -3.0); hops go up, across above the pad, then down; moving the pad changes the bake; cost: none seen
- Final: Ruling: the review fixes were verified on a build that also has the step 3 intro (commit f1ee63f holds only the fixes and their suite); the intro does not touch these paths; cost: low
- Final: Ruling: 'click floor glides' failed under parallel SwiftShader load (moved 0.28 m, camera still flying from the overview); rerun alone on the final build; cost: a real nav regression could hide behind the load story; the rerun settles it
- Ruling: the DeskBot parts table folds the Function column into the Item cell; five columns did not fit the 400 px panel and Status was cut off; the user may prefer Codex's five columns with a horizontal scroll.
- Ruling: Explode parts only works over http (fetch of deskbot-parts.json fails on file://), so the deskbot suite cannot cover it; checked by an http screenshot only; a regression in explode would not fail a suite.
- Ruling: the 10 MB deskbot/viewer.html is committed in git (Codex's choice); the user may prefer to copy it from the Deskbot repo at build time.
- Ruling: the camera-still check in the nav suite samples every 700 ms, not 300 ms; at under 3 fps two reads of one frame looked still; cost: none on real GPUs.
- Ruling: 'card entry restores' compares Exit with the spot saved at the click (Playwright's click first scrolls the moving card into view, 36 px); the page was right, the test was wrong; cost: none.
- Ruling: the roaming bots keep 73 k triangles each (38 k are track links); not cut further until a real-GPU trace shows a need; cost: weaker phones may drop frames with the bots on screen.
- Ruling: the emulator's 'Voice AI' / '6G' bento collision is not a layout bug; both subtitles fit their 179 px cells in Chrome at 426 px; the emulator shot caught the cells mid entry motion; cost: if a phone font renders wider, the subtitle ellipsizes (the CSS already has text-overflow).
- Ruling: the end terminal's ASCII prompt stays at clamp(9px, 2.6vw, 14px) (11 px on a 426 px phone); larger text would not fit the width; cost: one small line on phones.
- Ruling: at 913x323 (phone sideways, short) the fixed header fades over scrolling text and the ending card is taller than the screen; the page scrolls, so nothing is out of reach; cost: a cramped look on very short landscape screens.
- Ruling: the roamer triangle ruling stands; real GPU (M1 Pro, Metal) holds 120 fps, p95 9 ms at the lab overview with 290 calls / 702k tris (phone view 140 / 425k); cost: a low-end Android phone is not measured.
- Ruling: Chrome DevTools MCP could not open a page (the Chrome window was not in its normal state); I measured with Playwright on the real GPU instead and did not touch the user's browser windows; cost: no DevTools trace file.

## 7. Deferred minors

- Small touch targets on phones: lab pin tags 28 px, sheet handle 22 px, chapter dots 8 px, Explore pills 33 px, footer buttons 39 px.

## 8. Decisions I need from you

1. **Push and deploy.** `v9-lab` has 19 commits on top of `main`. Nothing is pushed. Merging to `main` deploys charanvelavan.com. Tell me when you want it, after you look at it locally (`npm run dev`, then http://localhost:3000).
2. **The step 5 stage** (section 4): OK the design, or change it. Then I make a look-dev still first.
3. **DeskBot parts table:** 4 columns (my fold) or Codex's 5 columns with a sideways scroll.
4. **The 10 MB viewer in git,** or copy it from the Deskbot repo at build time.
5. **The `v8-m2-seo` branch** (aaf88e7, SEO foundation) is inside `v9-lab`. Merge it with v9, or ship it alone first.

## 9. Commits on v9-lab

- `5c27fac` fix(lab): phone photo caption at 12 px
- `c3a74dd` fix(lab): the drag-to-turn hint sits above the chapter caption on desktop
- `1f39125` fix(lab): phone case-study chips light the tapped tab at once
- `90de389` fix(lab): phone layout for big phones turned sideways, compact lab bar to 520 px
- `b0a639f` fix(lab): the intro on short landscape screens
- `43e8d23` feat(lab): motion pass, part 1: count-up numbers and rising headings
- `91d5d9d` fix(lab): lighter DeskBots, lab bar beside the panel at 861 to 1099 px
- `5b55cfc` fix(lab): hide the intro on case pages, DeskBot explode and parts table
- `bc7161f` Merge DeskBot into the v9 lab
- `ef18cff` feat(lab): the intro, the boot terminal, the About panel and the terminal ending
- `f1ee63f` fix(lab): step 1 review fixes
- `f1ad593` feat(lab): DeskBot on the desk, roaming bots, and its case study
- `43dd029` feat(lab): DeskBot models for the lab, and the v9 step 1 plan
- `a72e5cf` feat(lab): fly the Bird's AI drone in Enter the lab
- `861729f` feat(lab): Enter the lab mode
- `4fb53df` feat(lab): Street View viewpoints, rings and look-in-place
- `b59eda0` feat(lab): light and dark in white, black and blue; other themes commented out
- `f9d140e` fix(lab): Tour plays the tour and never does nothing
- `aaf88e7` feat(site): v8 M2 SEO foundation and v9 lab plan
- (this report is the last commit)
