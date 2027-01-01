
// A single Scout follows the portrait into Selected work. Lite keeps him in the intro.
function setupScout() {
  const scout = document.getElementById('scout');
  const button = scout.querySelector('button');
  const speech = document.getElementById('scout-speech');
  const home = scout.parentElement, dock = document.querySelector('.scout-dock');
  const remarks = [
    'He built me. I’m proof.', 'I was his weekend project.', 'These legs were optional.',
    'He calls this a hobby.', 'I’ve seen his GitHub.', 'He’s still debugging me.',
    'Built different. Literally.', 'Confidence level: 100%', 'I survived 14 revisions.',
    'Still awake. Both of us.', 'Trust me, I’m hardware.', 'Can confirm. He built me.'
  ];
  let greeting, quiet, idle, look, hop, frame, visible = false;

  function say(text, duration = 3600) {
    clearTimeout(quiet);
    speech.textContent = text;
    if (!reduced) scout.classList.add('nodding');
    quiet = setTimeout(() => { speech.textContent = ''; }, duration);
  }
  scout.addEventListener('animationend', e => {
    if (e.animationName === 'nod') scout.classList.remove('nodding');
  });

  function greet() {
    if (!visible || scrollY || scout.parentElement !== home || location.pathname.startsWith('/projects/')) return;
    try {
      if (sessionStorage.getItem('scout-greeted')) return;
      sessionStorage.setItem('scout-greeted', 'yes');
    } catch { /* Storage is optional. */ }
    say(store.get('scout-visited') ? 'You’re back!' : 'Can confirm. He built me.');
    store.set('scout-visited', 'yes');
  }

  function wake() {
    if (!visible || reduced || LITE) return;
    if (scout.classList.contains('charging')) {
      scout.classList.remove('charging');
      speech.textContent = '';
    }
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (!document.body.classList.contains('lab-ready')) { wake(); return; } // he doesn't doze off while the lab is loading
      scout.classList.add('charging');
      speech.textContent = 'Zzz… charging ⚡';
    }, 18000);
  }

  function lookAround() {
    const x = Math.floor(Math.random() * 3) - 1;
    scout.style.setProperty('--look-x', x + 'px');
    scout.style.setProperty('--look-y', '0px');
    look = setTimeout(lookAround, 3600);
  }

  function follow(e) {
    wake();
    if (frame || e.pointerType === 'touch') return;
    clearTimeout(look);
    frame = requestAnimationFrame(() => {
      frame = 0;
      const r = button.getBoundingClientRect();
      const direction = delta => Math.abs(delta) < 30 ? 0 : Math.sign(delta);
      scout.style.setProperty('--look-x', direction(e.clientX - r.left - r.width / 2) + 'px');
      scout.style.setProperty('--look-y', direction(e.clientY - r.top - r.height / 2) + 'px');
      look = setTimeout(lookAround, 3000);
    });
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    clearTimeout(idle);
    clearTimeout(look);
    clearTimeout(greeting);
    if (visible && !location.hash && !scrollY && scout.parentElement === home) {
      greeting = setTimeout(greet, reduced || LITE ? 0 : 1250);
    }
    if (reduced || LITE) return;
    if (visible) {
      wake();
      look = setTimeout(lookAround, 2700);
      addEventListener('pointermove', follow);
      addEventListener('keydown', wake);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      removeEventListener('pointermove', follow);
      removeEventListener('keydown', wake);
    }
  });
  observer.observe(button);

  function engage() {
    if (scout.parentElement === home) document.body.classList.remove('playing');
    wake();
  }
  button.addEventListener('focus', engage);
  button.addEventListener('click', () => {
    engage();
    clearTimeout(greeting);
    const options = remarks.filter(line => line !== speech.textContent);
    say(options[Math.floor(Math.random() * options.length)]);
  });

  return function dockScout(inWork) {
    const target = inWork ? dock : home;
    if (scout.parentElement === target) return;
    clearTimeout(greeting);
    speech.textContent = '';
    hop?.cancel();
    const from = button.getBoundingClientRect();
    target.append(scout);
    if (!inWork) return;
    const to = button.getBoundingClientRect();
    const x = from.left - to.left, y = from.top - to.top;
    hop = scout.animate([
      { transform: `translate(${x}px, ${y}px)` },
      { transform: `translate(${x * .45}px, ${Math.min(y, 0) - 52}px)` },
      { transform: 'translate(0, 0)' }
    ], { duration: 480, easing: 'ease-out' });
  };
}
const dockScout = setupScout();
