import * as THREE from 'three';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

const PHONE = () => matchMedia('(max-width: 52rem)').matches;

function rendererFor(canvas) {
  const phone = PHONE();
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !phone,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2));
  renderer.setSize(canvas.clientWidth || 1, canvas.clientHeight || 1, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  return renderer;
}

function lights(scene, phone) {
  scene.add(new THREE.HemisphereLight(0xfff8f2, 0x2b2b2b, 0.85));
  const key = new THREE.DirectionalLight(0xfff4ea, 1.35);
  key.position.set(4, 8, 6);
  scene.add(key);
  if (!phone) {
    const rim = new THREE.DirectionalLight(0xf05020, 0.35);
    rim.position.set(-4, 3, -2);
    scene.add(rim);
  }
}

function stone() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xf6f3ee,
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.35,
  });
}

function wax() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x901818,
    roughness: 0.28,
    metalness: 0.06,
    clearcoat: 0.9,
    clearcoatRoughness: 0.18,
  });
}

function makeCross() {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xf7f4ef,
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.65,
    emissive: 0xf05020,
    emissiveIntensity: 0.04,
  });
  const upright = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.6, 0.32), mat);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 0.28), mat);
  bar.position.y = 0.42;
  const glow = new THREE.PointLight(0xf05020, 4, 9, 2);
  glow.position.set(0, 0.3, 1.1);
  g.add(upright, bar, glow);
  g.userData.glow = glow;
  g.userData.mat = mat;
  return g;
}

function makeSeal() {
  const g = new THREE.Group();
  const mat = wax();
  const geo = (start) => new THREE.CylinderGeometry(0.85, 0.85, 0.16, 40, 1, false, start, Math.PI);
  const left = new THREE.Mesh(geo(0), mat);
  const right = new THREE.Mesh(geo(Math.PI), mat);
  left.rotation.x = right.rotation.x = Math.PI / 2;
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.18, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x6e1010, roughness: 0.4, clearcoat: 0.6 })
  );
  disc.rotation.x = Math.PI / 2;
  g.add(left, right, disc);
  g.userData.left = left;
  g.userData.right = right;
  g.userData.disc = disc;
  return g;
}

function makeCandle() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.72, 16),
    new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.62 })
  );
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xf05020 })
  );
  flame.position.y = 0.48;
  flame.scale.set(0.7, 1.7, 0.7);
  const light = new THREE.PointLight(0xf05020, 1.6, 3.2, 2);
  light.position.y = 0.5;
  g.add(body, flame, light);
  g.userData.flame = flame;
  g.userData.light = light;
  return g;
}

function makeColumn() {
  const g = new THREE.Group();
  const mat = stone();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 2.3, PHONE() ? 10 : 20), mat);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 0.95), mat);
  base.position.y = -1.22;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 0.88), mat);
  cap.position.y = 1.22;
  g.add(shaft, base, cap);
  return g;
}

function makeTable() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a322c, roughness: 0.78 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 7.2), wood);
  top.position.y = 0.72;
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.025, 6.8),
    new THREE.MeshStandardMaterial({ color: 0xf7f4ef, roughness: 0.92 })
  );
  cloth.position.y = 0.78;
  g.add(top, cloth);
  for (let i = -1; i <= 1; i++) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), wood);
    leg.position.set(i === 0 ? 0 : i * 0.6, 0.34, i === 0 ? 3.2 : -3.2);
    if (i !== 0) g.add(leg);
  }
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), wood);
  const legR = legL.clone();
  legL.position.set(-0.62, 0.34, 0);
  legR.position.set(0.62, 0.34, 0);
  g.add(legL, legR);
  return g;
}

function makeScroll() {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.02, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xf3ecdf, roughness: 0.85 })
  );
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.45, metalness: 0.2 });
  const rodA = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 10), rodMat);
  const rodB = rodA.clone();
  rodA.rotation.z = rodB.rotation.z = Math.PI / 2;
  rodA.position.x = -0.82;
  rodB.position.x = 0.82;
  g.add(paper, rodA, rodB);
  g.userData.paper = paper;
  g.userData.rodB = rodB;
  return g;
}

function shadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grd = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  grd.addColorStop(0, 'rgba(43,43,43,0.4)');
  grd.addColorStop(1, 'rgba(43,43,43,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -1.35;
  return mesh;
}

function fit(renderer, camera, canvas) {
  const w = canvas.clientWidth || 1;
  const h = canvas.clientHeight || 1;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PHONE() ? 1.5 : 2));
  renderer.setSize(w, h, false);
}

function loop(canvas, draw) {
  let running = true;
  let frame = 0;
  const tick = (t) => {
    if (!running) return;
    frame = requestAnimationFrame(tick);
    draw(t);
  };
  const io = new IntersectionObserver((entries) => {
    const on = entries.some((e) => e.isIntersecting);
    if (on && !frame) frame = requestAnimationFrame(tick);
    if (!on && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  io.observe(canvas);
  const onVis = () => {
    if (document.hidden && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!document.hidden && !frame) {
      frame = requestAnimationFrame(tick);
    }
  };
  document.addEventListener('visibilitychange', onVis);
  frame = requestAnimationFrame(tick);
  return () => {
    running = false;
    cancelAnimationFrame(frame);
    io.disconnect();
    document.removeEventListener('visibilitychange', onVis);
  };
}

function mountStudio(canvas, build) {
  const phone = PHONE();
  const renderer = rendererFor(canvas);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf7f4ef, 6, 18);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  camera.position.set(0, 0.4, 5.2);
  lights(scene, phone);
  const root = new THREE.Group();
  scene.add(root);
  scene.add(shadow());
  build(root, scene, phone);
  const pointer = { x: 0, y: 0, drag: false, lx: 0, ly: 0 };
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (pointer.drag) {
      root.rotation.y += (e.clientX - pointer.lx) * 0.01;
      pointer.lx = e.clientX;
      pointer.ly = e.clientY;
    }
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', (e) => {
    pointer.drag = true;
    pointer.lx = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointerup', () => { pointer.drag = false; });
  const onResize = () => fit(renderer, camera, canvas);
  window.addEventListener('resize', onResize);
  onResize();
  const stop = loop(canvas, (t) => {
    const s = t * 0.001;
    if (!pointer.drag) root.rotation.y += (pointer.x * 0.55 - root.rotation.y) * 0.08;
    root.rotation.x += (pointer.y * 0.18 - root.rotation.x) * 0.08;
    root.position.y = Math.sin(s * 0.9) * 0.06;
    root.traverse((obj) => {
      if (obj.userData.flame) obj.userData.flame.scale.y = 1.5 + Math.sin(s * 7) * 0.25;
    });
    renderer.render(scene, camera);
  });
  return () => {
    stop();
    window.removeEventListener('resize', onResize);
    renderer.dispose();
  };
}

function makeFigure() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 1 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 3, 6), mat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat);
  head.position.y = 0.5;
  g.add(body, head);
  return g;
}

function mountFilm(canvas) {
  const phone = PHONE();
  const renderer = rendererFor(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1816);
  scene.fog = new THREE.FogExp2(0x1a1816, 0.08);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  scene.add(new THREE.AmbientLight(0x2b241c, 0.25));
  const fire = new THREE.PointLight(0xf05020, 8, 14, 2);
  fire.position.set(0, 1.6, -6);
  scene.add(fire);
  const sun = new THREE.DirectionalLight(0xfff6ea, 0);
  sun.position.set(0, 8, -12);
  scene.add(sun);

  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 8),
    new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.95 })
  );
  wall.position.set(0, 2, -8);
  scene.add(wall);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 22),
    new THREE.MeshStandardMaterial({ color: 0x241f1c, roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.2, -2);
  scene.add(floor);

  const figures = [];
  const nFig = phone ? 4 : 7;
  for (let i = 0; i < nFig; i++) {
    const fig = makeFigure();
    fig.position.set((i - (nFig - 1) / 2) * 0.7, 0.35, -5.2);
    fig.lookAt(0, 1.2, -8);
    scene.add(fig);
    figures.push(fig);
  }

  const steps = [];
  const nStep = phone ? 6 : 9;
  for (let i = 0; i < nStep; i++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.18, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x3a342e, roughness: 0.9 })
    );
    step.position.set(0, i * 0.28, -1.2 - i * 0.85);
    scene.add(step);
    steps.push(step);
  }

  const mouth = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff8f0 })
  );
  mouth.position.set(0, 4.2, -9.2);
  scene.add(mouth);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.15, 0.7, 3.4),
    new THREE.Vector3(0.05, 0.85, 1.2),
    new THREE.Vector3(-0.1, 1.3, -0.6),
    new THREE.Vector3(0, 2.1, -2.6),
    new THREE.Vector3(0.1, 3.2, -4.8),
    new THREE.Vector3(0, 4.4, -7.2),
  ]);
  const look = new THREE.Vector3();
  const pointer = { x: 0, y: 0 };
  let progress = 0;

  const setProgress = (p) => {
    progress = p;
    const climb = THREE.MathUtils.smoothstep(p, 0.08, 0.92);
    const dark = new THREE.Color(0x1a1816);
    const light = new THREE.Color(0xf7f4ef);
    scene.background.copy(dark).lerp(light, climb);
    scene.fog.color.copy(scene.background);
    scene.fog.density = 0.09 - climb * 0.06;
    fire.intensity = 9 * (1 - climb * 0.85);
    sun.intensity = climb * 2.4;
    mouth.material.color.set(climb > 0.55 ? 0xffffff : 0xf0d2b0);
    figures.forEach((fig, i) => {
      fig.position.y = 0.35 + Math.sin(progress * 6 + i) * 0.02;
    });
  };

  const onMove = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onMove);
  const onResize = () => fit(renderer, camera, canvas);
  window.addEventListener('resize', onResize);
  onResize();
  setProgress(0);

  const beats = [...document.querySelectorAll('.beat')];
  const ranges = [
    [0, 0.12],
    [0.12, 0.3],
    [0.3, 0.44],
    [0.44, 0.58],
    [0.58, 0.72],
    [0.72, 0.84],
    [0.84, 0.93],
    [0.93, 1],
  ];

  gsap.registerPlugin(ScrollTrigger);
  const film = canvas.closest('.film');
  if (film && document.documentElement.classList.contains('film-motion')) {
    ScrollTrigger.create({
      trigger: film,
      start: 'top top',
      end: 'bottom bottom',
      scrub: phone ? 0.4 : 0.65,
      onUpdate: (self) => {
        setProgress(self.progress);
        beats.forEach((beat, i) => {
          const [a, b] = ranges[i] || [0, 1];
          const mid = (a + b) / 2;
          const span = (b - a) * 0.72;
          const vis = 1 - Math.min(1, Math.abs(self.progress - mid) / span);
          beat.style.opacity = String(Math.max(0, vis));
          beat.style.pointerEvents = vis > 0.45 ? 'auto' : 'none';
          const lines = beat.querySelectorAll('[data-line]');
          const local = (self.progress - a) / Math.max(0.001, b - a);
          lines.forEach((line, n) => {
            const on = local > n / (lines.length + 0.25);
            line.style.opacity = on ? '1' : '0';
            line.style.transform = on ? 'none' : 'translateY(0.8rem)';
          });
        });
      },
    });
  }

  const stop = loop(canvas, (t) => {
    const s = t * 0.001;
    curve.getPointAt(progress, camera.position);
    curve.getPointAt(Math.min(1, progress + 0.035), look);
    camera.position.x += pointer.x * 0.35;
    camera.position.y += -pointer.y * 0.18;
    camera.lookAt(look);
    figures.forEach((fig, i) => {
      fig.rotation.y += Math.sin(s * 0.4 + i) * 0.002;
    });
    renderer.render(scene, camera);
  });
  return () => {
    stop();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('resize', onResize);
    renderer.dispose();
  };
}

function addPhoto(group, url, x, y, z, w, h) {
  new THREE.TextureLoader().load(url, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 })
    );
    mesh.position.set(x, y, z);
    group.add(mesh);
  });
}

const builders = {
  gallery(root) {
    root.add(makeColumn());
    addPhoto(root, '/assets/photos/library-hall.webp', -1.5, 0.1, -0.4, 1.5, 1);
    addPhoto(root, '/assets/photos/feast-table.webp', 1.55, -0.05, 0.2, 1.4, 0.95);
  },
  parallax(root) {
    addPhoto(root, '/assets/photos/gathering-1.jpg', -0.9, 0.15, 0.2, 1.7, 1.15);
    addPhoto(root, '/assets/photos/feast-table.webp', 1.1, -0.1, -0.6, 1.8, 1.15);
    addPhoto(root, '/assets/photos/library-hall.webp', 0.1, 0.35, -1.4, 1.5, 1);
  },
  scroll(root) {
    const s = makeScroll();
    s.rotation.x = -0.4;
    root.add(s);
  },
  seal(root) {
    const s = makeSeal();
    s.rotation.x = -0.5;
    root.add(s);
  },
  screen(root) {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.25, 0.08),
      new THREE.MeshPhysicalMaterial({ color: 0x2b2b2b, roughness: 0.35, clearcoat: 0.5, metalness: 0.15 })
    );
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x901818, roughness: 0.7 })
    );
    face.position.z = 0.05;
    root.add(panel, face);
  },
  pedestal(root) {
    const col = makeColumn();
    col.scale.setScalar(0.7);
    const seal = makeSeal();
    seal.position.y = 1.15;
    seal.scale.setScalar(0.55);
    root.add(col, seal);
  },
  embers(root) {
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xf05020 })
    );
    flame.scale.set(0.7, 1.4, 0.7);
    const glow = new THREE.PointLight(0xf05020, 3, 6, 2);
    root.add(flame, glow);
    const positions = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 3;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 2.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xf05020, size: 0.035, transparent: true, opacity: 0.85 })
    );
    root.add(pts);
    root.userData.embers = pts;
  },
};

export function mountAll() {
  const clean = [];
  document.querySelectorAll('canvas[data-world]').forEach((canvas) => {
    const kind = canvas.dataset.world;
    if (kind === 'film') clean.push(mountFilm(canvas));
    else if (builders[kind]) clean.push(mountStudio(canvas, builders[kind]));
  });
  return () => clean.forEach((fn) => fn && fn());
}
