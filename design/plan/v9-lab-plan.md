# v9 plan: 3D intro, light and dark, Street View lab, Enter the lab, DeskBot

Design approved in chat on 2026-12-12. It replaces the hero, logo row and experience list of `v8-portfolio-plan.md`. The rest of v8 (SEO foundation, `/projects/<slug>` pages, JSON-LD) stays.

## 1. Why

A recruiter must know in one or two scrolls who Charan is: the photo, the name, M.E. at SSN, Grundfos now, and the companies and awards. Projects stay the largest part of the page. The phone must be as good as the laptop. The current logo row and experience list are flat and static, and the user rejected them.

## 2. Goals, non-goals, anti-goals

**Goals**
- A 3D intro that is the most impressive section of the page.
- Two themes only: light (white and blue) and dark (black and blue).
- Lab navigation like Google Street View, and a tour button that always plays.
- An "Enter the lab" mode: walk, look, and control objects (fly the drone, drive Nephele, drive DeskBot).
- DeskBot as a lab project.
- Internships and achievements on one 3D stage, each with a detail view in the lab theme.
- Motion on every section. The same quality on Nord 4 (portrait and landscape), iPhone, iPad and laptop.

**Non-goals**
- React in the lab. React Bits effects are copied into plain JavaScript.
- A physics engine. All vehicle motion is kinematic.
- Deleting the other 7 themes. They are commented out and can come back.

**Anti-goals** (failure even if it works)
- A greybox or a code-built look shown for sign-off. The look is made in Blender and approved as a still first.
- A second WebGL context on phones.
- Text inside images or video. All text stays real HTML, for SEO.
- A DeskBot page that suggests the robot is built. It is "designed and simulated, build next".

## 3. Page order

| # | Section | Laptop | Phone and iPad portrait |
|---|---|---|---|
| 0 | Terminal boot | `whoami` types (about 1.5 s), then the terminal breaks into the intro. A key, tap or scroll skips it. Return visits skip it. | Same |
| 1 | Intro | Pinned for about 2 screens. The photo card moves from the left pane to the center in 3D. Name, M.E. at SSN and Grundfos now appear. Colored 3D logo badges come at the camera one by one, then settle in a row. A "Tap to know more about me" button opens an About panel. | Same scenes, vertical layout, a shorter pin |
| 2 | Project tour | The v7 lab with Street View navigation, a play/pause tour and DeskBot | Same |
| 3 | Internships and achievements | One pinned 3D stage. Each step shows a logo, a photo, one number and a 3D object on a lit stand that turns with the scroll. Each card has "See what I did". | One card a screen, with swipe |
| 4 | Achievement detail | Opens in the lab theme like a project case study, with a real URL `/achievements/<slug>` | Full-screen sheet |
| 5 | Let's build together and ASCII ending | The ending plays in the same terminal as the boot | Same |

Logos in the burst: Grundfos, ZOHO, Techphosis, SSN, Nokia, AWS, ARM, ST, ITU, AICTE. Missing files: ARM and ST. The others exist in `design/prototype/img/lg-*`, but some are small PNGs that need vector versions for 3D badges.

## 4. Decisions on how it is built

### 4.1 Intro: option A
Live 3D in the lab's one WebGL canvas, with HTML text on top. Logo badges, photo frame and stand are modelled in Blender, and three.js plays them. Scroll drives the motion without easing, so scrolling back plays it in reverse.
Rejected: a scroll-played Blender film (large, stutters on iPhone, text not readable by search engines), and CSS 3D only (too flat).

### 4.2 Themes
- `settings.js`: "Sheet and biro" is the only active theme and is first in `THEMES`. The other 7 are commented out. Stored palettes that no longer exist fall back to it.
- The Theme swatch section in Settings is hidden while there is one theme. Settings keeps System, Light and Dark.
- A sun/moon button in the top bar toggles the mode with an animation.
- The yellow in `base.css` and the dark green chapter block in `extra.css` change to the new tokens.
- **3D room:** light mode is the day bake. Dark mode is a night bake from Blender (desk lamp, monitor glow), loaded only when dark mode is on. Until that bake exists, dark mode tints the day bake.

### 4.3 Tour fix
Today the Tour button moves one stop, and it can do nothing:
- At the last stop, `cur + 1` is clamped to the same stop, so the page does not scroll.
- While exploring, it scrolls to the current stop, so nothing changes.
- A reading of 0 becomes stop 1, so the overview is skipped.

New behavior: Tour **plays** the tour. It advances one stop every few seconds with `scrollToStop`, pauses on any user input, shows Pause and Play, and ends in a Replay state. The bug is reproduced in a headless test before the change and passes after it.

### 4.4 Street View navigation and Enter the lab: one system
- **Viewpoints:** taken from the existing camera keys (`keyFor(id, 'panel')`, the TOUR keys), plus a few floor points. Two points connect only if a ray between them does not hit `labRoom.walls`.
- **Look in place:** camera-controls (already installed) in first-person form: a very small fixed distance, so a drag turns the view and does not orbit. A glide between points is `setLookAt(..., true)`. No new library.
- **On the page (tour mode):** the scroll moves the camera, the same as today. A drag looks around. Floor rings and arrows show the viewpoints, and a click glides there.
- **Enter the lab (modal mode):** a button in the lab bar and in the intro. Page scroll is locked and `scrollY` is restored on exit. The canvas uses `touch-action: none`. It exits with a button or Esc. Inside this mode, `preventDefault` on touch and wheel is allowed. The scroll tour keeps native scrolling.
- **Minimap:** a 2D SVG of the same viewpoints, in a corner, clickable.
- **Phone:** swipe to look, tap an arrow or ring to move. Gyroscope look is optional and off by default.
- **Keys:** arrow keys move between viewpoints, and WASD controls a vehicle.

### 4.5 Vehicles in Enter the lab
| Vehicle | Node in `lab.glb` | Controls | Note |
|---|---|---|---|
| Bird's AI drone (first) | `ba_drone` | WASD move, Q/E up and down, on-screen pad on touch | Stays inside the `setBoundary` box and the wall proxies |
| Nephele 2.0 | `ne2`, `ne3` | Drive like a ground robot | Its baked floor shadow stays in place when it moves. A soft moving shadow is added, and the baked one is checked in look-dev. |
| DeskBot | new model | Drive, from the kinematics in DeskBot's `sim.html` | Waits for DeskBot look-dev |

A vehicle is chosen by clicking it in Enter the lab mode. The camera follows behind it. Esc gives the camera back.

### 4.6 DeskBot
- Source: `Deskbot/outputs/deskbot_web/models/*.glb` (about 25 MB). Target: 2 to 3 MB with meshopt or Draco, fewer polygons, instanced track links.
- One detailed DeskBot on the desk. Small DeskBots drive on the floor (4 on laptop, 1 on phone), sharing one model.
- The case study takes the `p10` slot. Tabs: 3D viewer, explode view with parts, BOM (from `bom/bom_budget_inr.csv`), status.

### 4.7 Motion and buttons
React Bits effects copied into plain JavaScript: magnet button and click spark (laptop only), press effect on touch, split-text headings, count-up numbers, tilt cards and a border shine. UI enters use `cubic-bezier(.165,.84,.44,1)` for 180 to 240 ms. Scroll-tied 3D has no easing. Reduced motion shows the same content without motion.

### 4.8 Devices and tests
- Sizes: Nord 4 portrait (354 px) and landscape, iPhone 390 and 430, iPad portrait and landscape, laptop 1280 to 1920.
- Checks: 60 fps at each stop, memory, touch targets of 44 px or more, no layout shift.
- Tools: the existing headless tools (`127.0.0.1`, `test-v7.html`), Playwright through `npx`, and Chrome DevTools MCP (allowed by the user for this work). Pages opened by the tools are closed after use.

## 5. Order of work

| Step | Delivers | Gate |
|---|---|---|
| 1 | Tour fix, light and dark (code side), Street View navigation, Enter the lab with the drone | Headless tests and a device pass |
| 2 | Blender look-dev stills: intro, night room, DeskBot in the lab | **User approves the look** |
| 3 | Terminal boot and intro | Device pass |
| 4 | DeskBot: assets, desk bot, roaming bots, case study, driving | Device pass |
| 5 | Internships and achievements stage, achievement detail pages | Device pass |
| 6 | Nephele driving, ending, motion pass, full device matrix | User OKs any push to `main` |

Step 1 needs no new look, so it starts first. Steps 3 to 5 wait for step 2.

## 6. Open items

- Logo files: ARM and ST are missing. Vector (SVG) versions are needed for the 3D badges.
- Buildathon photos (none exist).
- The open questions in `v8-portfolio-plan.md` §8 (job photos, CGPA, Grundfos wording) still apply.
- The v8 M2 work on branch `v8-m2-seo` is not committed, and it touches the same files as step 1.

## 7. Calls made by the builder (check these)

- "Fly Nephele" is read as "drive Nephele", because it is a ground robot.
- The plan lives in `design/plan/`, with the earlier plans.
- Only the drone flies in step 1. Nephele and DeskBot come after look-dev.
- Dark mode tints the day bake until the night bake is approved.
