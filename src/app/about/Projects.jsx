import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Trophy } from "lucide-react";
import TiltedCard from "@/components/reactbits/TiltedCard";
import ProjectGallery from "./ProjectGallery";
import "./projects.css";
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

// Only published honours from the case-study recognition rows in v7/cases.js.
// The entire tile, including these labels, leads to the detailed project.
const honours = {
  "Birds-AI": { awards: ["Nokia 5G Ideathon ’24 winner", "SIH ’23 finalist"], paper: "IEEE ICOEI 2025" },
  "ai-native-network-uav": { awards: ["ITU Buildathon 4.0, 2nd place"] },
  "thz-bandpass-filter": { paper: "Journal of Optics · Springer" },
  "emotion-monitoring-system": { awards: ["Inventors Challenge ’23 winner"] },
  waterbot: { awards: ["Smart India Hackathon ’22 national finalist"] },
};

export default function Projects() {
  return (
    <section id="projects" className="bio-chapter" tabIndex={-1}>
      <ProjectGallery count={projectDetails.length}>
        {projectDetails.map(({ href, slug }, i) => {
          const [name, image, line] = covers[slug];
          const recognition = honours[slug];
          return (
            <li key={slug}>
              <Link href={href}>
                <TiltedCard className="project-art">
                  <Image src={`/img/${image}.webp`} alt="" fill unoptimized
                    style={{ objectPosition: image === "ne-pair" ? "50% 6%" : "center" }} />
                </TiltedCard>
                <span className="project-index" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
                <div className="project-copy">
                  <h3>{name}</h3>
                  <p>{line}</p>
                  {recognition && (
                    <div className="project-honours">
                      {recognition.awards?.map((label) => (
                        <span key={label}><Trophy size={14} aria-hidden /> {label}</span>
                      ))}
                      {recognition.paper && <span><BookOpen size={14} aria-hidden /> {recognition.paper}</span>}
                    </div>
                  )}
                </div>
                <span className="bio-arrow"><ArrowUpRight size={23} aria-hidden /></span>
              </Link>
            </li>
          );
        })}
      </ProjectGallery>
    </section>
  );
}
