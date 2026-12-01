const COUNT = 8;

function revealMarkup(src, n) {
  const lines = [];
  for (let i = 0; i < 22; i++) {
    const y = 20 + i * 36;
    const bend = (i % 2 === 0) ? 28 : -22;
    lines.push(`<path class="ink" d="M16 ${y} C 220 ${y + bend}, 640 ${y - bend}, 1184 ${y + bend / 2}" />`);
  }
  for (let i = 0; i < 10; i++) {
    const x = 40 + i * 120;
    lines.push(`<path class="ink" d="M${x} 12 C ${x + 30} 220, ${x - 24} 480, ${x + 12} 788" />`);
  }
  return `<svg class="reveal-svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <mask id="ink-reveal-${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="800">
        <rect width="1200" height="800" fill="black"/>
        <g fill="none" stroke="#fff" stroke-width="48" stroke-linecap="round" stroke-linejoin="round">${lines.join('')}</g>
        <rect class="reveal-cover" width="1200" height="800" fill="white" opacity="0"/>
      </mask>
    </defs>
    <image href="${src}" width="1200" height="800" mask="url(#ink-reveal-${n})" preserveAspectRatio="xMidYMid meet"/>
  </svg>`;
}

async function choose(n) {
  try {
    const metaRes = await fetch(`/assets/story/scene-${n}.trace.json`);
    if (metaRes.ok) {
      const meta = await metaRes.json();
      if (meta.mode === 'vector' && meta.src) {
        const svg = await fetch(meta.src).then((r) => (r.ok ? r.text() : ''));
        if (svg.includes('<path')) return { mode: 'vector', svg };
      }
      if (meta.mode === 'reveal' && meta.src) return { mode: 'reveal', src: meta.src };
    }
  } catch (err) { /* placeholder SVG below */ }
  try {
    const webp = await fetch(`/assets/story/scene-${n}.webp`, { method: 'HEAD' });
    if (webp.ok) return { mode: 'reveal', src: `/assets/story/scene-${n}.webp` };
  } catch (err) { /* no bitmap yet */ }
  const svg = await fetch(`/assets/story/scene-${n}.svg`).then((r) => (r.ok ? r.text() : ''));
  return { mode: 'vector', svg };
}

function tagLife(svg) {
  if (svg.classList.contains('reveal-svg')) {
    svg.setAttribute('data-live', 'sway');
    return;
  }
  if (svg.querySelector('[data-live]')) return;
  const paths = [...svg.querySelectorAll('path')].filter((el) => !el.closest('mask'));
  if (paths[0]) paths[0].setAttribute('data-live', 'sway');
  if (paths[1]) paths[1].setAttribute('data-live', 'flame');
  if (paths[2]) paths[2].setAttribute('data-live', 'wing');
}

function prepare(svg) {
  const shapes = [...svg.querySelectorAll('path, line, polyline, polygon, circle, ellipse')];
  shapes.forEach((el) => {
    if (el.closest('mask') && el.tagName === 'rect') return;
    el.setAttribute('pathLength', '100');
    el.style.strokeDasharray = '100';
    el.style.strokeDashoffset = '100';
    if (!el.getAttribute('stroke')) {
      el.setAttribute('stroke', '#2B2B2B');
      el.setAttribute('fill', 'none');
    }
  });
  tagLife(svg);
  return shapes.filter((el) => el.classList.contains('ink') || el.tagName.toLowerCase() !== 'rect');
}

function mountStory() {
  const root = document.querySelector('[data-story]');
  if (!root) return () => {};
  const frames = [...root.querySelectorAll('[data-story-frame]')];
  const beats = [...document.querySelectorAll('.beat')];
  let progress = 0;
  let frameId = 0;
  let running = true;

  const showBeat = (pos) => {
    const active = Math.min(COUNT - 1, Math.max(0, Math.round(pos)));
    beats.forEach((beat, i) => {
      const on = i === active;
      beat.classList.toggle('is-on', on);
      beat.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
  };

  const paint = (frame, draw, leaving) => {
    const paths = frame._paths || [];
    const n = Math.max(1, paths.length);
    paths.forEach((el, j) => {
      const order = (leaving ? n - 1 - j : j) / n;
      const t = Math.max(0, Math.min(1, (draw - order * 0.45) / 0.55));
      el.style.strokeDashoffset = String((1 - t) * 100);
    });
  };

  const apply = (p) => {
    progress = p;
    const pos = p * (COUNT - 1);
    frames.forEach((frame, i) => {
      const local = pos - i;
      const draw = Math.max(0, 1 - Math.abs(local));
      frame.style.visibility = draw > 0.02 ? 'visible' : 'hidden';
      frame.style.opacity = draw > 0.02 ? '1' : '0';
      const inner = frame.querySelector('.story-inner');
      if (inner) {
        const zoom = 1.03 + draw * 0.04;
        inner.dataset.shift = `scale(${zoom}) translate3d(${local * -2.2}%, 0, 0)`;
      }
      if (draw > 0.02) ensure(frame);
      paint(frame, draw, local > 0);
      const cover = frame.querySelector('.reveal-cover');
      if (cover) cover.setAttribute('opacity', draw > 0.94 ? '1' : '0');
    });
    showBeat(pos);
  };

  async function ensure(frame) {
    if (frame.dataset.ready || frame.dataset.loading) return;
    frame.dataset.loading = '1';
    const n = frame.dataset.scene;
    try {
      const chosen = await choose(n);
      const inner = frame.querySelector('.story-inner');
      const markup = chosen.mode === 'reveal'
        ? revealMarkup(chosen.src, n)
        : chosen.svg;
      const hold = document.createElement('div');
      hold.innerHTML = markup;
      const svg = hold.querySelector('svg');
      if (svg && inner) {
        svg.classList.add(chosen.mode === 'reveal' ? 'reveal-svg' : 'story-svg');
        svg.setAttribute('aria-hidden', 'true');
        inner.appendChild(svg);
        frame._paths = prepare(svg);
        const fallback = inner.querySelector('.story-fallback');
        if (fallback) fallback.hidden = true;
      }
      frame.dataset.mode = chosen.mode;
      frame.dataset.ready = '1';
    } catch (err) {
      frame.dataset.ready = '1';
    }
    delete frame.dataset.loading;
    apply(progress);
  }

  const fitHeader = () => {
    const hdr = document.querySelector('.site-header');
    if (hdr) document.documentElement.style.setProperty('--header-h', hdr.offsetHeight + 'px');
  };

  const tick = (t) => {
    if (!running) return;
    frameId = requestAnimationFrame(tick);
    root.querySelectorAll('[data-live="flame"]').forEach((el) => {
      const s = 0.88 + Math.sin(t * 0.012) * 0.14;
      el.style.transformBox = 'fill-box';
      el.style.transformOrigin = 'center bottom';
      el.style.transform = `scaleY(${s})`;
    });
    root.querySelectorAll('[data-live="wing"]').forEach((el) => {
      el.style.transformBox = 'fill-box';
      el.style.transformOrigin = '20% 50%';
      el.style.transform = `rotate(${Math.sin(t * 0.009) * 9}deg)`;
    });
    root.querySelectorAll('[data-live="sway"]').forEach((el) => {
      el.style.transformBox = 'fill-box';
      el.style.transformOrigin = 'center bottom';
      el.style.transform = `rotate(${Math.sin(t * 0.0022) * 1.6}deg)`;
    });
    root.querySelectorAll('.story-inner').forEach((el) => {
      const sway = Math.sin(t * 0.0016) * 0.35;
      const base = el.dataset.shift || 'scale(1.04) translate3d(0,0,0)';
      el.style.transform = `${base} rotate(${sway}deg)`;
    });
  };

  const film = root.closest('.film');
  const readProgress = () => {
    if (!film || document.documentElement.classList.contains('popup-lock')) return;
    const start = film.offsetTop;
    const dist = Math.max(1, film.offsetHeight - window.innerHeight);
    const p = Math.max(0, Math.min(1, (window.scrollY - start) / dist));
    apply(p);
  };

  fitHeader();
  apply(0);

  const onUnlock = () => {
    requestAnimationFrame(() => readProgress());
  };
  document.addEventListener('irg-popup-unlock', onUnlock);
  window.addEventListener('scroll', readProgress, { passive: true });

  let refreshTimer = 0;
  const onResize = () => {
    fitHeader();
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => readProgress(), 140);
  };
  window.addEventListener('resize', onResize);
  window.visualViewport?.addEventListener('resize', onResize);
  frameId = requestAnimationFrame(tick);

  return () => {
    running = false;
    cancelAnimationFrame(frameId);
    clearTimeout(refreshTimer);
    window.removeEventListener('resize', onResize);
    window.visualViewport?.removeEventListener('resize', onResize);
    window.removeEventListener('scroll', readProgress);
    document.removeEventListener('irg-popup-unlock', onUnlock);
  };
}

export { mountStory };
