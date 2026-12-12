# v10 lab: report (2026-12-12)

Branch `v10-lab`, 21 commits on top of `main` (last: see `git log main..v10-lab`). Nothing is pushed.
The plan is `design/plan/v10-plan.md`.

## Status of the build list

| # | Part | Status | Commits |
|---|------|--------|---------|
| 1 | Meet Charan after the hero, four slides, the five objects move into the lab | Done | 4bd80af, 62c2062 |
| 2 | Trophy shelf + parallax awards carousel + `/achievements/<slug>` pages | Done | 5737f6b, 5228f0f, 95633c8 |
| 3 | Evidence wall, eight pinned cards with neon wires | Done | 1f68278 |
| 4 | Experience as four workstations with drawers | Done | ced1bd9, d8a2da5 |
| 5 | Timeline: big DeskBot on the neon route | Done | 724e107 |
| 6 | Night bake for dark mode (lab, phone, phone-full) | Done | 8e17edd, 173d973, 608fe6a |
| 7 | Extras: hover tilt, magnetic buttons, terminal unscramble, 44 px targets | Done | 5737f6b |
| 8 | Open items from v9 | Done (see below) | 6484d27 and the test fixes |
| 9 | Driving DeskBot and the two Nephele drones | Done | 1328eae, ac6d426 |
| + | DeskBots in the Blender bake, each at a chore, hover or tap card | Done | 0bc0a7d, 95633c8, 608fe6a, 4f36a7b, 78cf3d0 |

Open items from v9:

1. Motion suite on a phone: 5/5 at 390x844 touch.
2. "Click floor glides" on phones: the test clicked the back wall, not the floor. The test now aims at a floor point
   that the canvas shows. 8/8 on desktop and phone.
3. Tablet sizes and barfit: see "Tablet runs" below.
4. Text rewrite (one line per award, logo once per job): done in 6484d27, `copy` suite 4/4.

## Tests

Full matrix, `node tools/v9.js test-v7.html <suite>`, desktop and `--viewport 390x844 --touch`: **40 of 40 runs pass.**

| Suite | Checks | Suite | Checks |
|-------|--------|-------|--------|
| intro | 18 | awards | 18 |
| drive | 18 | work | 17 |
| deskbot | 12 | barfit | 11 |
| extras | 10 | route | 10 |
| review | 10 | pilot | 9 |
| tour | 8 | theme | 8 |
| nav | 8 | hub | 8 |
| enter | 7 | trophies | 6 |
| evidence | 5 | motion | 5 |
| copy | 4 | night | 3 |

Tablet runs (820x1180 and 1180x820, touch; intro, awards, trophies, evidence, work, route, hub, night, nav, tour,
extras, barfit): 24 runs, two at a time. First pass: 19 of 24 passed. All five failures were test faults, not site faults:

- tour, "at the last stop restarts" (both sizes): passes 8/8 when run alone; timing under load.
- route, "year button jumps to its milestone" (1180x820): the test jumps back from 0.7, where the 2024 pad is lit
  already, so its wait ended at once. It now waits for the later pads to go dark.
- intro, "phone puts the photo above the work text" (1180x820): a landscape tablet keeps the desktop layout
  (intro.css: max-width 860px, or a landscape phone under 500 px high). The check now runs for the phone layout only.
- work (1180x820): headless Chrome rejects a touch swipe that starts at 90% of a landscape tablet's height
  ("Position out of bounds"). It now starts at 80% in landscape.

After the fixes: route 10/10, intro 19/19, work 18/18, tour 8/8 at 1180x820; route desktop and phone 10/10,
intro phone 20/20.

`npm run build`: passes. The only warnings are the old `MODULE_TYPELESS_PACKAGE_JSON` notes for `src/lib/achievements.js`.

## Phone check (Android emulator)

Pixel 10 Pro image (Android 17, 1280x2856), real Chrome 145, page from the dev server.

- Frame rate (requestAnimationFrame count over 2 s): Meet 58, lab 60, tour 60, timeline 60, trophies 59.5,
  evidence 60, workstations 59.9, contact 60.5. No page errors.
- The emulator's Chrome does not show any WebGL canvas on screen. A plain red WebGL test page also shows white, and
  a 2D canvas shows correctly. The GPU still draws: a pixel readback after each render gives the full room.
  This is an emulator fault, not a site fault. Software GPU mode (`-gpu swiftshader_indirect`) runs at 1 fps and does
  not update the screen, so it does not help.
- So the 3D frames below are readbacks from the phone's WebGL buffer, without the HTML layer:
  `v10-report/phone-frames.png` (lab, tour, route, trophies, evidence wall, two workstations) and
  `v10-report/phone-night.png` (night bake, lab view). All parts draw correctly.
- The HTML layer (cards, carousel, terminal, buttons) was checked in normal screenshots. It shows correctly.

## Rulings I made

- **DeskBots in the bake:** the bot meshes only cast light and shadow in the bake. The page draws each bot live in
  its baked pose (from `models/lab.json`), so the head and arms can move. Cost if wrong: a bot can look a little
  different from its baked shadow while it moves.
- **Bot draw calls:** each lab DeskBot is one vertex-coloured mesh per moving part (49 draws a bot to 10). The
  overview stays inside the 360 / 200 draw-call budget. The case-study DeskBot keeps the full model.
- **Hit tests:** bots and trophies use a sphere, not the mesh, so a finger finds a 10 px bot. Exhibit occlusion is
  not checked for bots, because the exhibit pick boxes are much larger than the exhibits.
- **Body classes:** the lab layout now sets `lay-lab` (it never existed before, so the workstation CSS did not apply),
  and `work-on` is set at start, so the page does not grow above a visitor at Contact.
- **Tests:** a `camStill` helper waits until frames run and the camera and the phone view offset stop moving.
  Fixed sleeps failed at the test browser's 4 fps. Hub, trophies, nav and route use it. On a phone the trophy test
  picks a trophy that is on screen.
- **The `booting` class** stays on the body after boot. This is by design: the CSS rule is
  `body.booting:not(.booted)`, so it does nothing after boot.

## Small things seen, not changed

- At the evidence wall on a phone, a desk DeskBot is near the camera and its head fills part of the lower left.
  The cards stay readable. Moving the bot or the camera stop is a small change if you want it.
- On a phone, the case card's close button can sit partly off the right edge while the card slides in.

## Decisions (Charan, 2026-12-12)

1. DeskBots: keep the Mix, 4 bots at their chores plus the roaming bots.
2. `v10-lab` is merged into `main` on this Mac only. Nothing is pushed or deployed. Charan reviews first;
   the push (which deploys charanvelavan.com) comes after his OK.
