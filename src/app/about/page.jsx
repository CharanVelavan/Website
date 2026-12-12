import Contact from "./Contact";
import Reveals from "./Reveals";
import Internships from "./Internships";
import Achievements from "./Achievements";
import Projects from "./Projects";
import Image from "next/image";
import LabBar from "@/components/LabBar";
import profile from "@/content/profile.json";

const { person, logos } = profile;
const title = "About Charan Velavan";
const description = "Embedded R&D at Grundfos and communication systems at SSN. Explore Charan’s robotics, edge AI and 5G projects, published papers, awards and internships.";
export const metadata = {
  title: { absolute: title }, description, alternates: { canonical: "/about" },
  openGraph: { type: "profile", title, description, url: "/about", images: ["/img/photo.webp"] },
  twitter: { card: "summary", title, description, images: ["/img/photo.webp"] },
};

function LogoGroup({ group, label }) {
  return (
    <div>
      <h2 className="mb-3 text-sm! text-(--sub)">{label}</h2>
      <ul className="flex flex-wrap items-center gap-3">
        {logos.filter((logo) => logo.group === group).map(({ href, name, file, tip, scale, mono }) => (
          <li key={name}>
            <a href={href} aria-label={`${name} · ${tip}`} title={tip}
              className="flex h-16 w-24 items-center justify-center rounded-xl border border-(--line) bg-white hover:border-(--acc) sm:w-28">
              <Image src={`/img/${mono ? file.replace(/\.png$/, '-black.png') : file}`} alt={name} width={82} height={36} unoptimized
                style={{ scale }} className="h-9 w-20 object-contain" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function About() {
  return (
    <section id="about" className="pt-9 md:pt-16">
      <div className="grid items-center gap-8 md:grid-cols-[1fr_30%] md:gap-16">
        <div>
          <p className="mb-5 text-sm font-semibold text-(--acc)">{person.jobTitle} · {person.location}</p>
          <h1 className="text-[clamp(42px,5vw,76px)]!">Meet <span className="text-(--acc)">{person.name}.</span></h1>
          <p className="mt-6 max-w-[29ch] text-[clamp(24px,2.25vw,34px)] leading-tight tracking-tight">
            I build the whole system, from the board to the 5G link.
          </p>
          <p className="mt-5 max-w-[56ch] text-(--sub)">
            I’m studying for an M.E. in Communication Systems at SSN College of Engineering.
            At Grundfos, I build firmware that tracks CPU usage, memory and temperature,
            and test hardware displays with Python and OpenCV.
          </p>
        </div>
        <Image src="/img/photo.webp" alt={person.name} width={480} height={600} preload unoptimized
          className="row-start-1 aspect-[4/5] w-36 rounded-3xl object-cover object-top md:col-start-2 md:w-full" />
      </div>
      <div className="mt-12 flex flex-wrap gap-x-16 gap-y-6">
        <LogoGroup group="worked" label="Worked at" />
        <LogoGroup group="recognised" label="Recognised by" />
      </div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <>
      <LabBar>
        <nav aria-label="On this page" className="hidden gap-6 lg:flex">
          {["About", "Projects", "Internships", "Achievements", "Papers", "Contact"].map((label) =>
            <a className="py-3" key={label} href={`#${label.toLowerCase()}`}>{label}</a>)}
        </nav>
      </LabBar>
      <main className="about-page mx-auto max-w-[1184px] px-5 md:px-8">
        <About />
        <Projects />
        <Internships />
        <Achievements />
        <Contact person={person} />
        <Reveals />
      </main>
    </>
  );
}
