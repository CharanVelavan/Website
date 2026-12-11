# v9 step 1 implementation plan: tour fix, light and dark, Street View, Enter the lab with the drone

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the lab's Tour button always play, reduce the themes to one light/dark pair, replace orbit-and-walk with Street View viewpoints, and add a modal "Enter the lab" mode where the visitor flies the Bird's AI drone.

**Architecture:** The lab is one ES module made by concatenating `design/prototype/v7/*.js` in `assemble7.py`. Two new files join it after `lab.js`: `nav.js` (viewpoints, rings, minimap, Enter the lab) and `pilot.js` (vehicle control, drone first). `mktest7.py` exposes test hooks; `tools/v9.js` is a Playwright test with one suite per task.

**Tech Stack:** three 0.160, camera-controls 3.1.2 (already used), Playwright (in `design/prototype/tools/node_modules`), Python build scripts.

**Spec:** `design/plan/v9-lab-plan.md` (sections 4.2 to 4.5, 4.8).

## Global Constraints

- Build: `cd design/prototype && python3 assemble7.py && python3 mktest7.py`. Tests run on `test-v7.html` over `file://` with SwiftShader, as the other tools do.
- No new runtime library. No React in the lab. No physics engine.
- One WebGL context. No second canvas for the minimap (it is SVG).
- The scroll tour keeps native scrolling: no `preventDefault` on wheel or touch outside Enter the lab mode.
- Reduced motion: glides and tour advances jump with no animation; the same states are reached.
- Touch targets are at least 44 × 44 CSS px.
- Do not delete the 7 extra themes. Comment them out.
- Built pages (`living-lab-v7.html`, `test-v7.html`, `public/lab.html`) are git-ignored and never committed (Switzer licence).
- Commit on branch `v9-lab` only. No push.

## Review Focus

1. **A phone swipe on the lab during the scroll tour** must scroll the page, not get stuck in a look drag. Test in Task 3 (touch drag mostly vertical scrolls).
2. **Pressing Tour while a case study panel is open or while exploring** must close the panel and play. Test in Task 1.
3. **Leaving Enter the lab** must put the page back at the same `scrollY` and the camera back on the tour. Test in Task 4.
4. **A visitor with a stored old palette** (`lab-palette = bottle`) gets the blue theme with no error. Test in Task 2.
5. **The drone driven into a wall or through the floor** stops at the boundary and never leaves the room box. Test in Task 5.

---

## File map

| File | Change |
|---|---|
| `design/prototype/v7/lab.js` | Tour state machine and bar button (Task 1); explore drag becomes look-in-place (Task 3); `walkTo` replaced by `goView` (Task 3) |
| `design/prototype/v7/settings.js` | One active theme, the others commented; theme section hidden (Task 2) |
| `design/prototype/v7/body.html` | Sun/moon `#modeBtn` in the header (Task 2); `#enterBtn` in the lab card (Task 4) |
| `design/prototype/v7/ui.js` | `#modeBtn` handler (Task 2) |
| `design/prototype/v7/base.css`, `extra.css` | Yellow and forest-green defaults become the blue tokens (Task 2); rings, minimap, Enter the lab and pilot pad styles (Tasks 3 to 5) |
| `design/prototype/v7/frame.js` | Dark-mode tint of the baked room (Task 2) |
| `design/prototype/v7/nav.js` | **New.** Viewpoints, rings, glide, minimap, Enter the lab (Tasks 3, 4) |
| `design/prototype/v7/pilot.js` | **New.** Vehicle control, drone (Task 5) |
| `design/prototype/assemble7.py` | Concatenate `nav.js` and `pilot.js` after `lab.js` (Task 3) |
| `design/prototype/mktest7.py` | Hooks `window.__tour`, `window.__nav`, `window.__pilot` (each task) |
| `design/prototype/tools/v9.js` | **New.** `node tools/v9.js <page> <suite>`, suites `tour`, `theme`, `nav`, `enter`, `pilot`. Prints `PASS name` / `FAIL name: why`, exits 1 on any FAIL. |

---

### Task 1: The Tour button plays the tour

**Files:**
- Modify: `design/prototype/v7/lab.js:488-504` (bar markup and handler), near `scrollToStop` (`:336`)
- Modify: `design/prototype/mktest7.py`
- Create: `design/prototype/tools/v9.js`

**Interfaces:**
- Produces: `const Tour = { state: 'idle' | 'playing' | 'paused' | 'done', stop: number, play(): void, pause(): void }` in `lab.js`, exposed in tests as `window.__tour`.
- Produces: `tools/v9.js` runner with helpers `open(page, viewport)`, `toStop(k)`, `settle(ms)`, used by later suites.

- [ ] **Step 1: Reproduce the bug.** Write suite `tour` in `tools/v9.js` with:
  - `tour from the hero starts at stop 0`: page at `scrollY = 0`, click `[data-bar="tour"]`, wait 3 s, assert `Math.round(__sp()[0] - 1) === 0`.
  - `tour at the last stop restarts`: scroll to the last stop, click Tour, wait 3 s, assert the stop is 0.
  - `tour while exploring advances`: drag the canvas 80 px (enters explore), click Tour, wait 9 s, assert the stop is greater than the start stop and `__ex.on === false`.
  - `tour plays on its own`: click Tour at stop 0, wait 12 s with no input, assert the stop is at least 2.
  - `input pauses`: while playing, send a wheel event, assert `__tour.state === 'paused'` and the bar button text contains `Play`.
  - `tour ends in replay`: start at the second-to-last stop, wait 12 s, assert `__tour.state === 'done'` and the button text contains `Replay`.
  - `tour with a panel open`: open a project panel with `selectProject('ne')`, click Tour, assert `#lpanel` lacks class `on` within 1 s and `__tour.state === 'playing'`.
- [ ] **Step 2: Run it and see it fail.**
  Run: `cd design/prototype && python3 assemble7.py && python3 mktest7.py && node tools/v9.js test-v7.html tour`
  Expected: `FAIL` for at least `tour at the last stop restarts`, `tour plays on its own` and `tour ends in replay`.
- [ ] **Step 3: Implement `Tour` in `lab.js`.**
  - Start stop: 0 if the page is above the lab (`__p < 0.75`) or at the last stop; otherwise the current stop + 1.
  - Advance: when the camera has settled at the target (`Math.abs(smoothP - target) < 0.05`) and 4500 ms have passed (reduced motion: 4500 ms, instant scroll), call `scrollToStop(next)`.
  - Pause on `wheel`, `touchstart`, `keydown` (not Tab), and `pointerdown` on the canvas. A click on the Tour button itself toggles play and pause.
  - `play()` calls `leaveExplore()` and `closePanel()` first.
  - Button label: `Tour` (idle), `Pause` (playing), `Play` (paused), `Replay` (done), each with an inline SVG icon marked `aria-hidden`. `aria-pressed` is true while playing.
  - Leaving the lab range (`!labRange(window.__p)`) sets state `idle`.
- [ ] **Step 4: Add the hook** `const Tour = ` → `const Tour = window.__tour = ` in `mktest7.py`.
- [ ] **Step 5: Run the suite.** Same command. Expected: all `tour` tests `PASS`.
- [ ] **Step 6: Commit.**
  `git add design/prototype/v7/lab.js design/prototype/mktest7.py design/prototype/tools/v9.js && git commit -m "fix(lab): Tour plays the tour and never does nothing"`

### Task 2: Light and dark only, in white/black and blue

**Files:**
- Modify: `design/prototype/v7/settings.js:4-29`, `:74`
- Modify: `design/prototype/v7/body.html` (header), `design/prototype/v7/ui.js`
- Modify: `design/prototype/v7/base.css:6,18,22`, `design/prototype/v7/extra.css:282`
- Modify: `design/prototype/v7/frame.js` (`applyTheme` hook) or `lab.js` (room materials)
- Modify: `design/prototype/tools/settings-check.js` (it clicks every theme; one is left)

**Interfaces:**
- Consumes: `applyMode(m)`, `isDark()`, `themeHooks`, `store` from `settings.js`.
- Produces: `#modeBtn` (button, `aria-label` "Switch to dark mode" / "Switch to light mode").

- [ ] **Step 1: Write suite `theme`:**
  - `one theme`: after opening Settings, the Theme `section` (`[aria-labelledby="setTheme"]`) is `hidden`, and System, Light and Dark buttons are visible.
  - `light colors`: mode light, assert `getComputedStyle(document.body).backgroundColor === 'rgb(255, 255, 255)'` and `--ac` resolves to `#1A4BE0`.
  - `dark colors`: mode dark, assert body background `rgb(17, 17, 17)` and `--ac` is `#6F95FF`.
  - `old palette`: with `localStorage['lab-palette'] = 'bottle'` before load, no `pageerror`, background is white in light mode.
  - `mode button`: click `#modeBtn` twice from light, assert `data-theme` goes `dark` then `light` and `localStorage['lab-theme']` follows.
  - `room dims in dark`: read the mean brightness of a 64 × 64 screenshot crop at the canvas center at the overview stop in light and dark; assert dark < light × 0.75.
  - `no yellow`: assert no computed `color`, `background-color` or `border-color` on visible elements equals `rgb(246, 224, 22)` or `rgb(244, 217, 108)`.
- [ ] **Step 2: Run it.** `node tools/v9.js test-v7.html theme`. Expected: FAIL on `one theme`, `light colors`, `mode button`, `room dims in dark`, `no yellow`.
- [ ] **Step 3: Implement.**
  - `settings.js`: move `sheet` first, and wrap the other 7 entries in a `/* ... */` block with the comment `// other themes, off on 2026-12-12; uncomment to bring one back`. Hide the Theme section when `THEMES.length === 1`.
  - `body.html`: `#modeBtn` pill before `#setBtn`, with a sun and a moon SVG that cross-rotate (180 ms, `cubic-bezier(.165,.84,.44,1)`).
  - `ui.js`: `#modeBtn` click → `applyMode(isDark() ? 'light' : 'dark')`, `store.set('lab-theme', …)`.
  - `base.css`: default tokens become the sheet values (`--ac:#1A4BE0; --ai:#FFFFFF; --acc:#1A4BE0;` light; `#6F95FF` / `#111111` dark). `extra.css:282` `.xch` takes the dark sheet values (`--bg:#111111; --tile:#1C1C1C; --ink:#F2F2F2; --ac:#6F95FF; --ai:#111111`).
  - Room tint: on a theme hook, multiply the baked room materials' `color` by 0.55 in dark mode and 1 in light (tween over 240 ms with the existing `toColor`). Screens and lamps (emissive) stay unchanged. This is the stand-in until the night bake (spec 4.2).
  - `settings-check.js`: loop over modes only.
- [ ] **Step 4: Run it.** Expected: all `theme` tests PASS. Also run `node tools/contrast.js test-v7.html` and check no new failure.
- [ ] **Step 5: Commit.** `git commit -m "feat(lab): light and dark in white, black and blue; other themes commented out"`

### Task 3: Street View viewpoints on the page

**Files:**
- Create: `design/prototype/v7/nav.js`
- Modify: `design/prototype/assemble7.py` (add `R('nav.js')` after `R('lab.js')`)
- Modify: `design/prototype/v7/lab.js:297-384` (explore camera, `walkTo`, drag)
- Modify: `design/prototype/v7/extra.css`, `design/prototype/mktest7.py`

**Interfaces:**
- Consumes: `keyFor(id, 'panel')`, `stopKey(name)`, `TOUR`, `labRoom.walls`, `labRoom.walkables`, `cc`, `enterExplore()`.
- Produces in `nav.js`:
  - `const VIEWS = [{ id: string, pos: THREE.Vector3, look: THREE.Vector3 }]`: one per project panel key, the overview, the desk, the bench, plus floor points at eye height 1.55 m on a 1.2 m grid inside the room box `(-3.2..3.2, -2.4..2.4)` where no wall proxy is within 0.4 m.
  - `const LINKS: number[][]`: `LINKS[i]` lists views within 3.5 m of `VIEWS[i]` whose straight segment does not hit `labRoom.walls` (raycast).
  - `function goView(i: number, instant?: boolean): void`: `enterExplore()`, then `cc.setLookAt(...VIEWS[i].pos, ...VIEWS[i].look, !instant && !reduced)`, sets `NAV.at = i`.
  - `function viewNear(p: THREE.Vector3): number`: the index of the nearest view to a floor point.
  - `const NAV = { at: number, rings: THREE.Group }`, exposed as `window.__nav` with `{ NAV, VIEWS, LINKS, goView }`.
- Look in place: in explore, `cc` keeps the target 0.01 m in front of the camera (`cc.minDistance = cc.maxDistance = 0.01`), and drag calls `cc.rotate` with negative factors, so the view turns in place. The orbit settings return when explore ends.

- [ ] **Step 1: Write suite `nav`:**
  - `views exist`: `__nav.VIEWS.length >= 12` and every project with a panel has a view.
  - `links clear`: for 20 random links, a ray between the two views hits no wall.
  - `click floor glides`: in the lab range, click a floor pixel 200 px below the center; within 1.5 s `__nav.NAV.at` changed and the camera moved more than 0.5 m.
  - `drag turns in place`: drag 120 px right; the camera position moves less than 0.02 m and its direction turns more than 10°.
  - `never in a wall`: after 30 random `goView` calls, the camera is inside the room box every time.
  - `phone vertical swipe scrolls` (412 × 915, touch): a 300 px vertical swipe on the canvas changes `scrollY` by more than 150 px and leaves `__ex.on === false`.
  - `keys move`: in explore, `ArrowUp` moves to a linked view in front of the camera (dot product of the move and the view direction > 0).
- [ ] **Step 2: Run it.** Expected: FAIL (`__nav` undefined).
- [ ] **Step 3: Implement `nav.js`** as in Interfaces. Rings: one flat ring (r 0.18 m, the accent color, opacity 0.6) per linked view of `NAV.at`, plus a hover ring that follows the pointer on `labRoom.walkables`. A click on the floor calls `goView(viewNear(hit))`. Arrow up and down pick the linked view best in front or behind. Replace `walkTo` in `labTap` with this. The `#labbar` hint becomes `Drag to look · Click a ring to move · Click a project`.
- [ ] **Step 4: Run it.** Expected: all `nav` PASS. Then run `node tools/layout-checks.js test-v7.html ring` and check that keyboard focus and draw calls do not get worse.
- [ ] **Step 5: Commit.** `git commit -m "feat(lab): Street View viewpoints, rings and look-in-place"`

### Task 4: Enter the lab mode and the minimap

**Files:**
- Modify: `design/prototype/v7/nav.js`, `design/prototype/v7/body.html` (lab card), `design/prototype/v7/lab.js` (bar), `design/prototype/v7/extra.css`

**Interfaces:**
- Consumes: Task 3 `NAV`, `VIEWS`, `goView`.
- Produces: `function enterLab(): void`, `function exitLab(): void`, `const ENTER = { on: boolean, y: number }`, added to `window.__nav`. While `ENTER.on`, `document.body` has class `entered`.

- [ ] **Step 1: Write suite `enter`:**
  - `enter locks scroll`: click `#enterBtn`; a wheel of 500 px does not change `scrollY`; `body.entered` is set.
  - `exit restores`: record `scrollY`, enter, move to 3 views, press Escape; `scrollY` equals the record and `__ex.on === false` after 1 s.
  - `scroll inside does not leave`: inside, `__ex.anchor` checks do not exit (wheel and touch move keep `ENTER.on === true`).
  - `minimap`: `#minimap` is visible with one `circle` per view; clicking a circle changes `NAV.at` to that view.
  - `exit button`: a visible `#exitLab` button of at least 44 × 44 px exits the mode.
  - `phone`: at 412 × 915 touch, enter, swipe horizontally 150 px → the view turns; tap a ring → `NAV.at` changes.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `enterLab()`: save `scrollY`, set `body { overflow: hidden }` via class `entered`, set `touch-action: none` on `#stage`, call `goView(nearest view to the camera)`, show `#exitLab` and `#minimap`, hide the chapter card and the tour panel. The 24 px scroll exit in `labCamera` is skipped while `ENTER.on`. Wheel inside zooms (FOV 35°..70°) with `preventDefault`.
  - `exitLab()`: remove the class, `scrollTo(0, ENTER.y)` instantly, `leaveExplore()`, focus `#enterBtn`. Escape calls it.
  - `#minimap`: an SVG of the room box seen from above (walls from `labRoom.walls` bounds), a circle per view, a cone for the camera direction, top-left, 160 px wide (120 px on phones).
  - Buttons: `#enterBtn` "Enter the lab" in the lab card and in `#labbar`.
- [ ] **Step 4: Run it.** Expected: all `enter` PASS, and `tour` and `nav` still PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(lab): Enter the lab mode with a minimap"`

### Task 5: Fly the drone

**Files:**
- Create: `design/prototype/v7/pilot.js`
- Modify: `design/prototype/assemble7.py` (`R('pilot.js')` after `R('nav.js')`), `design/prototype/v7/extra.css`, `design/prototype/mktest7.py`

**Interfaces:**
- Consumes: Task 4 `ENTER`, `exitLab`; `labRoom.nodes.ba_drone`, `labRoom.mixer` and `R.baT` (the drone's baked clip), `labRoom.walls`.
- Produces: `const PILOT = { craft: null | 'drone', pos: THREE.Vector3, yaw: number, vel: THREE.Vector3 }`, `function takeControl(id: 'drone'): void`, `function releaseControl(): void`, exposed as `window.__pilot`.
- Box: the drone stays inside `x -3.0..3.0, y 0.15..2.3, z -2.2..2.2`, and 0.25 m from any wall proxy.

- [ ] **Step 1: Write suite `pilot`:**
  - `take control`: inside Enter the lab, click the drone; `__pilot.PILOT.craft === 'drone'` and `#pad` is visible on touch.
  - `fly forward`: hold `W` for 1 s; the drone moved more than 0.4 m along its facing direction.
  - `climb`: hold `E` for 1 s; `y` rose by more than 0.3 m. `Q` lowers it.
  - `boundary`: hold `W` for 8 s toward the nearest wall; the drone stays inside the box and 0.25 m from walls.
  - `floor`: hold `Q` for 5 s; `y >= 0.15`.
  - `camera follows`: the camera is 0.8 to 2.0 m behind the drone while flying.
  - `release`: Escape once releases control (camera back to a view), Escape twice exits the lab. On release, the drone glides back to its stand within 2 s.
  - `touch pad`: at 412 × 915 touch, a drag on the left half of `#pad` moves the drone, and the right half turns it.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement `pilot.js`.** Kinematic flight: acceleration 3 m/s², max speed 1.6 m/s, damping 4/s, yaw rate 1.8 rad/s, a small bank into turns (max 0.25 rad). The baked clip plays the props while flying (`R.baT` keeps advancing). Clamp to the box and push out of wall proxies. A soft blob shadow (a transparent circle on the floor) follows the drone. Keys: WASD, Q/E, arrows as WASD. Touch: `#pad` with two thumb zones. A one-line hint shows the keys on first use.
- [ ] **Step 4: Run it.** Expected: all `pilot` PASS, and all earlier suites still PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(lab): fly the Bird's AI drone in Enter the lab"`

### Task 6: Device pass and site build

**Files:**
- Modify: only what the pass shows is broken.

- [ ] **Step 1: Run every suite at each size:** laptop 1440 × 900, iPad 1180 × 820 and 820 × 1180, iPhone 390 × 844 and 430 × 932, Nord 4 354 × 780 and 780 × 354 (touch, `isMobile`). Add a `--viewport WxH` and `--touch` flag to `tools/v9.js` for this. Expected: all PASS.
- [ ] **Step 2: Check the Nord 4** (if connected): `adb reverse tcp:8765 tcp:8765`, serve `design/prototype` on `127.0.0.1:8765`, run `node tools/perf-device.js http://127.0.0.1:8765/test-v7.html` and check 60 fps at the stops and in Enter the lab. If no phone is connected, say so in the report.
- [ ] **Step 3: Check with Chrome DevTools MCP:** one performance trace of Enter the lab with the drone on laptop; close the page after.
- [ ] **Step 4: Build the site:** `cd ../.. && python3 design/prototype/site7.py && npm run build`. Expected: build succeeds.
- [ ] **Step 5: Commit** any fixes: `git commit -m "fix(lab): v9 step 1 device pass"`.
