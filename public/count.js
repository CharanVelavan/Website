// Cookie-free page-visit counting with Vercel Web Analytics, on / and /about only. Automatic tracking is off because the
// lab changes its address as you move through it: one load is one visit. Local and preview copies are not counted.
if (location.hostname === 'www.charanvelavan.com') {
  window.va = window.va || function (...args) { (window.vaq = window.vaq || []).push(args); };
  window.va('pageview', { path: location.pathname });
  const script = document.createElement('script');
  script.src = '/_vercel/insights/script.js';
  script.defer = true;
  script.dataset.disableAutoTrack = '1';
  document.head.appendChild(script);
}
