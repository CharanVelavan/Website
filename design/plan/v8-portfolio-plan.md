# v8 portfolio plan: Lab → Achievements → Experience → Back to the lab

Plan only. Nothing is built yet. Sources: both résumés (Nov 2026), the Website-legacy repo, the v7 lab, the Codex session in `portfolio-redesign-chat.md`, and reviews by Gemini 4 Neon and a Haiku agent.

**Design read:** a developer portfolio for recruiters and hiring engineers, in the lab's existing language (forest ink, off-white, one yellow accent, Switzer), leaning toward three.js scenes modelled in Blender, with HTML text on top.
**Dials:** variance 7, motion 7, density 3. Recruiters skim, so each screen says one thing.

---

## 1. The page, top to bottom

| # | Section | Laptop and iPad landscape | Phone and iPad portrait |
|---|---|---|---|
| 1 | **Hero** | Lab room, name, one-line role, *Email me* and *CV* | Same, with the lab's phone set |
| 2 | **Logo strip** | One row of monochrome logos under the hero | Scroll-snap row |
| 3 | **Lab tour** | The one long free scroll: 9 project stops | Same, with the chip row |
| 4 | **Achievements** | Full screen, lab hidden. Pinned stage, 4 scroll beats | Stacked full-height cards, no pin |
| 5 | **Experience** | **One pinned screen** that changes per company as you scroll | Stacked sections with a sticky company header |
| 6 | **Back to the lab** | Match cut from the USRP close-up to the bench | Crossfade to a still of the bench |
| 7 | **Let's build one together** | Bench, email, CV, LinkedIn, GitHub | Same |
| 8 | **ASCII finale** | Board → antenna on the bench monitor | Same frames, smaller |

The order follows your brief: projects, then achievements, then internships, then the lab again. The theme flips only once: achievements and experience use the dark forest palette (`--bg #10241A`), and the lab and finale stay light. That one switch tells the visitor "we left the room" (taste skill §4.11).

---

## 2. Section by section

### 2.1 Hero and logo strip
- The hero keeps 4 text elements at most: name, role line, subtext of 20 words or fewer, and the CTAs. Role line from the résumé: *Embedded Systems · Computer Vision & Edge AI · Embedded Testing*.
- The logo strip sits **under** the hero, never inside it. It shows logos only, with no labels underneath, each one-colour in `--ink`, with the original colour on hover.
  - **Worked at:** Grundfos, ZOHO, Techphosis, SSN.
  - **Recognised by:** Nokia, ITU, AWS, ARM, STMicroelectronics.
- Each logo links down to its chapter entry, so the strip doubles as navigation.
- The `?` key and Settings stay where they are.

### 2.2 Lab tour (unchanged engine)
The v7 lab stays as it is. Two additions:
- After the last project stop, the camera pushes into the **Bird's AI drone** and the room fades. That shot carries the visitor into the first achievement, NBUC with Nokia.
- A *Skip to achievements* link stays visible during the tour, so recruiters can jump ahead.

### 2.3 Achievements (the "flashy" chapter)
A dark stage with one pedestal and a narrow spotlight. Each scroll beat swaps the object on the pedestal:

| Beat | Achievement | 3D object (reused from a lab bay) | Evidence |
|---|---|---|---|
| 1 | Winner, Nokia 5G Use Case Ideathon (NBUC '24) | Bird's AI drone (`bays/ba`) | 6 event photos |
| 2 | Winner, AICTE Inventors Challenge '23 (ARM · ST) | STM32MP135F board (`bays/de`) | 8 photos |
| 3 | 2nd place, ITU Buildathon 4.0 | UAV swarm (`bays/sw`) | **No photos yet** (needed from you) |
| 4 | SIH '22 and '23 finalist, SIH '24 design mentor | WaterBot hull (`bays/wb`) | 17 + 2 photos |

**Motion for each beat:**
1. The object rises onto the pedestal (spring, no bounce).
2. The spotlight sweeps across it.
3. The title fades and rises 12px (240ms, ease-out-quart).
4. The photo evidence fans in from behind the object.

The object's turntable angle is tied to scroll, so it rewinds when you scroll back.

**Closing rail:** one horizontal scroll-snap rail for the rest:
- Toastmasters Area F4 winner and club president
- IEEE ICOEI 2025 paper
- THz filter journal paper
- Certifications: Cisco, DADB, Qualcomm ×2

The rail ends with *All achievements →* to `/achievements`. This is the only marquee or rail on the page.

### 2.4 Experience (the pinned single screen)
**Laptop layout:** three columns inside one pinned 100dvh frame.
- **Left:** a vertical logo rail with Grundfos, ZOHO, Techphosis and SSN. The active logo is in full colour and the others are dimmed.
- **Centre:** your still photo at that job, in a 3D card that tilts slightly with the pointer (laptop only) and sits in front of that job's object.
- **Right:** role, dates, then **what I delivered** (3 lines from the résumé) and one hard number.

Each company takes about one screen of scroll and snaps to rest. Scrolling only advances the step, and the layout never moves. That gives you "a single page, not keep on scrolling" on laptops.

Within one company's step, scroll progress plays three phases:

| Progress | What appears |
|---|---|
| 0–0.25 | The logo |
| 0.25–0.55 | Your photo |
| 0.55–1 | What you delivered |

The logos in the left rail are also tabs. A recruiter can click *ZOHO* and jump straight there without scrolling.

| Company | Object behind your photo | Delivered (from the résumé) |
|---|---|---|
| **Grundfos** · Embedded R&D / NFT intern · Apr 2026– | Generic RX65N board and an STM32 relay rig. No Grundfos product, because of the NDA | RX65N telemetry SDK on ThreadX · UART/RS485 → InfluxDB/Grafana · HIL HMI automation with OpenCV |
| **ZOHO** · ManageEngine Endpoint Central · Jan–Jun 2025 | Grid of endpoint tiles | 3,000+ software titles governed · deployment issues resolved |
| **Techphosis** · 5G intern · Mar–May 2024 | USRP B210 (`bays/or`) | 5G O-RAN CU/DU on a USRP B210 · RAN and core log analysis for latency |
| **SSN** · Research intern · Jun–Aug 2024 | THz filter geometry (`bays/tz`) | 3.88 THz fractal filter, 7.99 × 7.99 µm², 38 dB return loss |

**Phone layout:**
- Each company is its own section, about 1.2 screens tall.
- The logo sits in a sticky header that swaps per company.
- The photo is full width, and the 3D object is a pre-rendered loop (see §4).

The chapter ends on the **USRP close-up**, which sets up the return to the lab.

### 2.5 Back to the lab, *Let's build one together*, ASCII finale
- On laptops, the camera pulls back from the USRP and reveals the bench in the room.
- The invitation and the one contact CTA (*Email me*) appear as soon as the room is back.
- **ASCII finale:**
  - On the bench monitor, a board rotates as ASCII, a signal travels to an antenna, and the frame holds.
  - **The ASCII frames are baked offline** into a small text file (three.js `AsciiEffect` run once in Node), then played as text.
  - That needs no WebGL, works on every phone, and the same file is the reduced-motion still.
  - A *Replay* button sits on the monitor.

---

## 3. Motion system (Emil Kowalski's rules, from the motion-design skill)

- **Scroll-driven 3D** (camera moves, turntables) is scrubbed with no easing, so scrolling back rewinds it exactly.
- **UI enters:** `cubic-bezier(.165,.84,.44,1)`, 180–240ms, opacity plus a 8–12px rise. Never scale from 0; use 0.96.
- **Chapter changes:** `cubic-bezier(.645,.045,.355,1)` (the lab's `--ease-in-out`), 600–900ms. These are the only slow moves.
- **Springs** for the pedestal object only (`stiffness 120, damping 20`), with no bounce.
- **Hover** (tilt card, logos): laptop only, gated with `@media (hover:hover)`.
- **`prefers-reduced-motion` and Lite mode:** no pin, no scrub. Each beat shows a still render and fades in. The same order and content as the full version.
- Animate transform and opacity only.
- **One scroll controller:** extend the lab's own `readScroll()` / `smoothP` loop in `frame.js` over CSS `position: sticky` tracks. Each pinned chapter is a 100svh sticky frame inside a wrapper about 360svh tall.
  - No GSAP ScrollTrigger: two controllers would fight over measurements.
  - Not CSS scroll-driven animations as the only engine either: Safari has sticky edge cases.
  - Never call `preventDefault` on wheel or touch events, so momentum scrolling stays native.
- Every animation has a job: carry the visitor from one chapter to the next, or show that a step changed. Anything decorative gets cut.

---

## 4. 3D and Blender

The rule from October still holds: **a look-dev render is approved before anything is built.** No greybox goes to sign-off.

| Asset | Source | Laptop | Phone |
|---|---|---|---|
| Achievements stage (pedestal, spotlight, backdrop) | New, in Blender, baked light | Live three.js, KTX2 textures | Pre-rendered turntable per beat, 3–4 s, 720×1280 H.264 + WebM loop, made with FFmpeg |
| Pedestal objects | The existing bay models (`ba`, `de`, `sw`, `wb`) | Live, same GLBs as the lab | In the loops |
| Experience objects | Bays `or` and `tz`, plus new RX65N board and endpoint grid | Live, behind your photo | Stills (WebP) |
| Return shot | The existing lab room | Live camera move | Crossfade between two stills |
| ASCII board | Low-poly board | Baked text frames | Same |

**Why phones get video:** the lab already uses about 250 MB in Chrome on the Nord 4. A second live scene would risk the tab being killed on iPhones. Phones therefore keep **one WebGL context (the lab's)**, which pauses while off screen. Laptops reuse that same renderer and swap scenes, so there is never a second context.

**HyperFrames** is used only to review the chapter-change timing frame by frame before it goes into the live page.

---

## 5. Tech stack and SEO

**Recommendation: keep the stack.** That means Next.js 16 on Vercel and the v7 vanilla three.js lab. Do not rewrite the lab in React Three Fiber: it would cost weeks and gain nothing for search.

**Problems found in the stack today** (Gemini's review, checked against the repo):
- The rewrite from `/` to `/lab.html` skips `layout.js`, so the home page has **no JSON-LD**.
  - The JSON-LD it would get is out of date anyway: it says "AI/ML Systems Engineer".
- The lab's text sections (`#bento`, `#tlList`, `#marq`) are **empty until JavaScript runs**.
- `/projects/<slug>` redirects to `/#/projects/<slug>`. Search engines drop the fragment, so the 9 case studies have **no indexable URL**. The OG images already in `design/prototype/og/` are never shown to LinkedIn or Slack.
- The redirect list misses `5g-sewer-skimmer` and `solar-sailor`.
- `/about` is missing from `sitemap.js`.
- three.js and the Draco/Basis decoders load from jsDelivr. Some corporate networks block that CDN.

**The fix, cheapest first:**
1. **One data folder** (`src/content/`) for projects, achievements and experience (Grundfos included). Next.js pages and `site7.py` both read it, so the two never drift apart.
2. **Text in the first HTML response.**
   - `site7.py` renders the hero, logo strip, project summaries, achievements, experience and contact into `lab.html` as static HTML, with the 3D layered on top.
   - It also writes the JSON-LD, canonical tag and OG tags into `lab.html`.
3. **Real case-study URLs.** `/projects/[slug]` becomes a server-rendered Next.js page for each of the 9 projects (the URLs people already share), with `generateMetadata` and its OG image.
   - The lab opens case studies with the History API in place of `#/`.
   - Old hash links still work.
4. **Self-host three.js, Draco and Basis** next to the lab.

**When to go further:** Gemini recommends moving the home page fully into `src/app/page.js`, with the lab mounted as a client component. It is the cleaner end state. Steps 1–4 deliver the same search results with far less risk to the tuned lab, so that move waits until the chapters are built.

The rest of the SEO work:
- **Structured data:**
  - `Person` + `ProfilePage` JSON-LD on `/` and `/about`, with `sameAs` LinkedIn and GitHub, `worksFor` Grundfos, and `alumniOf` SSN and St. Joseph's.
  - `ScholarlyArticle` for the two papers.
- **Titles and OG images:**
  - One OG image per project page, from its hero render.
  - Titles shaped like *"RX65N telemetry SDK on ThreadX · Charan Velavan"*, which is what recruiters type.
- **`/cv`:** an HTML version of the résumé. It is ATS-friendly and crawlable, and it links the one-page PDF.
- **Sitemap:** includes `/projects/*`, `/about`, `/cv` and `/experience`. Bing Webmaster Tools gets added next to the already verified Search Console.
- **Performance is part of SEO:**
  - LCP is the hero still, not the GLB.
  - 3D loads after first paint.
  - CLS stays under 0.1, because each chapter reserves its height.

---

## 6. Reaching recruiters beyond search

- **One canonical link everywhere:** LinkedIn Featured, the GitHub profile README, the résumé header, and email signatures, all pointing to charanvelavan.com.
- **Deep links per role type.** Send `/projects/rx65n-telemetry` to an embedded role and `/projects/5g-network-implementation` to a 5G role. Each opens the lab at that stop.
- **A 60-second path:** the *Skip to achievements* link, the logo strip, and the experience screen together give a recruiter the full picture in three scrolls.
- **Add the new work missing from the site:**
  - The résumé leads with the **Grundfos MCU telemetry SDK** and the **HMI test automation platform**.
  - The site also lacks **Deskies** and the **Ryze Tello firmware RE**.
  - These become new lab stops in the three `Coming soon` slots, with NDA-safe wording.
- **Lab Guide chatbot:** later (action item 9). It starts with prepared questions and links every answer to evidence.

---

## 7. Devices

| Target | Viewport tested | Layout rule |
|---|---|---|
| iPhone (Safari) | 390×844, 430×932 | Stacked; `100dvh` / `svh`, never `100vh`; no pin |
| Small Android | Nord 4, 354 px wide at 3.5× | Stacked; existing phone GLB set |
| iPad portrait | 820×1180 | Stacked, two-column inside a section |
| iPad landscape, laptops | 1180×820 up to 1920×1080 | Pinned chapters |

Rule: **pinned chapters only when the window is landscape, at least 900 px wide and at least 600 px tall.** Everything else stacks.

**Budgets:**
- Phone: 60 fps at each stop.
- Videos are loaded only when their chapter is one screen away.
- At most 6 MB extra on phones for both chapters.

**iOS Safari rules:**
- **Viewport height:** use `100svh` in place of `vh`. Ignore height-only resizes under 120 px on touch devices, because the address bar collapsing would otherwise reallocate the WebGL buffer.
- **Sticky positioning:** no ancestor with `overflow: hidden` or a transform. Use `overflow-x: clip`.
- **Memory:** phones currently run up to 3.5×. Measure an iPhone before adding the chapters, and cap the pixel ratio at 2 during the chapters if memory is near Safari's limit.
  - Free the achievement meshes when you leave that chapter, the same way `freeBay()` already does for bays.
  - Keep each photo under 150 KB WebP.
- **Context loss:** handle `webglcontextlost`, which v7 doesn't yet. A backgrounded Safari tab loses its context: pause, then restore, or drop to Lite in place of a black canvas.

**Accessibility:**
- Full keyboard path through every beat.
- The pinned screen can be stepped with arrow keys.
- All text is real HTML.
- Reduced motion is checked on iOS too.

---

## 8. What I need from you before building

1. **One still photo of you at each job:** Grundfos (NDA-safe, no product), ZOHO, Techphosis, SSN. The legacy site points to `image1.jpg`/`image2.jpg` files that don't exist.
2. **Logos:**
   - Grundfos, ARM and STMicroelectronics are missing.
   - Nokia exists only as a JPG with a white background.
   - Toastmasters exists only as a JPG.
   - I can get SVGs from the companies' press pages if you're fine with that.
3. **ITU Buildathon photos.** There are none in either repo.
4. **CGPA:** the two-page résumé says **8.47 / 8.24**, and the one-page résumé says **7.47 / 7.24**. Which is right?
5. **SSN:** show it as an internship (legacy: research intern, Jun–Aug 2024), as your M.E. college, or both?
6. **Grundfos wording:** is the résumé text cleared for the public site under your NDA?

---

## 9. Build order (maps to the 10 action items)

| Milestone | Delivers | Action items | Gate |
|---|---|---|---|
| **M0 Content lock** | The answers in §8, photos, logos | 1 | You |
| **M1 Look-dev** | 3 Blender stills (achievement stage with the drone, the Grundfos experience screen, the bench return shot), each with a phone crop | 3 | **You approve the look** |
| **M2 Foundation** | Chapters as real HTML in `lab.html`, logo strip, `/projects/[slug]` pages, `/cv`, JSON-LD, self-hosted three.js, sitemap. Ships real SEO value with no motion yet | 2, 8 | Lighthouse SEO 100, text visible with JS off |
| **M3 Experience chapter** | Pinned laptop screen + stacked phone version | 6 | Device pass |
| **M4 Achievements chapter** | Stage, 4 beats, rail; phone loops via FFmpeg | 4, 6 | Device pass |
| **M5 Lab tour links + return + finale** | Drone push-in, USRP match cut, bench, ASCII | 4, 5, 7 | Device pass |
| **M6 New lab stops** | Grundfos telemetry, HMI rig, Deskies, Tello RE | 5 | You |
| **M7 Release** | Full device matrix, reduced motion, Lite mode, Search Console + Bing | 10 | You OK the push to `main` (which deploys production) |
| **M8 Lab Guide** | Chatbot with prepared questions and evidence links | 9 | Later |

M2 comes before the motion on purpose. If the 3D slips, the site still gains the content and the search value.

---

## 10. Left out on purpose
- React Three Fiber and Next.js rewrite of the lab: no SEO gain.
- A second WebGL canvas on phones.
- Scroll-scrubbed video. It stutters on iOS Safari, so phones get looping clips instead.
- Live free-form AI chat for v1.
- Custom cursors, section numbers, and a scroll cue.
