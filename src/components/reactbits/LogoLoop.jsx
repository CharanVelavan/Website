"use client";

// React Bits LogoLoop (JS + Tailwind, 4ef1aec) by David Haz.
// MIT + Commons Clause License Condition v1.0, see LICENSE.md.
// Adapted for grouped in-page links, Next Image and a CSS-driven, pausable track.
import { useState } from "react";
import { Pause, Play } from "lucide-react";
import Image from "next/image";

export default function LogoLoop({ groups, ariaLabel }) {
  const [paused, setPaused] = useState(false);

  return (
    <div className="record-loop" role="region" aria-label={ariaLabel} data-paused={paused}>
      <div className="record-window">
        <div className="record-track flex select-none">
          {[0, 1].map((copyIndex) => (
            <ul className="flex items-center" key={copyIndex} aria-hidden={copyIndex > 0}>
              {groups.map(({ label, logos }) => (
                <li key={label}>
                  <span>{label}</span>
                  {logos.map(({ href, name, src, tip, scale }) => (
                    <a key={name} href={href} title={tip} aria-label={`${name} · ${tip}`}
                      tabIndex={copyIndex ? -1 : undefined}>
                      <Image src={src} alt={name} fill unoptimized draggable={false}
                        style={{ objectFit: "contain", scale }} />
                    </a>
                  ))}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <button type="button" aria-label={paused ? "Play logo loop" : "Pause logo loop"}
        onClick={() => setPaused(!paused)}>
        {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
      </button>
    </div>
  );
}
