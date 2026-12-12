// React Bits BlurText (JS + Tailwind), Copyright (c) 2026 David Haz.
// MIT + Commons Clause License Condition v1.0. See LICENSE.md.
// https://github.com/DavidHDev/react-bits/blob/main/src/tailwind/TextAnimations/BlurText/BlurText.jsx
// Word-only adaptation. The CSS view timeline drives the three blur steps
// and stagger so reversing a scroll reverses the reveal as well.
export default function BlurText({ text, blur = 8, distance = 24 }) {
  const words = text.split(" ");
  return (
    <span className="blur-text block" style={{ "--blur": `${blur}px`, "--distance": `${distance}px` }}>
      <span className="sr-only select-none">{text}</span>
      {words.map((word, index) => (
        <span
          key={index}
          aria-hidden="true"
          className="inline-block"
          style={{ "--delay": `${index * 24}px` }}
        >
          {word}{index < words.length - 1 && "\u00a0"}
        </span>
      ))}
    </span>
  );
}
