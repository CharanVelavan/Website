import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "About",
  description: "Charan Velavan’s background in embedded systems, edge AI, and wireless engineering.",
  alternates: { canonical: "/about" },
};

const textLink = "inline-flex min-h-11 items-center font-semibold underline decoration-current/40 underline-offset-4 hover:decoration-current";

export default function AboutPage() {
  return (
    <main className="pb-tab-safe mx-auto max-w-5xl px-5 pt-24 sm:px-8 sm:pt-32">
      <Link href="/" className={textLink}>← Back to the lab</Link>

      <header className="mt-5 grid items-center gap-6 border-b border-current/15 pb-8 sm:grid-cols-[1fr_13rem] sm:gap-10 sm:pb-12">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">About Charan</h1>
          <p className="mt-3 font-mono text-sm font-medium text-gray-600 dark:text-gray-300">Embedded &amp; Firmware Engineer · Chennai</p>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-700 dark:text-gray-300">
            I studied electronics and communication engineering before focusing on communication systems at SSN. I build systems that connect hardware, on-device intelligence, and wireless networks, then test how they perform in the field.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-6">
            <Link href="/resume" className={textLink}>View résumé</Link>
            <a href="mailto:Charanvelavan12@gmail.com" className={textLink}>Email me</a>
          </div>
        </div>
        <Image
          src="/profile.jpg"
          alt="Portrait of Charan Velavan"
          width={413}
          height={531}
          sizes="(min-width: 640px) 208px, 144px"
          className="h-auto w-36 rounded-lg sm:w-52"
        />
      </header>

      <section aria-labelledby="background" className="mt-8 sm:mt-10">
        <h2 id="background" className="text-2xl font-semibold tracking-tight sm:text-3xl">What shaped my work</h2>
        <div className="mt-4 divide-y divide-current/15">
          <article className="grid gap-1 py-5 sm:grid-cols-[9rem_1fr] sm:gap-6">
            <p className="font-mono text-sm text-gray-600 dark:text-gray-300">2023–2024</p>
            <div>
              <h3 className="text-xl font-semibold">Taking edge AI into the field</h3>
              <p className="mt-2 max-w-xl leading-relaxed text-gray-700 dark:text-gray-300">
                On Bird’s AI, I helped build a search-and-rescue drone that detects people onboard and streams video over 5G. We tested it in simulated disaster conditions, and the work became an IEEE conference paper.
              </p>
              <div className="mt-1 flex flex-wrap gap-x-6">
                <Link href="/#/projects/Birds-AI" className={textLink}>Explore Bird’s AI</Link>
                <a href="/papers/5G_and_Edge_Computing_Enabled_Search_and_Rescue_Drones.pdf" className={textLink}>Read the paper (PDF)</a>
              </div>
            </div>
          </article>
          <article className="grid gap-1 py-5 sm:grid-cols-[9rem_1fr] sm:gap-6">
            <p className="font-mono text-sm text-gray-600 dark:text-gray-300">Robotics</p>
            <div>
              <h3 className="text-xl font-semibold">Building robots for live events</h3>
              <p className="mt-2 max-w-xl leading-relaxed text-gray-700 dark:text-gray-300">
                I led several iterations of Nephele, a community robot that combined face recognition and voice assistance. The fleet worked on live conference floors, where visitors could talk to the robots and organizers could track attendance.
              </p>
              <Link href="/#/projects/nephele-community-robot" className={textLink}>Explore Nephele</Link>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}
