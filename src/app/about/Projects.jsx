import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, LayoutGrid, List } from "lucide-react";
import { projectDetails } from "@/lib/project-details";

// Short titles and photos come from the case studies in v7/cases.js.
const covers = {
  "Birds-AI": ["Bird’s AI", "ba-field", "A search and rescue drone that spots survivors and reports their location over 5G."],
  "nephele-community-robot": ["Nephele 2.0", "ne-pair", "An interaction robot that recognises faces and talks to visitors."],
  "ai-native-network-uav": ["300-UAV swarm network", "sw-dash", "Edge AI selects the transmission mode to save bandwidth across a swarm."],
  "thz-bandpass-filter": ["THz bandpass filter", "tz-current", "A miniature fractal resonator designed for medical imaging at 3.88 THz."],
  "5g-network-implementation": ["5G O-RAN testbed", "or-usrp", "A split radio access network and 5G core built around a USRP B210."],
  "emotion-monitoring-system": ["DEMS", "de-board", "An STM32 board runs an emotion detection model locally."],
  waterbot: ["WaterBot", "wb-angle", "A solar boat that collects floating waste and checks water quality."],
  "5g-sewer-skimmer": ["5G Sewer Skimmer", "ss-main", "A simulated catamaran for cleaning and inspecting covered sewers."],
  "solar-sailor": ["Solar Sailor", "sa-main", "An Alexa skill that answers follow-up questions on a $2 monthly budget."],
  deskbot: ["DeskBot", "deskbot", "A tracked robot concept with a movable neck and two expressive LCD eyes."],
};

export default function Projects() {
  return (
    <section id="projects" className="bio-chapter" tabIndex={-1}>
      <header className="bio-heading">
        <h2>Projects <sup>{projectDetails.length}</sup></h2>
        <fieldset className="bio-layout">
          <legend className="sr-only">Project layout</legend>
          <label>
            <input type="radio" name="layout" value="grid" className="sr-only" defaultChecked />
            <LayoutGrid aria-hidden size={19} /> <span>Grid</span>
          </label>
          <label>
            <input type="radio" name="layout" value="list" className="sr-only" />
            <List aria-hidden size={19} /> <span>List</span>
          </label>
        </fieldset>
      </header>
      <ul className="bio-projects">
        {projectDetails.map(({ href, slug }, i) => {
          const [name, image, line] = covers[slug];
          return (
            <li key={slug}>
              <Link href={href}>
                <div className="bio-cover">
                  <Image src={`/img/${image}.webp`} alt="" fill unoptimized
                    style={{ objectPosition: image === "ne-pair" ? "50% 6%" : "center" }} />
                </div>
                <div>
                  <h3>{name}</h3>
                  <p>{line}</p>
                </div>
                <span className="bio-arrow"><ArrowUpRight size={24} aria-hidden /></span>
                <span className="bio-number" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
