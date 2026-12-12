"use client";

import { useState } from "react";
import { ArrowUp, ArrowUpRight, Copy, Check, Download } from "lucide-react";

function Signal() {
  return (
    <svg className="bio-signal" aria-hidden viewBox="0 0 600 520" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="1.25">
      {Array.from({ length: 44 }, (_, i) => (
        <path key={i} d={`M0 ${224 + i * 1.6} C 150 ${224 + i * 1.6} 132 ${38 + i * 12} 250 ${110 + i * 7} S 385 ${775 - i * 21} 488 ${274 - i * 3} Q 520 ${157 - i * 3} 600 ${240 + i * 1.4}`} />
      ))}
    </svg>
  );
}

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
    <section id="contact" className="bio-chapter" tabIndex={-1}>
      <div className="bio-invite">
        <Signal />
        <h2>Let’s build <span>together.</span></h2>
        <p>Open to embedded, firmware and wireless engineering roles.</p>
        <a href={`mailto:${person.email}`}>{person.email} <ArrowUpRight aria-hidden /></a>
        <div className="bio-actions">
          <button type="button" onClick={copyEmail} className="bio-primary">
            {status === "Email copied" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} Copy email
          </button>
          <a href="/resume.pdf" target="_blank" rel="noopener">Download CV <Download size={18} aria-hidden /></a>
        </div>
        <small role="status">{status}</small>
      </div>
      <footer>
        <a href={person.linkedin}>LinkedIn <ArrowUpRight size={18} aria-hidden /></a>
        <a href={person.github}>GitHub <ArrowUpRight size={18} aria-hidden /></a>
        <a href="#projects">Back to the grid <ArrowUp size={18} aria-hidden /></a>
      </footer>
    </section>
  );
}
