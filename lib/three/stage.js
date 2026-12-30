import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { calm } from '../motion.js';

export const dampV = (v, t, k, dt) => v.lerp(t, calm ? 1 : 1 - Math.exp(-k * dt));

// Renderer, camera, pointer picking and clean-up shared by the 3D scene.
export function stage(canvas, { bg, fov = 32, env = 0.5 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = env;
  pm.dispose();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 120);
  const size = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size();

  const ac = new AbortController(),
    on = (type, fn) => canvas.addEventListener(type, fn, { signal: ac.signal });
  const mouse = new THREE.Vector2(9, 9),
    look = new THREE.Vector2(),
    ray = new THREE.Raycaster();
  let down;
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    if (e.pointerType !== 'touch') look.copy(mouse);
  };
  on('pointermove', at);
  on('pointerleave', () => {
    mouse.set(9, 9);
    look.set(0, 0);
  });
  on('pointerdown', (e) => {
    at(e);
    down = [e.clientX, e.clientY];
  });
  const pick = (list) => {
    if (mouse.x > 1) return undefined;
    ray.setFromCamera(mouse, camera);
    return ray.intersectObjects(list, true)[0]?.object;
  };
  const onClick = (fn) =>
    on('pointerup', (e) => {
      at(e);
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8) fn(e);
      if (e.pointerType === 'touch') mouse.set(9, 9);
    });
  const run = (fn) => {
    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.05);
      if (fn(dt, clock.elapsedTime) !== false) renderer.render(scene, camera);
    });
  };
  const dispose = () => {
    renderer.setAnimationLoop(null);
    ac.abort();
    ro.disconnect();
    scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat()) {
        m?.map?.dispose();
        m?.dispose();
      }
    });
    scene.environment.dispose();
    renderer.dispose();
  };
  return { renderer, scene, camera, look, pick, onClick, run, dispose, signal: ac.signal };
}

// A texture drawn with a 2D canvas.
export function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.redraw = () => {
    draw(g, w, h);
    t.needsUpdate = true;
  };
  return t;
}
