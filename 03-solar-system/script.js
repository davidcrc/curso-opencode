/* Planet data: name, orbit radius (fraction of container),
   body size (px), color, orbit period (s), and special flags */
const planetData = [
  { name: 'Mercury', radius: 0.10, size: 6,  color: '#b5b5b5', period: 4 },
  { name: 'Venus',   radius: 0.16, size: 10, color: '#e8cda0', period: 6 },
  { name: 'Earth',   radius: 0.22, size: 12, color: '#4b7bec', period: 8,  moon: true },
  { name: 'Mars',    radius: 0.28, size: 9,  color: '#e74c3c', period: 10 },
  { name: 'Jupiter', radius: 0.37, size: 24, color: '#d4a574', period: 14 },
  { name: 'Saturn',  radius: 0.46, size: 20, color: '#e8d5a3', period: 18, ring: true },
  { name: 'Uranus',  radius: 0.55, size: 14, color: '#73e8d0', period: 22 },
  { name: 'Neptune', radius: 0.64, size: 12, color: '#4169e1', period: 26 },
];

/* --- Generate background stars --- */
(function createStars() {
  const container = document.getElementById('stars');
  const frag = document.createDocumentFragment();

  for (let i = 0; i < 350; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    const size = Math.random() * 2 + 0.5;
    star.style.cssText = `
      left:${Math.random() * 100}%; top:${Math.random() * 100}%;
      width:${size}px; height:${size}px;
      animation-delay:${Math.random() * 3}s;
      opacity:${Math.random() * 0.5 + 0.2};
    `;
    frag.appendChild(star);
  }
  container.appendChild(frag);
})();

/* --- Build planets and orbits --- */
(function createPlanets() {
  const container = document.getElementById('planets');
  const frag = document.createDocumentFragment();

  planetData.forEach(p => {
    const rPct = p.radius * 100;          // radius as % of container
    const dPct = rPct * 2;                 // diameter as %
    const offset = 50 - rPct;              // left/top offset to center

    // Orbit ring
    const orbit = document.createElement('div');
    orbit.className = 'orbit';
    orbit.style.cssText = `
      --duration:${p.period};
      width:${dPct}%; height:${dPct}%;
      left:${offset}%; top:${offset}%;
    `;

    // Anchor at the top of the orbit
    const anchor = document.createElement('div');
    anchor.className = 'planet-pos';

    // Counter-rotated inner container (keeps labels/rings upright)
    const inner = document.createElement('div');
    inner.className = 'inner';
    inner.style.setProperty('--duration', p.period);
    // Rotate around the body center so there's no wobble
    inner.style.transformOrigin = `center ${p.size / 2}px`;

    // Planet body
    const body = document.createElement('div');
    body.className = 'body';
    body.style.cssText = `
      width:${p.size}px; height:${p.size}px;
      background:${p.color};
      box-shadow:0 0 6px ${p.color}66;
    `;

    // Label
    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = p.name;

    inner.appendChild(body);
    inner.appendChild(label);

    // Saturn ring: elliptical border around the body
    if (p.ring) {
      const ring = document.createElement('div');
      ring.className = 'ring';
      const rw = p.size * 1.8;    // ring width
      const rh = p.size * 0.45;    // ring height
      ring.style.cssText = `
        width:${rw}px; height:${rh}px;
        top:${p.size / 2}px;
        border-color:rgba(200, 180, 120, 0.5);
      `;
      inner.appendChild(ring);
    }

    // Earth moon: small dot on its own orbit
    if (p.moon) {
      const moonSize = 16;   // moon-orbit diameter
      const moonPeriod = 2;  // moon orbital period (s)

      // Compute combined period so moon orbits correctly in counter-rotated frame
      const combo = 1 / (1 / moonPeriod + 1 / p.period);

      const moonOrbit = document.createElement('div');
      moonOrbit.className = 'moon-orbit';
      moonOrbit.style.cssText = `
        --moon-combo:${combo};
        width:${moonSize}px; height:${moonSize}px;
        top:${p.size / 2 - moonSize / 2}px; margin-left:${-moonSize / 2}px;
      `;

      const moon = document.createElement('div');
      moon.className = 'moon';
      moonOrbit.appendChild(moon);
      inner.appendChild(moonOrbit);
    }

    anchor.appendChild(inner);
    orbit.appendChild(anchor);
    frag.appendChild(orbit);
  });

  container.appendChild(frag);
})();

/* --- Controls: pause / resume and speed slider --- */
(function setupControls() {
  const solarSystem = document.getElementById('solar-system');
  const pauseBtn = document.getElementById('pause-btn');
  const slider = document.getElementById('speed-slider');
  const speedLabel = document.getElementById('speed-value');

  // Toggle pause state on button click
  pauseBtn.addEventListener('click', () => {
    const paused = solarSystem.classList.toggle('paused');
    pauseBtn.textContent = paused ? '▶' : '⏸';
    pauseBtn.setAttribute('aria-label', paused ? 'Resume animation' : 'Pause animation');
  });

  // Speed slider: 0 = paused, 1–300 = 0.01× to 3.00×
  slider.addEventListener('input', () => {
    const val = parseInt(slider.value);

    if (val === 0) {
      solarSystem.classList.add('paused');
      pauseBtn.textContent = '▶';
      pauseBtn.setAttribute('aria-label', 'Resume animation');
      speedLabel.textContent = '0×';
    } else {
      const speed = val / 100;
      document.body.style.setProperty('--speed', speed);
      speedLabel.textContent = speed.toFixed(1) + '×';

      solarSystem.classList.remove('paused');
      pauseBtn.textContent = '⏸';
      pauseBtn.setAttribute('aria-label', 'Pause animation');
    }
  });

  // Set initial speed to 1×
  document.body.style.setProperty('--speed', '1');
})();
