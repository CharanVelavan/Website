import "./about.css";
import Image from "next/image";
import { ArrowDown, ArrowUpRight, MapPin } from "lucide-react";
import profile from "@/content/profile.json";
import ScrollReveal from "@/components/reactbits/ScrollReveal";
import Navigation from "./Navigation";
import DeskBot from "./DeskBot";
import Projects from "./Projects";
import Internships, { LogoStrip } from "./Internships";
import Achievements from "./Achievements";
import Contact from "./Contact";

const { person } = profile;
const currentJob = profile.experience.find((job) => job.current);
const title = "About Charan Velavan";
const description = "Embedded R&D at Grundfos and communication systems at SSN. Explore Charan’s robotics, edge AI and 5G projects, published papers, awards and internships.";
export const metadata = {
  title: { absolute: title }, description, alternates: { canonical: "/about" },
  openGraph: { type: "profile", title, description, url: "/about", images: ["/img/photo.webp"] },
  twitter: { card: "summary", title, description, images: ["/img/photo.webp"] },
};

function About() {
  const [first, last] = person.name.split(" ");
  return (
    <section id="about" tabIndex={-1}>
      <div className="bio-story">
        <div className="bio-intro">
          <div className="bio-identity">
            <Image src="/img/photo.webp" alt={person.name} width={58} height={58} preload unoptimized />
            <div>
              <strong>{person.jobTitle}{currentJob && <> at {currentJob.company}</>}</strong>
              <span><MapPin size={14} aria-hidden /> {person.location}</span>
            </div>
          </div>
          <h1 aria-label={person.name}>
            <span aria-hidden><span>{first}</span></span>{" "}
            <span aria-hidden><span>{last}<b>.</b></span></span>
          </h1>
          <p>I build the whole system, from the board to the 5G link.</p>
          <div className="bio-actions">
            <a className="bio-primary" href="#projects">Explore projects <ArrowDown size={18} /></a>
            <a href="#contact">Get in touch <ArrowUpRight size={18} /></a>
          </div>
        </div>
        <DeskBot />
        <div className="bio-now">
          <h2><span aria-hidden /> Right now</h2>
          <p>
            At <a href="#xp-grundfos">Grundfos</a>,{" "}
            <ScrollReveal>I build firmware that tracks CPU usage, memory and temperature. I also test hardware displays with Python and OpenCV.</ScrollReveal>
          </p>
          <p>I’m studying for an M.E. in Communication Systems at SSN College of Engineering.</p>
        </div>
      </div>
      <LogoStrip />
    </section>
  );
}

export default function AboutPage() {
  return (
    <div className="bio">
      <script async src="/count.js" />
      <a className="bio-skip" href="#about">Skip to content</a>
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
