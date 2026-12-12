import { projects } from "./projects.js";
import slugs from "../content/lab-cases.json" with { type: "json" };

// The three newer cases follow the legacy detail schema. Source: cases.js
// (ss, sa, p10) and the DeskBot bill of materials in src/content.
const additions = [
  {
    slug: "5g-sewer-skimmer",
    title: "5G Sewer Skimmer",
    summary: "A catamaran designed to skim floating waste and inspect covered sewers remotely. I modelled the robot for the SSN 5G Sewer Intelligence team.",
    tags: ["Fusion 360", "Blender", "5G", "Raspberry Pi 5", "STM32G474"],
    metrics: { enabled: true, results: [
      { value: "2,768 mm", label: "Hull length" },
      { value: "1,310 mm", label: "Beam" },
      { value: "36", label: "Parametric CAD bodies" },
    ] },
    media: {
      enabled: true,
      video: { src: "/media/ss-clip.mp4", caption: "Blender simulation of the CAD design" },
      images: [
        { src: "/img/ss-main.webp", caption: "Intake ramp and bow gantry" },
        { src: "/img/ss-cad.webp", caption: "Fusion 360 assembly" },
        { src: "/img/ss-interior.webp", caption: "Inside the box sewer" },
        { src: "/img/ss-section.webp", caption: "Section through the sewer, manhole and 5G relay" },
      ],
    },
    role: { enabled: true, position: "Mechanical design and simulation", responsibilities: [
      "I modelled the assembly in Fusion 360, then rebuilt it to the same dimensions in Blender to animate the inspection run.",
    ] },
    companies: { enabled: true, list: [{ name: "SSN College of Engineering", logo: "/img/lg-ssn.png" }] },
    details: {
      problem: "Inspecting a covered sewer can expose workers to hydrogen sulphide and methane. The design had to fit a 2.4 m channel, collect debris and send video back to the surface.",
      approach: [
        "Twin ducted thrusters steer the hulls independently. A grated intake at 31° lifts debris into a basket while water drains through.",
        "The bow carries inspection cameras and lighting. Sonar profiles the silt below, and a louvre protects the gas sensor from spray.",
        "A relay at the manhole would forward video to an edge server. The estimated uplink for 720p video at 15 fps is about 2 Mbps.",
      ],
      outcome: "The dimensioned CAD model and animation are complete. The hull still needs to be built and tested on water. The 5G figures are calculations and sensor calibration is pending.",
    },
  },
  {
    slug: "solar-sailor",
    title: "Solar Sailor",
    summary: "An Alexa skill I built for my home. Ask a question, hear the OpenAI model’s answer and follow up without repeating the wake word.",
    tags: ["Alexa Skills Kit", "TypeScript", "Cloudflare Workers", "SQLite", "Vitest"],
    images: ["/img/sa-main.webp"],
    metrics: { enabled: true, results: [
      { value: "$2", label: "Monthly spending cap" },
      { value: "7 s", label: "Request deadline" },
      { value: "202", label: "Vitest tests" },
    ] },
    role: { enabled: true, position: "Personal project", responsibilities: [
      "I built the Alexa skill, the Worker, the budget ledger and the test suite.",
      "I also experimented with scheduling lights and air conditioning through Tuya and Alexa.",
    ] },
    details: {
      problem: "I wanted spoken answers and follow-up questions at home while keeping paid model calls within a fixed monthly budget.",
      approach: [
        "Alexa sends a signed request to a Cloudflare Worker. The Worker checks the signature, certificate chain, skill and owner, then rejects repeated or late requests.",
        "Before calling the model, the Worker reserves the maximum cost in SQLite. It records amounts in microdollars and settles the actual cost when the answer arrives.",
        "Alexa speaks the reply and keeps the session open for the next question.",
      ],
      outcome: "Paid calls stop when the monthly budget runs out. Tests cover request verification, account ownership, spending, model replies and smart-home scheduling.",
    },
  },
  {
    slug: "deskbot",
    title: "DeskBot T1",
    summary: "A tracked desk robot with a movable neck, two round LCD eyes and a chest display. I designed the assembly and built the simulator.",
    tags: ["CAD", "Simulation", "Raspberry Pi 5", "ESP32", "GC9A01"],
    images: ["/img/deskbot.webp"],
    links: { demo: "/deskbot/viewer.html", customButtonText: "Open the full viewer" },
    role: { enabled: true, position: "Personal project", responsibilities: [
      "I designed the tracked assembly and made a simulator to explore how the parts fit and move together.",
    ] },
    details: {
      problem: "The robot needs to move on a desk and express where it is looking through its neck and eyes.",
      approach: [
        "Two geared motors drive separate tracks. The head assembly provides pan and tilt, with a round 1.28-inch display for each eye.",
        "The design pairs a Raspberry Pi 5 for vision, voice and the interface with an ESP32 for motion and the eyes. A 4-inch display sits in the chest.",
        "The simulator lets me inspect the assembly and try the controls before building the hardware.",
      ],
      outcome: "The design and simulation are complete. The first physical prototype is the next step, and the parts budget is still an estimate.",
    },
  },
];

export const projectDetails = slugs.map((slug) => {
  const project = projects.find((p) => p.slug === slug) || additions.find((p) => p.slug === slug);
  if (!project) throw new Error(`Missing project details for ${slug}`);
  return { ...project, href: `/projects/${slug}/details` };
});
