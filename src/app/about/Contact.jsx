"use client";

import { useState } from "react";
import { ArrowUp, ArrowUpRight, Copy, Check, Download } from "lucide-react";
import BlurText from "@/components/reactbits/BlurText";
import AsciiChip from "./AsciiChip";
import "./contact.css";

// Move the visual inside a stationary hit target.
function attract(event) {
  if (event.pointerType !== "mouse" || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  const target = event.currentTarget;
  const rect = target.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  target.style.setProperty("--pull", `${18 * x}px ${12 * y}px`);
}

function release(event) {
  event.currentTarget.style.removeProperty("--pull");
}

const magnet = { onPointerMove: attract, onPointerLeave: release, onPointerCancel: release };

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
        <AsciiChip />
        <h2><BlurText text="Let’s build together." /></h2>
        <p>Open to embedded, firmware and wireless engineering roles.</p>
        <a href={`mailto:${person.email}`}>{person.email} <ArrowUpRight aria-hidden /></a>
        <div className="bio-actions">
          <button type="button" onClick={copyEmail} {...magnet}>
            <span className="bio-primary">
              {status === "Email copied" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} Copy email
            </span>
          </button>
          <a href="/resume.pdf" target="_blank" rel="noopener" {...magnet}>
            <span>Download CV <Download size={18} aria-hidden /></span>
          </a>
        </div>
        <small role="status">{status}</small>
      </div>
      <footer>
        <a href={person.linkedin}>LinkedIn <ArrowUpRight size={18} aria-hidden /></a>
        <a href={person.github}>GitHub <ArrowUpRight size={18} aria-hidden /></a>
        <a href="#projects">Back to projects <ArrowUp size={18} aria-hidden /></a>
      </footer>
    </section>
  );
}
