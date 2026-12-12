# v10 lab: design and plan (2026-12-12)

Branch `v10-lab` (from `main` at 0ef2cd7, the live v9). Helper branch `v10-drive` (Codex, driving).
Charan chose every item below on 2026-12-12. "My call" marks what I decided where he left it open.

## Why

The first screens must sell who Charan is, and every later part must feel like his lab, not a page of HTML cards.
He called the achievements, experience and timeline parts weak ("shit", "plain", "can be done differently").

## Global rules

- One WebGL canvas, three.js 0.160, vanilla JS joined into one module by `design/prototype/assemble7.py`.
  A duplicate top-level name or a thrown error kills the whole lab: every new file is checked with the `intro` suite.
- Light and dark themes. Reduced motion and Lite mode get a still, readable version of every part.
- All text a search engine needs stays in the HTML before any script runs (site7.py).
- Phones (Nord 4 portrait 413x924 and landscape), iPad and laptop. Touch targets 44 px where they do not overlap.
- Lab overview budget: 360 draw calls desktop, 200 phone (tools/v9.js `deskbot` suite). New 3D parts load lazily, when their part is near.
- Switzer font never in git. Test pages are git-ignored names only (`test-dev.html`, `test-run.html`, `test-v7.html`).
- No push to `main` without Charan's OK.

## Page order (new)

```
boot terminal (first visit only, any key skips)
1 Hero              photo, headline, logos, work grid          (HTML, as now)
2 Meet Charan       the exploded engineer                       (3D intro scene)
   → the objects fly to their places in the lab: the move into the lab
3 Lab tour          the ring of projects                        (as now)
4 Achievements      trophy shelf + parallax carousel
5 Evidence wall     papers, ITU contribution, certificates on the pegboard
6 Experience        four workstations with drawers
7 Timeline          big DeskBot drives the neon route
8 Let's build together (contact)
```

## 1. Meet Charan (the exploded engineer)

- The intro section moves below the hero. The hero no longer has its tile flight into the lab: Meet Charan does the move.
- Centre: the photo card (as now, turns with the pointer). Around it, at different depths, five objects from his work:
  the Bird's AI drone, the DEMS board (STM32MP135F), the USRP B210 radio, the THz filter chip, DeskBot.
  They are clones of the lab's own baked models where the lab has them (so they look the same), simple models where not.
- Slides (scroll):
  1. "Meet Charan." / "I build the whole system, from the board to the 5G link." / M.E. Communication Systems at SSN, Embedded R&D intern at Grundfos.
  2. "How I work": five lines, each lights its object and draws a thin label line to it:
     design the board (DEMS board), write the firmware (STM32), put AI on the device (DeskBot), link it over 5G (USRP), test it in the field (drone).
     A hover or tap on an object shows its project name; a click opens it.
  3. "Where I have been": the 3D logo badges fly in (kept from v9).
  4. The move: the badges leave, the drone lifts and flies ahead, the other objects fly to their places in the lab
     while the lab fades in behind them. The camera arrives at the lab's first view.
- Phone: photo on top, the objects smaller around it, the slide text below. Same steps.
- Reduced motion: no flight; the slides cross-fade, the objects sit still.
- Tests (intro suite): hero is the first section; intro below hero; each slide shows; objects exist and are on screen in slide 2;
  the move ends with the lab camera at the first view; no page errors; phone and reduced motion versions.

## 2. Achievements: trophy shelf + parallax carousel

- 3D: a new wall shelf with four trophies. Each is a small gold or silver model of the project that won it, on an engraved base:
  NBUC '24 (gold drone), AICTE Inventors Challenge '23 (gold DEMS board), ITU Buildathon 4.0 (silver: three linked UAVs),
  SIH '22 and '23 finalist (bronze: WaterBot). Metal reflects the lab's baked environment map.
- HTML: a parallax carousel (the React Bits Pro "Parallax Carousel" effect, rebuilt in vanilla JS + CSS, not copied):
  cards 360x480 (desktop), gap 32, radius 16, drag 1.4x, wheel 1x, lerp 0.08, the image moves inside its card against the drag
  by 0.4 of the card's offset (image inset 0.85), progress bar. Each card: event photo, big result ("Winner", "2nd place",
  "Finalist x2"), event and year, one line on the project, "Case study" button.
- Sync: the card in the centre turns the camera to its trophy, and a click on a trophy brings its card to the centre.
- Phone: the shelf is the upper half, the carousel the lower half, swipe.
- `/achievements/<slug>`: each award opens like a project case study, in the lab theme (site7.py writes the pages, like
  `/projects/<slug>`): overview, the photos, what was built, the result, links. The old Next.js achievement pages redirect there.
- Tests: four trophies exist; the carousel drags and the image counter-shifts; centre card change turns the camera;
  trophy click centres its card; case page loads for each slug; phone layout; Lite mode shows the HTML list.

## 3. Evidence wall

- The pegboard becomes a wall of evidence: the first page of each paper (IEEE ICOEI 2025, Journal of Optics 2024),
  the ITU FG-AINN-I-215 contribution, the certificates (Cisco, DADB, Qualcomm x2) and Toastmasters, as pinned cards.
- Neon blue wires (the same glow as the timeline route) run from each paper to the project it came from on the bench.
- Camera stop in front of the wall. Hover or tap a card: it comes forward with its title, venue and year; papers link out.
- Phone: the camera steps card by card; one caption at the bottom.
- My call: the card images are drawn on canvas textures from the text (title, venue, year) plus the logo,
  not scans, until Charan gives scans.
- Tests: cards exist and match the HTML list; wires end at their projects; tap brings a card forward; phone.

## 4. Experience: four workstations with drawers

- A run of four workstations on one bench (placed where the camera can see all four; my call after a top-down check).
  Grundfos: a pump and an RX65N board with a debug probe. ZOHO: a laptop with Endpoint Central style screen (generic).
  SSN: a THz filter chip on a test fixture and a notebook. Techphosis: a USRP B210 with two antennas.
- As the camera arrives at a station, its screens and LEDs switch on and its drawer slides out: inside, the logo plate,
  the dates, the role and one big result. The HTML card beside it has the two short lines.
- Phone: one station a screen, three-quarter view, card below.
- Tests: four stations; drawer opens on arrival and closes on leave; text matches profile.json; phone.

## 5. Timeline: big DeskBot on the neon route

- One big DeskBot (about 3.5x the roaming bots) drives along a glowing neon blue PCB trace on the floor, along the old route.
- A light pulse runs along the trace ahead of it. Each milestone is a round copper pad that lights when DeskBot arrives;
  then its project lights and one caption shows. The 11 floating labels go. The side list becomes a compact year bar
  (2022 ... Now) that jumps to a year; the full list stays in the HTML.
- Scroll drives DeskBot from 2022 to now. The camera follows from behind and above.
- The roaming bots stay off the route while the timeline plays.
- Phone: higher camera, caption at the bottom, year bar scrolls.
- Tests: big DeskBot exists and is bigger than a roamer x3; it moves forward with scroll; route glows (emissive);
  a pad lights at its milestone; year bar click jumps; no floating labels; phone.

## 6. Dark mode: the night bake

- A second bake of the same room at night: pendant lamps and desk lamps on, monitors glowing, windows dark navy, LEDs on.
- Step 1: one still render for Charan's OK (sent as a file). Step 2 after the OK: bake, export `lab-night.glb`
  (same geometry, night atlases), loaded only when dark mode is on. Light mode is unchanged.

## 7. Extras

Hover tilt on the work tiles (fine pointers only), magnetic primary buttons (desktop), terminal lines that unscramble,
44 px touch areas for the pin tags and the sheet handle.

## 8. Open items from v9

1. Rerun the motion suite on a phone (test fixed, not run). 2. Find why "click floor glides" fails on phones.
3. Run 820x1180, 1180x820 and barfit. 4. Text rewrite: one line per award, no duplicate lines, logo once per job
   (in `src/content/profile.json` and site7.py).

## 9. Driving (Codex, branch v10-drive)

Inside Enter the lab, click a roaming DeskBot or Nephele and drive it (tank and differential drive), Escape parks it.
Brief: scratchpad `codex-drive-brief.md`. I review and merge it into v10-lab.

## Order of work

1. Open items and the text rewrite (small, quick, testable).
2. Night still (so Charan can answer while I build).
3. Page order + Meet Charan.
4. Timeline neon route.
5. Achievements (shelf, carousel, case pages), then the evidence wall.
6. Experience workstations.
7. Extras.
8. Merge driving. Night bake after the OK.
9. Full test matrix, build, report. Ask Charan before pushing `main`.
