"use client";

import { useState } from "react";

export default function Contact({ person }) {
  const [status, setStatus] = useState("");

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(person.email);
      setStatus("Email copied");
    } catch {
      setStatus("Select the address above to copy it.");
    }
  }

  return (
    <section id="contact" className="border-t border-(--line) py-20 md:py-32" data-reveal>
      <h2 className="text-[clamp(40px,5vw,72px)]!">Let’s build <span className="text-(--acc)">together.</span></h2>
      <p className="mt-5 text-(--sub)">Open to embedded, firmware and wireless engineering roles.</p>
      <a href={`mailto:${person.email}`} className="mt-6 inline-block text-xl font-semibold">{person.email}</a>
      <div className="mt-5 flex flex-wrap items-center gap-3 text-sm font-semibold">
        <button type="button" onClick={copyEmail} className="rounded-full bg-(--acc) px-5 py-3 text-(--ai) hover:underline">Copy email</button>
        <a href="/resume.pdf" target="_blank" rel="noopener" className="rounded-full bg-(--tile) px-5 py-3">Download CV ↗</a>
        <a href={person.linkedin} className="p-3">LinkedIn ↗</a>
        <a href={person.github} className="p-3">GitHub ↗</a>
        <a href="#projects" className="p-3 md:ml-auto">Back to the grid ↑</a>
      </div>
      <p className="mt-2 min-h-5 text-sm text-(--sub)" role="status">{status}</p>
    </section>
  );
}
