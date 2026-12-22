// The new theme grows out of the pressed button as a circle, over a still image of the old one.
// The lab has its own copy (design/prototype/v7/settings.js); globals.css styles the snapshots.
// change must update the DOM synchronously.
export function revealTheme(button, change) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change();
    return;
  }
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const root = document.documentElement;
  const transition = document.startViewTransition(() => {
    // Without this, elements with a colour transition would still be fading inside the circle.
    root.classList.add("theme-snap");
    change();
    getComputedStyle(document.body).color;
    root.classList.remove("theme-snap");
  });
  transition.ready.then(() => root.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
    { duration: 700, easing: "cubic-bezier(.22, 1, .36, 1)", pseudoElement: "::view-transition-new(root)" },
  )).catch(() => {}); // skipped, for example by a second press: the theme has still changed
}
