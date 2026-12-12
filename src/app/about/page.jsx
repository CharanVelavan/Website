import Image from "next/image";
import { ArrowDown, ArrowUpRight, MapPin } from "lucide-react";
import profile from "@/content/profile.json";
import Navigation from "./Navigation";
import DeskBot from "./DeskBot";
import Projects from "./Projects";
import Internships from "./Internships";
import Achievements from "./Achievements";
import Contact from "./Contact";
import "./about.css";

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
      <h2>{label}</h2>
      <ul>
        {logos.filter((logo) => logo.group === group).map(({ href, name, file, tip, scale, mono }) => (
          <li key={name}>
            <a href={href} aria-label={`${name} · ${tip}`} title={tip}>
              <Image src={`/img/${mono ? file.replace(/\.png$/, "-black.png") : file}`} alt={name}
                fill unoptimized style={{ scale, objectFit: "contain" }} />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function About() {
  const [first, last] = person.name.split(" ");
  return (
    <section id="about" tabIndex={-1}>
      <div className="bio-story">
        <div className="bio-intro">
          <div className="bio-identity">
            <Image src="/img/photo.webp" alt={person.name} width={58} height={58} preload unoptimized />
            <div>
              <strong>{person.jobTitle}</strong>
              <span><MapPin size={14} aria-hidden /> {person.location}</span>
            </div>
          </div>
          <h1><span><span>{first}</span></span>{" "}<span><span>{last}<b>.</b></span></span></h1>
          <p>I build the whole system, from the board to the 5G link.</p>
          <div className="bio-actions">
            <a className="bio-primary" href="#projects">Explore projects <ArrowDown size={18} /></a>
            <a href="#contact">Get in touch <ArrowUpRight size={18} /></a>
          </div>
        </div>
        <DeskBot />
        <div className="bio-now">
          <h2><span aria-hidden /> Right now</h2>
          <p>At <a href="#xp-grundfos">Grundfos</a>, I build firmware that tracks CPU usage, memory and temperature. I also test hardware displays with Python and OpenCV.</p>
          <p>I’m studying for an M.E. in Communication Systems at SSN College of Engineering.</p>
        </div>
      </div>
      <div className="bio-logos">
        <LogoGroup group="worked" label="Worked at" />
        <LogoGroup group="recognised" label="Recognised by" />
      </div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <div className="bio">
      <Navigation />
      <main className="bio-width">
        <About />
        <Projects />
        <Internships />
        <Achievements />
        <Contact person={person} />
      </main>
    </div>
  );
}
