import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { projectDetails } from "@/lib/project-details";

// Short titles and cover photos follow the project grid in v7/cases.js.
const covers = {
  "Birds-AI": ["Bird’s AI", "ba-field", "A search and rescue drone that spots survivors and reports their location over 5G."],
  "nephele-community-robot": ["Nephele 2.0", "ne-pair", "An interaction robot that recognises faces and talks to visitors."],
  "ai-native-network-uav": ["300-UAV swarm network", "sw-dash", "Edge AI selects the transmission mode to save bandwidth across a swarm."],
  "thz-bandpass-filter": ["THz bandpass filter", "tz-current", "A miniature fractal resonator designed for medical imaging at 3.88 THz."],
  "5g-network-implementation": ["5G O-RAN testbed", "or-usrp", "A split radio access network and 5G core built around a USRP B210."],
  "emotion-monitoring-system": ["DEMS", "de-board", "An STM32 board runs an emotion detection model locally."],
  waterbot: ["WaterBot", "wb-build", "A solar boat that collects floating waste and checks water quality."],
  "5g-sewer-skimmer": ["5G Sewer Skimmer", "ss-main", "A simulated catamaran for cleaning and inspecting covered sewers."],
  "solar-sailor": ["Solar Sailor", "sa-main", "An Alexa skill that answers follow-up questions on a $2 monthly budget."],
  deskbot: ["DeskBot", "deskbot", "A tracked robot concept with a movable neck and two expressive LCD eyes."],
};

export default function Projects() {
  return (
    <section id="projects">
      <h2 className="mb-8">Projects <span data-count>{projectDetails.length}</span></h2>
      <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-6">
        {projectDetails.map(({ href, slug }, i) => {
          const [name, image, line] = covers[slug];
          return (
            <li key={slug} data-reveal className={i < 2 || i >= projectDetails.length - 2 ? "lg:col-span-3" : "lg:col-span-2"}>
              <Link href={href} className="group block rounded-2xl">
                <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-(--tile)">
                  <Image src={`/img/${image}.webp`} alt="" fill unoptimized
                    className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.035]" />
                </div>
                <h3 className="mt-4 flex items-center justify-between gap-3 text-[21px]">
                  {name} <ArrowUpRight size={19} className="shrink-0 text-(--acc)" aria-hidden />
                </h3>
                <p className="mt-2 text-(--sub)">{line}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
