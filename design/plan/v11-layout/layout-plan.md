# v11 — A new home for the living lab

**Spatial design proposal for charanvelavan.com**  
Planning only · Three Blender room concepts · December 2026

> **Recommendation — Concept 2, The Test Hall.** Give Charan a purpose-built engineering workshop with a central robotics test lane, dedicated electronics and field-testing benches, and a quieter exhibition area at the far end. The timeline becomes a physical feature of the architecture, and the camera has a clear path through every chapter.

The current lab has a personality worth keeping. The little robots going about their work, the warm timber, the carefully modelled equipment and the change in atmosphere at night all make it feel inhabited. The opportunity for v11 is to give those elements a new architectural setting.

All three proposals retain the existing projects, chapter order, interactive features and visual character. Each changes the floor plan, the relationship between exhibits and the way visitors travel through the room.

---

## 0. Design basis

### What the existing room tells us

I reviewed `design/README.md`, the v10 plan and report, the Blender production scripts, `design/prototype/models/lab.json`, the current asset variants and the supplied phone captures.

| Existing feature | Implication for v11 |
|---|---|
| 7.0 × 5.2 m room, 2.8 m high | The current 36.4 m² footprint is compact for ten projects and four experience stations. |
| Continuous U-shaped bench at 0.9 m | Keep its comfortable working height and timber finish. Explore a different arrangement. |
| Nephele pair on a central rug | Preserve the robots as a recognisable landmark, with their own testing space. |
| Nine baked project groups and a separate DeskBot exhibit | Retain the project models and their local animation hierarchies wherever possible. |
| Four chore bots, one phone roamer or four desktop roamers | Allocate permanent work positions and unobstructed circulation space before dressing the room. |
| Four trophies, eight evidence cards and four workstations | Give these chapters architectural homes from the beginning. |
| 38 mesh primitives and 11 images in each inspected room GLB | A useful geometry baseline. The complete rendered page also includes live objects and interactive effects. |
| Day and night bakes | Design both lighting conditions alongside the architecture. |
| Phone evidence view partially obstructed by DeskBot | Reserve a clear camera corridor at every interactive wall. |
| Phone workstation views with substantial background detail | Use quieter backgrounds and more separation between stations. |

The attached phone images are WebGL readbacks without the HTML layer. Their empty lower area is intentional. The layout should be judged with the actual card coverage in mind.

### The visitor journey

Every proposal follows this sequence.

```text
01  Hero
02  Meet Charan
    ├── Introduction
    ├── How I work
    ├── Where I have been
    └── Objects return to the room
03  Lab overview
04  Project tour
    ├── 01  Bird's AI
    ├── 02  Nephele 2.0
    ├── 03  UAV swarm
    ├── 04  THz bandpass filter
    ├── 05  5G O-RAN testbed
    ├── 06  DEMS
    ├── 07  WaterBot
    ├── 08  Sewer Skimmer
    ├── 09  Solar Sailor
    └── 10  DeskBot
05  Timeline route — 2022 to Now
06  Trophies
07  Evidence wall
08  Experience
09  Contact terminal
```

Drive mode and free exploration remain available from the lab. A visitor can take control of a roaming DeskBot or either Nephele vehicle.

### Shared visual direction

- **Architecture** — Pale plaster, warm birch or ash, soft grey flooring, slender charcoal steel frames and carefully placed windows.
- **Colour** — Restrained engineering blue on storage, equipment cases and selected trim. Copper for the timeline pads. A small amount of muted terracotta carries over the warmth of the current rug.
- **Equipment** — Recognisable boards, radio hardware, oscilloscopes, antennas, test fixtures, robot charging contacts and real working surfaces.
- **Human detail** — A notebook left open, a coffee mug, a loose test lead, a plant and a stool pulled slightly away from a desk.
- **Lighting** — Broad, soft daylight with warm practical lamps. Deep navy exterior at night, warm pools of task lighting and selective blue illumination.
- **Restraint** — Keep the ceiling open in the cutaway view. Avoid luminous wall strips, excessive screens, decorative wiring, floating annotations and futuristic control-room styling.

### Shared phone composition

Design the primary views for **390 × 844 CSS pixels** before refining desktop compositions.

```text
       390 px
  +--------------------+ 0
  | Navigation / inset |
  |--------------------| 64
  |                    |
  |    Main subject    |
  |        +           |
  |  useful context    |
  |                    |
  |--------------------| 390
  |  Transition space  |
  |--------------------| 440
  |                    |
  |     HTML card      |
  |     or carousel    |
  |                    |
  |                    |
  | Controls / inset   |
  +--------------------+ 844
```

These are proposed composition guides. The final boundary should follow the measured height of each HTML card.

| View | Phone framing target |
|---|---|
| Overview | Room silhouette within approximately 350 × 315 px, with the principal landmark near the centre. |
| Project | Main object occupies 65–80% of usable width. Leave clearance above moving parts. |
| Timeline | DeskBot and the next two copper pads visible together. |
| Trophies | Selected trophy occupies the middle third of the frame, with portions of its neighbours visible. |
| Evidence | One selected card clearly visible with surrounding board context. |
| Experience | One complete workstation, including the open drawer. |
| Contact | Monitor and keyboard remain visible above the terminal interface. |

Use dedicated portrait camera positions and projection offsets. A desktop camera cropped down to portrait will often lose the subject or expose too much ceiling and foreground.

### Floor-plan key

All plans use metres. North is the back of the drawing, and south is the primary cutaway edge. The diagrams describe zoning and circulation. Dimensions take precedence over character spacing.

| Mark | Meaning | Mark | Meaning |
|---|---|---|---|
| BA | Bird's AI | NE | Nephele 2.0 |
| SW | UAV swarm | TH | THz filter |
| OR | 5G O-RAN | DE | DEMS |
| WB | WaterBot | SK | Sewer Skimmer |
| SA | Solar Sailor | DB | DeskBot exhibit |
| TR | Trophies | EV | Evidence wall |
| G | Grundfos | Z | ZOHO |
| S | SSN | T | Techphosis |
| CT | Contact terminal | b | DeskBot at a chore |
| `===` | Timeline trace | `o` | Copper milestone pad |
| `>` | Direction of travel | `...` | Free circulation |

---

# 1. The Workshop Loft

**A double-height engineering studio with a mezzanine archive.**

| Property | Proposed dimension |
|---|---:|
| Ground floor | 8.4 × 7.2 m |
| Ground-floor area | 60.5 m² |
| Mezzanine | 8.4 × 2.4 m |
| Mezzanine floor height | 2.65 m |
| Total interior height | 5.2 m |
| Main testing lane | 1.6 m clear |
| Central robot platform | 2.4 × 1.8 m |

### The idea

Charan works in a compact Scandinavian industrial loft. The ground floor is active and practical, with flight projects near a tall window, electronics beneath the mezzanine, water projects beside a tiled utility bench and Nephele in the central testing area. The upper floor holds the record of his work. Four miniature trophies sit on a timber ledge, papers are pinned to a long cork wall, and the four experience stations form a continuous desk overlooking the workshop. After DeskBot completes the timeline downstairs, the camera rises through the open double-height space and arrives at the archive. The visitor finishes at a small terminal beside the upstairs window, looking back over the room.

## 1.1 Floor plan

### Ground floor

```text
                         NORTH
                  <------ 8.4 m ------>

       +------------------------------------------+
       |  TH       OR        DE       b    STAIRS |
       |  =================================  / /  |
       |        UNDER MEZZANINE             / /   |
       |-----------------------------------/ /----| 2.4 m
       | BA    b    o========o=========o   / /    |
       |            ^                  |       WB |
       | SW         |   +----------+   |          |
       |            o   |          |   o       SK |
7.2 m  | WINDOW     |   | NE   NE  |   |          |
       |            |   |          |   |   b      |
       |            o   +----------+   o       SA |
       |            ^                  |          |
       | b          |                  v          |
       | DB  2022===o              NOW=o          |
       |                                          |
       + - - - - - OPEN CUTAWAY EDGE - - - - - - +

                         SOUTH
```

The two side aisles run around a low central platform. The trace makes a broad inverted U, beginning near DeskBot and finishing beside the staircase.

### Mezzanine

```text
                         NORTH
                  <------ 8.4 m ------>

       +------------------------------------------+
       | CT     G      Z      S      T       EV   |
       |                                          | 2.4 m
       | ....... continuous access aisle ..... TR |
       +------- low open balustrade ---------+ / /|
       |                                     |/ / |
       |                                     +----+
       |                                          |
       |          OPEN DOUBLE-HEIGHT VOID         |
       |                                          |
       |       VIEW DOWN TO NEPHELE AND TRACK     |
       |                                          |
       + - - - - - - - - - - - - - - - - - - - -+
```

The experience desk occupies approximately 5.2 m of the north wall. Evidence and trophies occupy the east return. A compact contact desk sits at the west window.

### Section

```text
 5.20 m  +---------------------------------------+
         |     clerestory glazing               |
         |     archive and workstations         |
 2.65 m  +-------------+                        |
         | electronics |    double-height       |
         | workbench   |    robot test area     |
 0.00 m  +-------------+------------------------+
              2.4 m              4.8 m
```

Use a thin slab, recessed supports and a simple open railing. Keep the middle of the room free of structural posts.

## 1.2 Chapter placement

| Chapter | Location |
|---|---|
| Hero | Existing HTML presentation, with the loft silhouette available as a transition backdrop. |
| Meet Charan | A temporary presentation space in the double-height void, facing the workshop. |
| Overview | Above the open south edge, looking diagonally towards the mezzanine. |
| Project tour | Ground floor, moving from the west flight bench through the central platform, rear electronics bench and east utility bench. |
| Timeline | Ground-floor trace around the robot platform. |
| Trophies | East end of the mezzanine, immediately above the timeline finish. |
| Evidence | Cork-and-birch wall on the east return. |
| Experience | Four integrated desks along the upper north wall. |
| Contact | West-facing upper window desk overlooking the workshop. |

## 1.3 Camera path, stop by stop

Heights are proposed camera elevations above the ground floor.

| Stop | Camera movement and composition |
|---|---|
| 01 — Hero | Hold the existing HTML hero. Keep the complete room out of the initial composition. |
| 02A — Meet Charan | Position the portrait and five objects in the open void at approximately 2.1 m. Use a quiet, softly lit background. |
| 02B — How I work | Rotate the object arrangement slightly as the board, firmware, AI, radio and flight steps activate. |
| 02C — Where I have been | Bring in the existing badges against the pale double-height wall. |
| 02D — Arrival | Send the objects towards their new stations. Follow Bird's AI briefly, then pull back and rise. |
| 03 — Overview | From the southwest at roughly 7 m, show both levels, the central robots and the open test floor. |
| 04.1 — Bird's AI | Descend to 1.45 m beside the west glazing. Frame the drone against a pale window reveal. |
| 04.2 — Nephele | Move diagonally to the platform. Settle at 1.15 m with both robots visible. |
| 04.3 — UAV swarm | Return to the adjacent west bench at 1.65 m. Look down slightly to separate the fleet from the tabletop. |
| 04.4 — THz | Enter the space beneath the mezzanine. Use an oblique close view at 1.35 m. |
| 04.5 — O-RAN | Slide along the rear bench. Keep antennas clear of the mezzanine edge. |
| 04.6 — DEMS | Tilt down towards the board and test fixture. |
| 04.7 — WaterBot | Turn onto the east bench. Look through the front of the tank with the waterline below the boat's upper surfaces. |
| 04.8 — Sewer Skimmer | Slide to a slightly higher three-quarter angle on the intake mechanism. |
| 04.9 — Solar Sailor | Pull back to include its full-height form and halo. |
| 04.10 — DeskBot | Cross the open south edge at a raised height, then descend to the small repair bench at the southwest corner. |
| 05 — Timeline | Follow the enlarged DeskBot from above and behind around the platform. Rise near the staircase as it reaches Now. |
| 06 — Trophies | Continue the vertical move through the void. Settle at approximately 4.05 m, facing the four trophies. |
| 07 — Evidence | Move around the east return and stop perpendicular to the cork board. Advance card by card. |
| 08A — Grundfos | Track to the pump and RX65N workstation. Tilt down as the drawer opens. |
| 08B — ZOHO | Shift to the laptop and endpoint management screen. |
| 08C — SSN | Move to the chip test fixture and notebook. |
| 08D — Techphosis | Frame the radio, antennas and drawer together. |
| 09 — Contact | Ease back along a clear upper aisle towards the west terminal. Finish with the lab visible beyond the railing. |

The illustrated upper desk runs west to east. Following Techphosis, the terminal transition is a deliberate return across the mezzanine. A reverse desk order in the physical model is also possible if a shorter ending is preferred.

## 1.4 Phone framing

The loft's challenge is showing both levels without shrinking the exhibits excessively.

- Use a relatively frontal overview with only 15–20° of side rotation.
- Keep the mezzanine edge in the upper third of the usable image.
- Give the two Nephele robots the strongest contrast in the lower half of the available 3D area.
- Use a separate under-mezzanine camera rail for the three electronics projects.
- Place the upper camera on the desk side of the balustrade. Railings must never cross a trophy, evidence card or drawer.
- Use a vertical transition lasting approximately 1.2–1.6 seconds at normal motion settings. Provide a direct dissolve under reduced motion.
- Avoid placing hanging lights in the central void. Wall-mounted fixtures and short pendants above benches are safer.

**Most important phone test:** the first overview must communicate two working levels immediately. If the upper level reads as a thick shelf, simplify the architecture before adding detail.

## 1.5 What moves

- Bird's AI can briefly take off into the double-height space.
- Nephele heads rotate towards the visitor when the camera arrives.
- The swarm, filter fixture, watercraft and Solar Sailor retain their project-specific movement.
- Four chore DeskBots handle a test lead, inspect the water bench, organise tools and coil a cable.
- Roaming DeskBots use the ground-floor loop.
- The enlarged timeline DeskBot travels around the central platform.
- Experience drawers open upstairs, accompanied by monitor and LED changes.
- Trophy selection and evidence cards remain interactive.

Drive mode stays on the ground floor. Keep the staircase outside the navigable region. The upper floor is accessible through the guided camera and fixed exploration viewpoints.

## 1.6 Draw-call and bake estimate

| Budget item | Phone | Desktop |
|---|---:|---:|
| Baked room, mezzanine and project geometry | 46–52 | 46–52 |
| DeskBot exhibit, chores and roamers | 60–68 | 90–101 |
| Other live project parts and effects | 20–27 | 28–40 |
| Active chapter objects and overlays | 24–32 | 45–70 |
| Additional rendering allowance | 12–16 | 20–28 |
| **Estimated peak** | **162–195** | **229–291** |
| Hard budget | 200 | 360 |

### Bake proposal

- One 6144² shell atlas.
- One 8192² ground-floor furniture atlas.
- One 4096² mezzanine and archive atlas.
- Nine 2048² project atlases.
- Twelve principal atlases per lighting condition.
- Approximately **159 million source texels per lighting condition**.
- Estimated bake workload of **1.25–1.55×** the existing room per lighting condition, allowing for additional indirect-light complexity beneath the mezzanine.

This is the most lighting-sensitive option. The lower electronics bench needs enough indirect light to remain readable in daylight, while upstairs lamps should create a warm, believable evening atmosphere without dominating the lower floor.

## 1.7 Blender build sequence

1. Block out the 8.4 × 7.2 m shell, mezzanine slab and central void.
2. Import bounding-box proxies for all ten projects, the four jobs and the interactive walls.
3. Build the ground-floor route, clearance envelopes and provisional camera paths.
4. Test the overview, under-mezzanine stops and upward transition in a flat-grey portrait render.
5. Model the staircase, thin structural frame and open balustrade.
6. Build the west flight bench, rear electronics counter, east utility bench and central robot platform.
7. Construct the upper workstations, evidence board, trophy ledge and terminal.
8. Place the existing project roots and establish their new facing directions and animation clearances.
9. Pose the four chore bots and place their leads, tools and cable coils.
10. Create daylight and night lighting rigs, paying particular attention to the space beneath the slab.
11. Separate static meshes by level and atlas group. Preserve all animated pivots and transparent surfaces.
12. Bake both lighting conditions, export the GLBs and metadata, compress the phone variants and verify the complete camera journey.

### Principal risk

The mezzanine introduces occlusion, additional texture area and a long vertical camera move. It creates the strongest architectural reveal, but requires the most careful portrait composition.

---

# 2. The Test Hall

**A long, bright engineering workshop organised around a robotics test lane.**

**Recommended concept**

| Property | Proposed dimension |
|---|---:|
| Interior footprint | 8.8 × 10.8 m |
| Floor area | 95.0 m² |
| Interior height | 3.6 m |
| Continuous clear centre | 3.2 m |
| Timeline lane | 1.8 m wide |
| Project bench depth | 0.85–1.0 m |
| Rear archive and experience zone | 2.4 m deep |

### The idea

A converted Scandinavian light-industrial workshop with a long central floor for testing robots. Daylight enters through high windows along the west wall. The west side holds flight, robotics and wireless projects, while the east side holds embedded hardware, water systems and DeskBot. A thin copper-and-blue circuit trace runs from the entrance down the central test lane towards the far wall. The visitor first discovers the projects by walking up one side and back down the other. DeskBot then drives the length of the room, carrying the visitor from 2022 to the present. At the far end, a timber-lined area brings together trophies, evidence, experience and the contact terminal. Every part of the architecture has a practical engineering purpose.

## 2.1 Floor plan

```text
                              NORTH

                       <------ 8.8 m ------>

       +------------------------------------------------+
       | TR      EV        G      Z      S      T    CT  |
       |                                                |
       |    Trophy / evidence / experience gallery       | 2.4 m
       |                                                |
       |----------------------- NOW --------------------|
       |                       o                        |
       | OR      b             ^                  DE    |
       |                       |                        |
       | TH               o====o                  WB    |
       |                  ^                             |
       | SW               |                      SK    |
10.8 m |                  o====o                        |
       |                       ^                   b    |
       | +---------+           |                        |
       | | NE  NE  |      o====o                  SA    |
       | +---------+      ^                             |
       |                  |                             |
       | BA      b        o====o             b    DB    |
       |                       ^                        |
       |                    2022                        |
       |                                                |
       + - - - - - - - OPEN CUTAWAY EDGE - - - - - - -+

                              SOUTH

       <---2.8 m---><------3.2 m------><---2.8 m--->
         West bays     Test corridor     East bays
```

The diagram shows representative pads. The production trace should have one pad per existing timeline milestone.

### Recommended physical arrangement

Use the centre of the room as the origin. The coordinate pairs below are Blender floor coordinates `(x, y)`, with positive Y pointing north.

| Exhibit | Approximate centre, m | Display |
|---|---|---|
| Bird's AI | `(-3.65, -3.85)` | Flight preparation bench |
| Nephele 2.0 | `(-2.95, -2.15)` | Recessed floor testing pad |
| UAV swarm | `(-3.65, -0.45)` | Open fleet demonstration bench |
| THz filter | `(-3.65, 1.05)` | Clean test fixture bench |
| 5G O-RAN | `(-3.65, 2.50)` | Radio bench with antennas |
| DEMS | `(3.65, 2.50)` | Embedded development bench |
| WaterBot | `(3.65, 1.00)` | Transparent tank |
| Sewer Skimmer | `(3.65, -0.45)` | Adjacent water-testing fixture |
| Solar Sailor | `(3.30, -2.15)` | Floor-height demonstration stand |
| DeskBot | `(3.65, -3.85)` | Repair and charging bench |

The centre remains open from south to north. The turn into the archive happens after the route finishes.

### Rear gallery detail

```text
                         8.8 m

       +-----------------------------------------------+
       |           G       Z       S       T        CT |
       | EV                                            |
       |                                               | 2.4 m
       | TR        clear camera and visitor aisle      |
       |                                               |
       +-----------------------o-----------------------+
                              NOW
```

The evidence board and trophy shelf share the west return. A 5.4–5.8 m experience desk runs across the north wall. The terminal occupies the northeast corner, with a narrow window or glazed panel beside it.

## 2.2 Chapter placement

| Chapter | Location |
|---|---|
| Hero | Existing HTML hero with a subtle preview of workshop materials. |
| Meet Charan | Entrance threshold, with the long workshop axis behind the object arrangement. |
| Overview | Above the south entrance, looking down the entire hall. |
| Project tour | Up the west bench, across the north end of the project zone, down the east bench. |
| Timeline | Central test lane from the entrance to the rear gallery. |
| Trophies | Left of the route finish on a dedicated display shelf. |
| Evidence | Vertical cork wall immediately beside the trophies. |
| Experience | A continuous four-station workbench across the north wall. |
| Contact | Enclosed-feeling terminal desk in the northeast corner. |

This arrangement gives the tour and timeline two different experiences of the same room. The tour follows its perimeter. The timeline looks along its centre.

## 2.3 Camera path, stop by stop

| Stop | Camera movement and composition |
|---|---|
| 01 — Hero | Retain the current hero structure. A small preview can borrow the light and colours of the hall. |
| 02A — Meet Charan | Hold the portrait at the entrance. The softened perspective of the hall gives the object arrangement depth. |
| 02B — How I work | Introduce the existing work objects one at a time. Keep the central floor visible between them. |
| 02C — Where I have been | Place the badges in front of the pale entrance wall or frosted glazing. |
| 02D — Arrival | The drone moves towards the left bench. The board and radio separate towards their respective stations. Pull up and back. |
| 03 — Overview | From the south, approximately 8–9 m above the floor and sufficiently far back to fit the complete footprint. Use a restrained diagonal angle. |
| 04.1 — Bird's AI | Descend to 1.4 m at the near west bench. A dedicated window bay provides a quiet backdrop. |
| 04.2 — Nephele | Slide north and lower to approximately 1.1 m. Both robots face into the open central lane. |
| 04.3 — UAV swarm | Rise to 1.7 m and look slightly down on the spatial pattern of the fleet. |
| 04.4 — THz | Continue north, moving closer to the fixture. The frame becomes quieter and more precise. |
| 04.5 — O-RAN | Pull back enough to include radio hardware, antennas and a monitor. |
| 04.6 — DEMS | Cross the empty central lane at a raised position, then descend onto the east electronics bench. |
| 04.7 — WaterBot | Track south to the tank. Position the camera just above the waterline. |
| 04.8 — Sewer Skimmer | Continue south with a higher angle showing the skimming mechanism. |
| 04.9 — Solar Sailor | Widen and lower the view to include its complete silhouette. |
| 04.10 — DeskBot | Finish at the repair desk near the entrance. A small DeskBot looks towards the test lane. |
| 05 — Timeline | Turn towards the entrance pad. The enlarged bot drives north while the camera follows at approximately 2.6–3.3 m. |
| 06 — Trophies | At Now, lift the view from the final pad and turn left towards the display shelf. Move horizontally with the selected trophy. |
| 07 — Evidence | Continue around the short return and square up to the evidence wall. Step through the eight cards. |
| 08A — Grundfos | Turn right to the first workstation. Frame the pump, controller and open drawer at a three-quarter angle. |
| 08B — ZOHO | Glide right to the laptop and software inventory screen. |
| 08C — SSN | Shift to the test fixture, notebook and chip. |
| 08D — Techphosis | Continue to the radio equipment and antennas. |
| 09 — Contact | Ease into the northeast desk. The terminal powers up while the central hall remains faintly visible to the left. |

The natural ending is a seated or slightly elevated view of the terminal. Behind it, a narrow window is bright during the day and deep blue at night.

## 2.4 The timeline as a physical test track

The central floor is a defining feature of this layout.

```text
           NORTH / GALLERY
                    |
                o  NOW
                |
          o=====o
          |
          o=====o
                |
                o
                |
          o=====o
          |
          o=====o
                |
                o  2022
                    |
             SOUTH / ENTRY
```

Use the actual chronological milestone count and distribute the pads by available travel distance.

- Overall usable route length should be approximately 9–11 m after the lateral bends.
- Restrict sideways movement to a narrow band within the test corridor.
- Use rounded 45° or gently filleted PCB-style turns.
- Retain the current approximate 0.24 m glow envelope and use a much narrower luminous core.
- Use flush copper pads and a subtle inset channel in the floor.
- In normal exploration, the physical copper remains visible while the animated glow is subdued.
- During the timeline, a brighter pulse travels ahead of the enlarged DeskBot.
- The corresponding project receives a restrained light accent when its milestone is reached.
- Keep other robots outside the active travel corridor.

The route should look like a piece of floor hardware even when the animation is paused.

## 2.5 Phone framing

This concept has the clearest relationship between the physical room and a portrait viewport.

```text
        PORTRAIT OVERVIEW

       +--------------------+
       |   Rear gallery     |
       |  ________________  |
       | /    o  NOW      \ |
       || OR  |        DE ||
       || TH  o===o    WB ||
       || SW      |    SK ||
       || NE  o===o    SA ||
       || BA  |        DB ||
       | \____o__________/ |
       |       2022         |
       +--------------------+
       |                    |
       |    Overview card   |
       |                    |
       +--------------------+
```

- Align the long dimension with the phone's vertical axis.
- Use approximately 10–15° horizontal rotation for the phone overview, with a steeper downward angle than desktop.
- Keep the rear gallery visible as a warm horizontal band at the top.
- Use the central test lane as the visual guide towards the far wall.
- At each bench stop, aim across the bench at its dedicated wall segment. The opposite side of the room should generally fall outside the shot.
- Use the extra centre width to fit the larger THz and O-RAN exhibits without extreme wide-angle distortion.
- Preserve sufficient space between lamps and the camera rail.
- At the route stop, keep DeskBot near the bottom of the uncovered region and the upcoming trace above it.
- Keep the evidence wall free of tall bench equipment and foreground robots.
- Place workstation drawers between approximately 0.48 and 0.78 m above the floor so the selected prop and drawer can share a close composition.

**Most important phone test:** the complete room and the final gallery should remain understandable in the overview without making the robots appear insignificant. Use mild perspective and a carefully chosen camera distance.

## 2.6 What moves

### The Mix

| Bot | Location | Chore |
|---|---|---|
| Chore bot 1 | Bird's AI bench | Holds or checks a test lead beside the drone. |
| Chore bot 2 | Radio bench | Inspects a cable connection beside the USRP. |
| Chore bot 3 | Water-testing area | Checks a small tool tray beside the tank. |
| Chore bot 4 | DeskBot repair area | Coils a lead or organises a charging cable. |
| Roaming bots | Side aisles and central lane | Travel between stations and pause occasionally. |

Keep the present phone/desktop roamer counts as the starting configuration.

### Project interaction

- Bird's AI rises within its dedicated flight preparation bay.
- Nephele can turn, look towards the camera and enter the central lane in drive mode.
- The swarm rotates or changes formation above its bench.
- THz and radio hardware retain focused mechanical and LED movement.
- The two water exhibits animate within their individual fixtures.
- Solar Sailor's halo pulses against a quiet wall panel.
- DeskBot moves its head and arms on the repair bench.

### Drive mode

The clear centre gives this concept the strongest driving experience.

- Use the centre as the primary driving area.
- Allow turns into selected side bays with adequate clearance.
- Keep collision boundaries around benches, floor exhibits, chore bots and the gallery.
- Provide a safe parking point beside the Nephele platform and DeskBot charging station.
- Preserve the existing controls and Escape-to-park behaviour.
- Return vehicles to their authored positions before starting a guided chapter that needs them.

## 2.7 Draw-call and bake estimate

| Budget item | Phone | Desktop |
|---|---:|---:|
| Baked room, benches and project geometry | 40–46 | 40–46 |
| DeskBot exhibit, chores and roamers | 60–68 | 90–101 |
| Other live project parts and effects | 18–24 | 26–37 |
| Active chapter objects and overlays | 22–30 | 42–65 |
| Additional rendering allowance | 12–16 | 20–28 |
| **Estimated peak** | **152–184** | **218–277** |
| Hard budget | 200 | 360 |

### Bake proposal

- One 6144² shell atlas.
- One 8192² furniture atlas.
- Nine 2048² project atlases.
- Eleven principal atlases per lighting condition.
- Approximately **143 million source texels per lighting condition**.
- Estimated bake workload of **1.05–1.30×** the existing room per lighting condition.

The footprint is considerably larger than today's room. Keep the original atlas count by allocating fewer texels to the broad, low-detail floor and high wall surfaces. Reserve the sharpest UV coverage for worktops, the gallery and close-up fixtures.

If close-up tests reveal insufficient resolution, add a dedicated 4096² gallery atlas. That would bring the source total to approximately 159 million texels per condition.

### Lighting strategy

**Day**

- A continuous set of high west windows provides broad daylight.
- Pale ceiling fill keeps the opposite benches readable.
- Reflected warm wood colour subtly warms the equipment.
- The floor receives soft, directional shadows that reinforce the long axis.

**Night**

- The high windows become dark navy.
- Individual task lamps define each working bay.
- A few short pendant lamps illuminate the centre.
- The far gallery receives a warm, continuous shelf light.
- The timeline remains the main blue feature.
- The central floor retains enough ambient illumination for driving.

The night overview should still reveal the entire room shape. Avoid allowing the central lane to disappear into black between the lamps.

## 2.8 Blender build sequence

1. Create the 8.8 × 10.8 m floor, high windows, north wall and partial side walls.
2. Mark a 3.2 m clear central corridor, side exhibit envelopes and rear gallery boundary.
3. Place ten project proxies at their proposed coordinates, using the current model bounds.
4. Draw the PCB route as a floor-level curve. Add the milestone anchors, terminal pad and vehicle parking positions.
5. Establish the overview, two project camera rails, cross-room transition and gallery camera rail.
6. Produce portrait clay renders of every stop with a simulated HTML exclusion area.
7. Model modular timber benches, the Nephele pad, tank fixtures and the DeskBot repair station.
8. Build the integrated rear gallery, with real shelf supports, cork board, four functioning drawer carcasses and terminal.
9. Transfer project hierarchies, moving parts, glass materials and bot poses. Give the four chore bots purpose-specific props.
10. Add a restrained set of lamps, exposed structural members, storage bins, stools and personal objects.
11. Tune day and night lighting from the overview, timeline and the darkest bench stop.
12. Pack static UVs with priority given to surfaces visible in close-ups. Separate the live trace, drawers, trophies, card faces and movable hardware.
13. Bake, denoise, export GLBs and metadata, generate the KTX2 phone variants and check all navigation and drive boundaries.

### Principal risk

A long rectangular room can become repetitive. Give each bench a recognisable function through its equipment, wall material and lighting. Break the side benches into short runs with small gaps. Keep the architectural design consistent throughout.

---

# 3. The Circuit Courtyard

**A circular laboratory with eight radial bays and a central robot arena.**

| Property | Proposed dimension |
|---|---:|
| Outer diameter, across flats | 10.4 m |
| Geometry | Regular octagonal shell |
| Approximate floor area | 89.6 m² |
| Interior height | 3.4 m |
| Central robot arena | 3.0 m diameter |
| Timeline centreline radius | 2.4 m |
| Clear circulation ring | Approximately 1.8 m |
| Outer bench depth | 0.9 m |

### The idea

The entire laboratory is organised like a physical circuit board. An eight-sided timber-and-plaster room surrounds a central circular pad occupied by Nephele. Each outer bay is a small working environment for a particular engineering discipline. A thin copper route wraps around the middle like a PCB trace, connecting the bays visually. The camera moves in short arcs, turning towards one exhibit at a time, before following DeskBot almost all the way around the ring. One sector opens into a quieter archive containing the awards, evidence and experience desks. A round skylight gives the room a memorable identity in daylight, while warm pools of light make the radial arrangement especially legible at night.

## 3.1 Floor plan

```text
                            NORTH
                     <----- 10.4 m ----->

                +--------------------------+
              /     TR   EV   G  Z  S  T    \
             /  DB                     CT    \
            /         o====o====o              \
           +   SA   /             \       BA   +
           |       o               o           |
           |       |   +-------+   |           |
           |   SK  |   |       |   |      SW   |
  10.4 m   |       o   | NE NE |   o           |
           |       |   |       |   |           |
           |   WB  |   +-------+   |      TH   |
           |       o               o           |
           +         \           /             +
            \   DE     o=======o         OR   /
             \                               /
              \      OPEN ENTRANCE          /
                + - - - - - - - - - - - -+

                            SOUTH
```

The archive occupies the north face and parts of both adjacent faces. The south and front diagonal walls are cut away or kept below camera height for the overview.

### Radial section

```text
  Outer wall                                      Centre
      |                                              |
      |  bench   working aisle   trace    robot pad  |
      |<--0.9--><----1.7-----><--1.1--><---1.5---->|
      +----------------------------------------------+
                         5.2 m radius
```

### Bay allocation

| Sector | Programme |
|---|---|
| Northeast | Bird's AI flight bench |
| East | UAV swarm and THz |
| Southeast | 5G O-RAN |
| South | Open arrival point and low storage |
| Southwest | DEMS |
| West | WaterBot and Sewer Skimmer |
| Northwest | Solar Sailor and DeskBot |
| North and adjoining returns | Trophies, evidence, four experience stations and terminal |
| Centre | Nephele 2.0 and drivable test pad |

The longer north programme needs to wrap onto the diagonal returns. The straight northern face alone is approximately 4.3 m and cannot comfortably contain four desks plus the complete archive.

## 3.2 Chapter placement

| Chapter | Location |
|---|---|
| Hero | Existing HTML hero with a subtle circular composition in the transition. |
| Meet Charan | Above the central arena, beneath the skylight. |
| Overview | Elevated south-facing cutaway showing the full ring. |
| Project tour | Begins northeast, visits the central robot pad, then proceeds clockwise around the outer bays. |
| Timeline | Nearly complete circular trace around the central arena. |
| Trophies | Northwest end of the archive. |
| Evidence | West portion of the north archive wall. |
| Experience | North and northeast workbench segments. |
| Contact | Small terminal alcove at the northeast end of the archive. |

## 3.3 Camera path, stop by stop

| Stop | Camera movement and composition |
|---|---|
| 01 — Hero | Hold the existing HTML hero. |
| 02A — Meet Charan | Arrange the portrait and five objects above the circular robot pad. Use the skylight as the visual centre. |
| 02B — How I work | Light one object at a time around the portrait. Keep the movement restrained so it does not resemble a menu wheel. |
| 02C — Where I have been | Present the badges against the pale north wall. |
| 02D — Arrival | Send the five objects outward towards their bays while the camera rises to reveal the complete room. |
| 03 — Overview | From the south at approximately 8 m elevation, show the octagon, inner test ring and central robots. |
| 04.1 — Bird's AI | Descend through the open centre towards the northeast bay. |
| 04.2 — Nephele | Turn back to the central pad and lower the camera to the robots' eye level. |
| 04.3 — UAV swarm | Arc towards the east sector and settle above the fleet. |
| 04.4 — THz | Advance to the adjoining fixture, with a minimal change of orientation. |
| 04.5 — O-RAN | Move around the southeastern corner and face outward towards the radio bench. |
| 04.6 — DEMS | Follow the south arc behind the open entrance, arriving at the southwest bench. |
| 04.7 — WaterBot | Move clockwise into the west water bay. |
| 04.8 — Sewer Skimmer | Slide to the adjoining fixture and clarify the intake and collection mechanism. |
| 04.9 — Solar Sailor | Continue into the northwest bay. Frame the full-height model against a pale wall. |
| 04.10 — DeskBot | Finish at the small charging station beside the archive. |
| 05 — Timeline | Pull inward onto the track. Follow DeskBot around an approximately 300–330° route, returning near the archive. |
| 06 — Trophies | Rise from the final copper pad and face the award shelf. |
| 07 — Evidence | Track along the north-facing pinboard. Use individual stops for the eight cards. |
| 08A — Grundfos | Begin the north desk run with the pump and controller. |
| 08B — ZOHO | Continue to the laptop station. |
| 08C — SSN | Travel along the shallow angled join to the chip-testing station. |
| 08D — Techphosis | Settle at the radio station on the northeast return. |
| 09 — Contact | Move into the terminal alcove. Let the curved room and central robots appear in the background. |

Each camera move should end with the selected work surface nearly square to the viewer. The arcs connect the stops. They should not continue while the visitor is reading.

## 3.4 Phone framing

The circular plan creates a strong overview silhouette, although the room's width limits the level of detail that can remain visible.

- Use a steeper overview angle, roughly 50–60° down towards the floor.
- Keep the circular floor pad above the centre of the usable 3D area.
- Allow the octagonal outline and copper ring to carry the first impression.
- Keep the southern edge low enough that no foreground wall cuts across the centre.
- Place project cameras inside the ring, facing out towards the equipment.
- Use a dedicated central camera for Nephele, with an unobstructed pale background.
- For the timeline, keep the camera orientation stable over short stretches of the circle. Avoid a constant rotating horizon.
- Use separate short moves for the angled experience desks.
- Preserve a clear opening in the northwest sector so the DeskBot-to-timeline transition remains obvious.

**Most important phone test:** long circular motion must remain comfortable during fast scrolling and reverse scrolling. Use short arcs with stable holds, and provide static transitions in reduced-motion mode.

## 3.5 What moves

- The central Nephele pair can rotate or turn to face the active project sector.
- One small DeskBot works near the flight equipment.
- A second is positioned at the water bay.
- A third handles a cable at the DEMS bench.
- A fourth attends the charging station.
- The roaming bots circulate around the outer aisle and occasionally cross the central area during free exploration.
- The timeline DeskBot occupies the inner copper ring during its chapter.
- Active project lighting follows the visitor around the workshop.
- The radial experience drawers extend towards the centre.

Drive mode uses an annular navigation area with a controlled opening into the central arena. The visitor should be able to drive a complete loop without encountering an invisible barrier across an apparently open path.

## 3.6 Draw-call and bake estimate

| Budget item | Phone | Desktop |
|---|---:|---:|
| Baked shell, radial benches and projects | 44–50 | 44–50 |
| DeskBot exhibit, chores and roamers | 60–68 | 90–101 |
| Other live project parts and effects | 20–26 | 28–40 |
| Active chapter objects and overlays | 24–31 | 44–68 |
| Additional rendering allowance | 12–16 | 20–28 |
| **Estimated peak** | **160–191** | **226–287** |
| Hard budget | 200 | 360 |

### Bake proposal

- One 6144² shell atlas.
- One 8192² bench and furniture atlas.
- One 4096² gallery and central platform atlas.
- Nine 2048² project atlases.
- Twelve principal atlases per lighting condition.
- Approximately **159 million source texels per lighting condition**.
- Estimated bake workload of **1.20–1.45×** the existing room per lighting condition.

The octagonal shell allows most furniture and wall surfaces to remain planar. Use actual curved geometry primarily for the arena, trace, skylight and selected trim.

Avoid creating an individual material and draw call for every radial bay. Merge static bench geometry into its shared atlas group.

## 3.7 Blender build sequence

1. Block out the eight-sided shell with a 5.2 m apothem and mark the south cutaway.
2. Define the central arena, timeline radius, outer aisle and bench envelopes with concentric guides.
3. Position ten exhibit proxies and reserve sufficient arc length for the archive.
4. Establish a central overview camera and individual outward-facing project cameras.
5. Validate the route camera over the full loop, including reverse scrolling and reduced motion.
6. Build one modular timber bench section and adapt it to the individual straight faces of the octagon.
7. Model the central pad, copper floor inlay, overhead skylight rim and restrained radial ceiling structure.
8. Construct the water bay, charging station, trophy return, evidence wall, experience desks and terminal alcove.
9. Place the project hierarchies and four chore bots. Check every moving part against neighbouring equipment.
10. Create separate day and night lighting arrangements with gentle daylight from the skylight and warm bay lighting after dark.
11. Consolidate repeated static geometry, unwrap the sector surfaces and assign the appropriate live materials.
12. Bake the two lighting conditions, export the room and its anchors, create the compressed variants and validate the circulation ring.

### Principal risk

The circular architecture can easily become an exhibition showroom. The room needs practical work surfaces, slight asymmetry in its contents and purposeful equipment to feel like Charan's working environment.

---

# 4. Comparison and recommendation

## 4.1 Short comparison

| Criterion | Workshop Loft | Test Hall | Circuit Courtyard |
|---|---|---|---|
| Architectural identity | Very strong | Strong | Very strong |
| Portrait overview | Good | **Excellent** | Good |
| Close-up camera reliability | Moderate | **Excellent** | Very good |
| Timeline integration | Good | **Excellent** | Excellent |
| Drive mode | Ground-floor loop | **Open test corridor** | Circular track |
| Experience and evidence | Separate upper archive | **Integrated rear gallery** | Wrapped archive |
| Night atmosphere | Warm, layered | Strong depth and contrast | Dramatic radial lighting |
| Motion comfort | Vertical transition | **Mostly straight moves** | Repeated arcs |
| Blender complexity | High | **Moderate** | Medium–high |
| Estimated phone peak | 162–195 | **152–184** | 160–191 |
| Estimated desktop peak | 229–291 | **218–277** | 226–287 |
| Principal atlases per bake | 12 | **11** | 12 |
| Estimated relative bake work | 1.25–1.55× | **1.05–1.30×** | 1.20–1.45× |

## 4.2 Recommendation — The Test Hall

The Test Hall is the best fit for this portfolio for five reasons.

### 1. The room looks like a place where Charan would test his work

A portfolio about embedded systems, wireless networks, drones and robotics benefits from a room with an actual testing floor. Nephele has somewhere to move. DeskBot has a reason to travel. The water systems have their own bench. The radio equipment has its own working environment.

The architecture helps explain the projects.

### 2. The physical journey matches the page

The visitor discovers the engineering work along the benches, follows its history down the centre, then arrives at the awards, evidence and professional experience.

```text
       EXPLORE            FOLLOW             DISCOVER

       +--------+         +--------+         +--------+
       |^ ---->v|         |   ^    |         |------->|
       |^      v|         |   |    |         |        |
       |^      v|         |   ^    |         |        |
       |^      v|         |   |    |         |        |
       |^      v|         |   ^    |         |        |
       +--------+         +--------+         +--------+

       Projects           Timeline           Archive
```

The second journey through the room feels different because its direction, scale and visual subject change.

### 3. It uses the portrait viewport effectively

The long central perspective creates a natural vertical composition. The visitor can see the entrance, robots, illuminated floor and distant gallery in a single frame.

The gallery also gives evidence and experience their own uncluttered camera positions.

### 4. It offers the most room for future additions

An extra bench module can accommodate another project. A new milestone can be inserted into the trace. A new experience station can occupy part of the gallery return.

The entire room does not need to be reorganised when the portfolio grows.

### 5. It has the most comfortable performance margin

The Test Hall relies on planar surfaces, a small number of shared materials and predictable camera directions. Its static structure should remain relatively cheap to render after merging and baking.

The estimated upper phone peak leaves 16 draw calls below the hard budget. The loft leaves five. That difference matters when a new interaction or detail is added later.

## 4.3 Details I would carry into the recommended design

Borrow two elements from the other concepts.

- **From the Workshop Loft**, take the tall industrial windows, warm timber gallery and change in atmosphere between the testing area and the archive.
- **From the Circuit Courtyard**, take the circular Nephele pad and the carefully inset copper floor route.

Keep the Test Hall's rectangular footprint and clear central lane. A mezzanine or complete circular track would compromise its principal advantages.

---

# 5. Shared production plan

These notes apply whichever concept is selected.

## 5.1 Geometry and asset organisation

Continue using the existing Blender-to-three.js pipeline.

| Asset group | Treatment |
|---|---|
| Shell and floor | Baked static geometry |
| Benches, supports and fixed decorations | Merged baked geometry |
| Nine existing project groups | Individual baked project atlases with retained moving parts |
| DeskBot exhibit | Live optimised DeskBot model |
| Four chore bots | Shadow and lighting contribution in the bake, live articulated models at matching anchors |
| Roaming DeskBots | Live models with inexpensive contact shadows |
| Nephele drive components | Preserve independent vehicle control and movable heads |
| Glass and water | Live transparent materials |
| Timeline trace and active pads | Live emissive geometry over the static floor |
| Trophy shelf | Baked |
| Trophy models | Live selectable assets with shared metal materials |
| Evidence board | Baked |
| Evidence faces and animated wires | Live, loaded near the chapter |
| Workstation carcasses | Baked |
| Drawers, active screens and LEDs | Separate live components |
| Contact terminal | Baked housing with a live or HTML-synchronised display |

A moving object must not leave a conspicuous permanent shadow behind when the visitor drives it away. Check the Nephele resting positions in particular.

## 5.2 Camera metadata

The current `lab.json` contains nine project entries, four chore-bot poses and a small set of authored cameras. The new room should expand that metadata so the important framing decisions travel with the Blender model.

Author the following in Blender.

- One desktop and one portrait overview.
- One desktop and one portrait camera per project.
- Dedicated animation framing for Bird's AI and other exhibits with significant movement.
- Timeline start, intermediate and finish camera guides.
- Four trophy centres and the shelf camera path.
- Eight evidence-card centres with clear viewing normals.
- Four workstation cameras, including drawer-open bounds.
- Contact terminal camera.
- Vehicle spawn points, parking poses and navigation boundaries.
- Chore-bot positions, arm poses, head angles and facing directions.

Keep the existing coordinate conversion into three.js space. Recalculate the project bounds after placement and normalise each axis before using the boxes for navigation or collision checks.

## 5.3 Bake and compression targets

The current `bake.py` defaults provide a sensible starting point.

| Parameter | Existing baseline | Proposed v11 starting point |
|---|---|---|
| Cycles bake samples | 256 | 256 |
| Room atlas | 6144² | 6144² |
| Furniture atlas | 8192² | 8192² |
| Project atlas | 2048² each | 2048² each |
| Additional architectural atlas | None | 4096² where required |
| Large-atlas denoising | Room and furniture | Extend to any additional architectural atlas |
| Phone | Half-resolution ETC1S KTX2 | Retain |
| Phone full | Full-resolution ETC1S KTX2 | Retain |
| Desktop | Existing desktop export path | Retain and inspect actual texture residency |
| Dark mode | Alternate night GLB | Same geometry and anchor layout |

The six inspected existing GLBs range from approximately 3.8 MB to 10 MB. Use the following provisional transfer targets for v11.

| Variant | Proposed target |
|---|---:|
| Desktop day | 5–7 MB |
| Desktop night | 5–7 MB |
| Standard phone day | 4–6 MB |
| Standard phone night | 4–6 MB |
| Full-resolution phone day | 10–14 MB |
| Full-resolution phone night | 10–14 MB |

These are planning targets. Additional furniture, texture detail and UV packing will determine the final compressed sizes.

Load only the required lighting variant initially. Avoid retaining complete day and night texture sets in GPU memory after a theme change.

## 5.4 Performance interpretation

The draw-call tables are engineering estimates for a busy visible frame. They include allowances for runtime objects beyond the static GLB.

They assume the following production decisions.

- Consolidate static objects by atlas and material.
- Preserve the current approximately ten-draw articulated DeskBot representation.
- Use one roaming bot on narrow phones and four on desktop.
- Only show the enlarged timeline bot during its relevant chapter.
- Load or activate trophy, evidence and workstation content near the corresponding chapter.
- Combine repeated floor pads, LEDs and small fixtures wherever practical.
- Avoid additional full-scene rendering passes for decorative effects.
- Use baked illumination and inexpensive local effects.
- Keep everything within the existing single WebGL canvas.

Measure actual renderer calls, triangles, texture memory and frame delivery after the first working greybox. Draw-call counts alone do not guarantee good performance on mobile GPUs.

## 5.5 Approval and verification milestones

| Milestone | Output | Acceptance condition |
|---|---|---|
| 1. Concept selection | Daylight concept images | The chosen room reads as an engineering workshop and has a clear identity. |
| 2. Dimensioned greybox | Blender shell and exhibit proxies | Every project, desk and route fits at the intended scale. |
| 3. Portrait camera sheet | 390 × 844 clay renders with HTML masks | Every principal subject remains visible above its card. |
| 4. Navigation proof | Camera path and vehicle boundaries | No camera crosses a wall, lamp, shelf or moving vehicle. |
| 5. Material and lighting study | One day and one night overview | Both conditions retain clear silhouettes and a consistent material language. |
| 6. Detailed modelling | Finished static room and exhibit placement | Equipment and furniture feel practical and proportionate. |
| 7. Interaction proof | Chore bots, roamers, driving and drawers | The Mix remains intact and all animated objects have clearance. |
| 8. Bake and compression | Day/night GLBs and metadata | Texture detail survives the standard phone compression tier. |
| 9. Chapter verification | Desktop, phone and tablet captures | All chapter stops, deep links, interactions and themes work. |
| 10. Performance and accessibility | Renderer measurements and accessible fallback review | At most 200 phone calls and 360 desktop calls, with readable Lite and reduced-motion versions. |

The most valuable early deliverable is the **portrait greybox camera sheet**. Approve that before spending time on detailed materials, decorations or final bakes.

---

# 6. Image-generation prompts

Use the attached existing lab images as visual references for the material quality, equipment scale, robot shapes, light softness and overall atmosphere.

The prompts describe new architecture. Each daylight render should show the complete room as an isolated architectural cutaway, making the three proposals directly comparable.

## PROMPT 1: The Workshop Loft — daylight isometric cutaway

```text
Create a beautiful isometric three-quarter architectural cutaway render of a two-level Scandinavian robotics and embedded engineering workshop, 8.4 metres wide, 7.2 metres deep, 5.2 metres high. View from the open southwest corner, slightly elevated, showing the complete room. A shallow timber mezzanine spans the rear third, with slender charcoal steel supports, an open staircase on the right, four miniature engineering workstations, a cork evidence wall, four small metallic project trophies and a quiet computer terminal. Below, arrange pale birch electronics benches, a quadcopter, miniature UAV swarm, radio test equipment, circuit boards and two transparent water-testing tanks. Place a tall white service robot and a black cylindrical robot together on a low central platform. A thin copper PCB trace with round pads curves around them. Add tiny white tracked robots performing chores. Soft daylight through tall left windows, light grey concrete, warm wood, restrained blue storage boxes, muted terracotta details. Match a carefully crafted Blender Cycles miniature workshop diorama, realistic proportions, subtle bevels and soft contact shadows. Neutral background, no people, no interface, no text except tiny equipment labels.
```

## PROMPT 2: The Test Hall — daylight isometric cutaway

```text
Render a complete architectural miniature of a Scandinavian engineering test hall as an isometric three-quarter cutaway, viewed from above the open front-left corner. The room is 8.8 metres wide and 10.8 metres deep, with a long clear central robotics testing lane. Tall industrial windows illuminate the left side. Arrange separate pale birch workbenches along both long walls. On the left show a quadcopter, a recessed pad with one tall white service robot and one black cylindrical robot, a miniature UAV formation, a microwave filter fixture and 5G radio equipment. On the right show embedded circuit boards, two small watercraft tanks, a smart speaker demonstration and a tracked robot repair bench. Inset a narrow copper PCB trace with gentle angular bends and circular milestone pads along the central floor. At the far end create a warm timber gallery with four trophies, a cork evidence board, four workstations with drawers and a terminal. Include tiny white working robots. Soft daylight, warm wood, light grey concrete, charcoal frames, small blue accents, realistic Blender Cycles materials and soft shadows. Show the entire footprint against neutral grey. No people, UI or text except tiny labels.
```

## PROMPT 3: The Circuit Courtyard — daylight isometric cutaway

```text
Create an elevated isometric three-quarter cutaway of a distinctive octagonal Scandinavian robotics laboratory, 10.4 metres across, with the front walls removed to show the complete interior. Centre the composition on a circular muted terracotta testing pad occupied by a tall white service robot and a black cylindrical companion robot. Surround the pad with an inset circular copper circuit trace, occasional angular PCB turns and round copper milestone contacts. Eight architectural bays radiate outward, furnished with practical pale birch workbenches, charcoal supports, blue storage boxes and light grey plaster. Show a quadcopter, a miniature UAV formation, radio antennas, a filter fixture, development boards, two small watercraft testing tanks, a smart speaker and a tracked robot charging station. The rear sector contains a trophy ledge, pinned engineering papers, four individual workstations and a terminal. Tiny tracked white robots work around the room. Indicate a circular skylight through soft overhead daylight and subtle radial shadows. Carefully modelled Blender Cycles diorama aesthetic, realistic engineering equipment, warm wood grain, gentle bevels, restrained colours. Neutral background, no people, no floating graphics, no text except tiny labels.
```

## PROMPT 4: The Test Hall — top-down architectural floor plan

```text
Produce a precise orthographic top-down architectural floor-plan illustration of a warm Scandinavian engineering workshop, 8.8 metres wide by 10.8 metres deep, north at the top and the open entrance at the bottom. Use a portrait sheet with generous margins, fine charcoal architectural linework, softly rendered birch furniture, pale grey floor and understated blue equipment details. Preserve a clear 3.2-metre central corridor. Draw a thin copper PCB test route with angular bends and circular milestone pads progressing from the southern entrance to the northern gallery. Along the west wall, from bottom to top, place a drone bench, a two-robot testing pad, a UAV swarm, a microwave filter bench and radio equipment. Along the east wall, from top to bottom, place a development board, two water tanks, a smart speaker and a tracked robot station. Reserve the northern 2.4 metres for trophies, a cork evidence wall, four workstations and a corner terminal. Include realistic furniture depths, door-free circulation and subtle contact shadows. Show outer dimension lines and tiny equipment labels only. No perspective, people, title block or decorative infographic elements.
```

## PROMPT 5: The Test Hall — night bake

```text
Create a nighttime Blender Cycles architectural diorama of a Scandinavian embedded engineering test hall, viewed from an elevated three-quarter angle through the open front-left corner. Show the entire rectangular workshop, 8.8 metres wide and 10.8 metres deep. High windows on the left reveal a deep navy evening sky. Warm pendant lamps and individual task lights form overlapping pools of amber light on pale birch workbenches and light grey concrete. A narrow electric-blue PCB trace glows gently along the central robotics lane, bending between circular copper contacts. A small white tracked robot follows the illuminated route. On the left, a tall white service robot and black cylindrical robot wait beside drone and radio benches. On the right, water tanks catch subtle reflections beside circuit boards and a repair station. At the far end, warm shelf lighting reveals metallic trophies, pinned papers, four workstations and a softly glowing terminal. Small green and blue equipment LEDs provide restrained detail. Preserve realistic dark shadows, visible floor texture and readable architecture. Match an intimate working laboratory photographed at night. No excessive bloom, purple neon, science-fiction clutter, people or text except tiny labels.
```

---

## Final design direction

**Build the Test Hall first as a dimensioned greybox.** Start with the central lane, the pair of Nephele robots, the opposing project benches and the rear gallery. Establish the camera journey at 390 × 844 before committing to detailed modelling.

The defining image of v11 should be the view from the entrance, looking down a real robotics testing floor towards a warmly lit collection of everything Charan has built and achieved. At night, a little DeskBot should be travelling along the blue circuit trace, giving the room a sense of life even when the visitor is standing still.

---

*Delivery note — The requested `-o` destination was not included in the visible request, and this session has read-only filesystem access. The complete Markdown document is therefore provided above. No repository files, Blender scenes or application code were changed. All proposed dimensions, performance figures and bake workloads are planning estimates awaiting greybox and runtime verification.*