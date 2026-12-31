// Changes the theme with the chosen transition, a circle by default (public/theme/transitions.js, loaded by SiteShell).
// change must update the DOM synchronously.
export function revealTheme(button, dark, change) {
  if (window.ThemeFX) window.ThemeFX.play(button, dark, change);
  else change(); // the script has not loaded yet
}
