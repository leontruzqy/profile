/* ============================================================
   Hero scene — "Synaptic Terrain"
   GPU particle wave-field + floating data sparks (Three.js)
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';

const canvas = document.getElementById('scene');
const hero = document.querySelector('.hero');
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  hero.classList.add('hero--no-webgl');
}

if (renderer) {
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 5.4, 13.2);

  const ACCENT = new THREE.Color('#c8f031');
  const BASE = new THREE.Color('#55617a');
  const BONE = new THREE.Color('#e9e9e2');

  /* ---------- Wave terrain (points) ---------- */
  const COLS = isMobile ? 130 : 230;
  const ROWS = isMobile ? 75 : 120;
  const WIDTH = 70;
  const DEPTH = 52;

  const count = COLS * ROWS;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  let i = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      positions[i * 3] = (c / (COLS - 1) - 0.5) * WIDTH;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = -(r / (ROWS - 1)) * DEPTH + 6;
      seeds[i] = Math.random();
      i++;
    }
  }
  const terrainGeo = new THREE.BufferGeometry();
  terrainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  terrainGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uSize: { value: isMobile ? 64.0 : 50.0 },
    uPixelRatio: { value: DPR },
    uColorBase: { value: BASE },
    uColorCrest: { value: BONE },
    uAccent: { value: ACCENT },
  };

  const terrainMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      uniform float uTime;
      uniform vec2 uPointer;
      uniform float uSize;
      uniform float uPixelRatio;
      attribute float aSeed;
      varying float vElev;
      varying float vDepth;
      varying float vSeed;
      varying float vEdge;

      float wave(vec2 p, float t) {
        float y = 0.0;
        y += sin(p.x * 0.16 + t * 0.55) * cos(p.y * 0.20 + t * 0.40) * 0.95;
        y += sin(p.x * 0.055 - t * 0.22) * cos(p.y * 0.075 + t * 0.30) * 2.4;
        y += sin((p.x + p.y) * 0.11 + t * 0.34) * 0.6;
        y += sin(p.x * 0.42 + t * 0.9) * cos(p.y * 0.36 - t * 0.7) * 0.2;
        return y;
      }

      void main() {
        vec3 pos = position;
        float t = uTime;
        pos.y = wave(pos.xz, t);

        // pointer ripple — gentle swell that follows the cursor
        vec2 pw = vec2(uPointer.x * 18.0, -10.0 + uPointer.y * 10.0);
        float d = distance(pos.xz, pw);
        float influence = exp(-d * d * 0.012);
        pos.y += influence * 1.4 * sin(t * 2.2 - d * 0.45);

        vElev = pos.y;
        vSeed = aSeed;
        vEdge = smoothstep(6.0, 1.5, position.z); // fade the near boundary row

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
        float twinkle = 0.8 + 0.35 * sin(t * (1.2 + aSeed * 2.0) + aSeed * 40.0);
        gl_PointSize = uSize * uPixelRatio * (0.55 + aSeed * 0.7) * twinkle / vDepth;
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uColorBase;
      uniform vec3 uColorCrest;
      uniform vec3 uAccent;
      varying float vElev;
      varying float vDepth;
      varying float vSeed;
      varying float vEdge;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        float alpha = smoothstep(0.5, 0.12, d);

        // base slate → bone on rising elevation, lime on the crests
        vec3 col = mix(uColorBase, uColorCrest, smoothstep(-0.6, 2.0, vElev) * 0.65);
        col = mix(col, uAccent, smoothstep(1.2, 2.7, vElev) * 0.95);
        // a few seeded points always carry the accent — scattered signal nodes
        col = mix(col, uAccent, step(0.965, vSeed) * 0.85);

        // distance fog into the page background
        float fog = 1.0 - smoothstep(16.0, 56.0, vDepth);
        alpha *= fog * vEdge;

        gl_FragColor = vec4(col, alpha);
        if (gl_FragColor.a < 0.012) discard;
      }
    `,
  });

  const terrain = new THREE.Points(terrainGeo, terrainMat);
  terrain.position.y = -0.6;
  scene.add(terrain);

  /* ---------- Floating data sparks ---------- */
  const SPARKS = isMobile ? 70 : 130;
  const sPos = new Float32Array(SPARKS * 3);
  const sSeed = new Float32Array(SPARKS);
  for (let s = 0; s < SPARKS; s++) {
    sPos[s * 3] = (Math.random() - 0.5) * 56;
    sPos[s * 3 + 1] = 2 + Math.random() * 9;
    sPos[s * 3 + 2] = -Math.random() * 40 + 4;
    sSeed[s] = Math.random();
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sparkGeo.setAttribute('aSeed', new THREE.BufferAttribute(sSeed, 1));

  const sparkMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uPixelRatio: uniforms.uPixelRatio,
      uAccent: { value: ACCENT },
      uBone: { value: BONE },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      uniform float uTime;
      uniform float uPixelRatio;
      attribute float aSeed;
      varying float vSeed;
      varying float vDepth;
      void main() {
        vec3 pos = position;
        pos.y += sin(uTime * (0.25 + aSeed * 0.5) + aSeed * 30.0) * 1.4;
        pos.x += cos(uTime * 0.18 + aSeed * 24.0) * 1.1;
        vSeed = aSeed;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
        float tw = 0.6 + 0.55 * sin(uTime * (1.5 + aSeed * 3.0) + aSeed * 60.0);
        gl_PointSize = (56.0 + aSeed * 64.0) * uPixelRatio * tw / vDepth;
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uAccent;
      uniform vec3 uBone;
      varying float vSeed;
      varying float vDepth;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float alpha = smoothstep(0.5, 0.05, d);
        vec3 col = mix(uBone, uAccent, step(0.45, vSeed));
        float fog = 1.0 - smoothstep(14.0, 48.0, vDepth);
        gl_FragColor = vec4(col, alpha * fog * 0.95);
        if (gl_FragColor.a < 0.012) discard;
      }
    `,
  });
  scene.add(new THREE.Points(sparkGeo, sparkMat));

  /* ---------- Pointer parallax ---------- */
  const pointer = new THREE.Vector2(0, 0);
  const pointerTarget = new THREE.Vector2(0, 0);
  if (window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = -((e.clientY / window.innerHeight) * 2 - 1);
    }, { passive: true });
  }

  /* ---------- Render loop with visibility gating ---------- */
  const clock = new THREE.Clock();
  let elapsed = 0;
  let heroVisible = true;
  let pageVisible = !document.hidden;
  let rafId = null;

  const lookTarget = new THREE.Vector3(0, 1.4, -8);

  function frame() {
    rafId = null;
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    uniforms.uTime.value = elapsed;

    pointer.lerp(pointerTarget, 0.045);
    uniforms.uPointer.value.copy(pointer);
    camera.position.x += (pointer.x * 1.7 - camera.position.x) * 0.04;
    camera.position.y += (5.6 + pointer.y * 0.9 - camera.position.y) * 0.04;
    camera.lookAt(lookTarget);

    renderer.render(scene, camera);
    if (heroVisible && pageVisible) rafId = requestAnimationFrame(frame);
  }
  const wake = () => { if (!rafId && heroVisible && pageVisible) { clock.getDelta(); rafId = requestAnimationFrame(frame); } };

  if (prefersReduced) {
    elapsed = 4;
    uniforms.uTime.value = elapsed;
    camera.lookAt(lookTarget);
    renderer.render(scene, camera);
  } else {
    new IntersectionObserver((entries) => {
      heroVisible = entries[0].isIntersecting;
      wake();
    }, { threshold: 0 }).observe(canvas);
    document.addEventListener('visibilitychange', () => {
      pageVisible = !document.hidden;
      wake();
    });
    wake();
  }

  /* ---------- Resize ---------- */
  let resizeT;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      if (prefersReduced) renderer.render(scene, camera);
    }, 150);
  });

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    hero.classList.add('hero--no-webgl');
  });
}
