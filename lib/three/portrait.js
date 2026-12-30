// The portrait as a wall of tiles. Front: the photo. Back: the brightness of that patch, in hex, as a computer stores it.
import * as THREE from 'three';
import { calm, damp } from '../motion.js';
// The tiles start turning into the photo when `begin` settles.
export function portrait(box, src, begin = Promise.resolve()) {
  const cv = box.querySelector('canvas'),
    im = new Image(),
    ac = new AbortController();
  let stop = () => {},
    dead = false;
  let drawn;
  const ready = new Promise((r) => (drawn = r));
  const fail = () => {
    box.classList.add('still');
    drawn();
  };
  im.onerror = fail;
  im.onload = () => {
    if (dead) return;
    try {
      start();
      drawn();
    } catch (e) {
      console.warn(e);
      fail();
    }
  };
  im.src = src;
  const api = {
    ready,
    flip() {
      api.all ^= 1;
      api.from = performance.now();
      return !!api.all;
    },
    all: 0,
    from: 0,
    dispose() {
      dead = true;
      ac.abort();
      stop();
      box.classList.remove('live', 'still');
    },
  };
  function start() {
    const C = 46,
      R = Math.round((C * im.height) / im.width),
      n = C * R,
      asp = C / R,
      small = document.createElement('canvas');
    small.width = C;
    small.height = R;
    const sg = small.getContext('2d', { willReadFrequently: true });
    sg.drawImage(im, 0, 0, C, R);
    const px = sg.getImageData(0, 0, C, R).data;
    const k = 32,
      back = document.createElement('canvas');
    back.width = C * k;
    back.height = R * k;
    const g = back.getContext('2d');
    g.font = `600 ${k * 0.62}px ui-monospace,Consolas,monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const a = px[i * 4 + 3];
      if (a < 110) continue;
      const l = Math.min(255, (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) * 1.25),
        x = i % C,
        y = (i / C) | 0,
        t = Math.min(1, l / 185);
      g.fillStyle = `rgb(${22 + t * 120},${7 + t * 26},${12 + t * 34})`;
      g.fillRect(x * k, y * k, k, k);
      g.fillStyle = `rgb(${125 + t * 130},${48 + t * 150},${62 + t * 128})`;
      g.fillText(Math.round(l).toString(16).padStart(2, '0').toUpperCase(), (x + 0.5) * k, (y + 0.54) * k);
    }
    const tex = (s) => {
      const t = new THREE.Texture(s);
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    };
    const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const geo = new THREE.InstancedBufferGeometry(),
      q = new THREE.PlaneGeometry(1, 1);
    geo.index = q.index;
    geo.attributes.position = q.attributes.position;
    geo.attributes.uv = q.attributes.uv;
    geo.instanceCount = n;
    const cell = new Float32Array(n * 3),
      turn = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    turn.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) cell.set([i % C, (i / C) | 0, Math.random()], i * 3);
    geo.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 3));
    geo.setAttribute('turn', turn);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide,
      uniforms: { front: { value: tex(im) }, back: { value: tex(back) }, grid: { value: new THREE.Vector2(C, R) }, sweep: { value: -1 } },
      vertexShader: `attribute vec3 cell;attribute float turn;uniform vec2 grid;varying vec2 vF,vB;varying float vS,vL,vD;void main(){float a=turn*3.14159265;vec2 s=1./vec2(grid.y,grid.y);vec2 p=position.xy*s*1.004;vec2 c=(vec2(cell.x,grid.y-1.-cell.y)+.5)*s-vec2(grid.x/grid.y,1.)*.5;float f=sin(a);vec3 P=vec3(c.x+p.x*cos(a),c.y+p.y,p.x*sin(a)+f*(.05+.09*cell.z));vS=step(cos(a),0.);vL=f;vec2 b=vec2(cell.x,grid.y-1.-cell.y);vF=(b+uv)/grid;vB=(b+vec2(1.-uv.x,uv.y))/grid;vD=(cell.x+cell.y)/(grid.x+grid.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`,
      fragmentShader: `uniform sampler2D front,back;uniform float sweep;varying vec2 vF,vB;varying float vS,vL,vD;void main(){vec4 A=texture2D(front,vF),B=texture2D(back,vB);vec4 c=mix(A,B,vS);c.rgb+=c.rgb*vL*.9+vec3(1.,.35,.25)*vL*.16;c.rgb+=c.rgb*vec3(1.,.72,.62)*.55*exp(-pow((vD-sweep)*9.,2.))*(1.-vS);if(c.a<.01)discard;gl_FragColor=c;}`,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(mesh);
    const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 10);
    const size = () => {
      const w = cv.clientWidth,
        h = cv.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.position.z = 0.5 / Math.tan((12 * Math.PI) / 180);
      cam.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    size();
    // the canvas has the photo's exact proportions, so a pointer position maps straight to a tile
    const heat = new Float32Array(n),
      ptr = { x: -99, y: -99, lx: 0, ly: 0, t: -9 },
      host = box.closest('section');
    host.addEventListener(
      'pointermove',
      (e) => {
        const r = cv.getBoundingClientRect();
        ptr.x = ((e.clientX - r.left) / r.width) * C;
        ptr.y = ((e.clientY - r.top) / r.height) * R;
        ptr.t = performance.now();
        if (e.pointerType !== 'touch') {
          ptr.lx = (e.clientX / innerWidth) * 2 - 1;
          ptr.ly = (e.clientY / innerHeight) * 2 - 1;
        }
      },
      { signal: ac.signal },
    );
    let vis = true;
    const io = new IntersectionObserver((e) => (vis = e[0].isIntersecting));
    io.observe(host);
    let born = Infinity,
      last = performance.now(),
      wave = 9;
    begin.then(() => (born = performance.now()));
    box.classList.add('live');
    renderer.setAnimationLoop((now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!vis) return;
      const t = (performance.now() - born) / 1000,
        act = performance.now() - ptr.t < 220,
        since = (performance.now() - api.from) / 1000;
      wave += dt;
      if (wave > 9 && t > 5) wave = 0;
      for (let i = 0; i < n; i++) {
        const x = cell[i * 3],
          y = cell[i * 3 + 1],
          r = cell[i * 3 + 2];
        let v = 0;
        if (act) {
          const d = Math.hypot(x + 0.5 - ptr.x, y + 0.5 - ptr.y) + r * 0.9;
          v = d < 4.2 ? 1 : 0;
        }
        heat[i] = v > heat[i] ? damp(heat[i], v, 15, dt) : damp(heat[i], v, act ? 2.2 : 1.9, dt);
        const D = (x + (R - y)) / (C + R),
          intro = calm ? 1 : Math.min(1, Math.max(0, (t - 0.5 - D * 1.7 - r * 0.55) / 0.75)),
          o = Math.hypot(x - C / 2, y - R * 0.35) / C,
          m = Math.min(1, Math.max(0, (since - o * 1.1 - r * 0.15) / 0.5)),
          base = api.from ? (api.all ? m : 1 - m) : 0;
        let h = heat[i];
        h = h * h * (3 - 2 * h);
        const e = 1 - (1 - intro) ** 3,
          b = base * base * (3 - 2 * base);
        turn.array[i] = Math.max(1 - e, Math.abs(b - h));
      }
      turn.needsUpdate = true;
      mat.uniforms.sweep.value = calm ? -1 : (wave / 2.4) * 1.6 - 0.3;
      mesh.rotation.y = damp(mesh.rotation.y, calm ? 0 : ptr.lx * 0.13, 4, dt);
      mesh.rotation.x = damp(mesh.rotation.x, calm ? 0 : ptr.ly * 0.05, 4, dt);
      if (!calm) host.style.setProperty('--px', (mesh.rotation.y * -150).toFixed(2) + 'px');
      renderer.render(scene, cam);
    });
    stop = () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      geo.dispose();
      q.dispose();
      mat.uniforms.front.value.dispose();
      mat.uniforms.back.value.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }
  return api;
}
