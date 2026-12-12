// React Bits ScrollReveal, Copyright (c) 2026 David Haz.
// MIT + Commons Clause License Condition v1.0. See LICENSE.md.
// https://github.com/DavidHDev/react-bits/blob/main/src/tailwind/TextAnimations/ScrollReveal/ScrollReveal.jsx
// Word-only version. The parent owns the CSS view timeline, so the words
// can be rendered on the server without mounting a second scroll controller.
export default function ScrollReveal({ children }) {
  const parts = children.split(/(\s+)/);
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {parts.map((word, index) => word.trim() === "" ? word : (
          <span className="inline-block" data-word key={index}
            style={{ "--word-at": `${Math.round(index / parts.length * 24)}%` }}>
            {word}
          </span>
        ))}
      </span>
    </>
  );
}
