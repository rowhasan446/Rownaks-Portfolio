// The cabinet and the console: one 3D scene that sits behind the page and shows through the open sections.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { drawerOf } from '../hash.js';
import { calm, clamp, damp, ease, isWide } from '../motion.js';
import { ofKind, skillNames } from '../text.js';
import { DEMO_COLORS, makeSims } from './sims.js';
import { dampV, paint, stage } from './stage.js';

const W = 1.56,
  H = 1.06,
  D = 2.5; // one drawer
const SW = 384,
  SH = 256; // the console screen
const mix = (a, b, k) => a + (b - a) * k;
const shade = (hex, k) => '#' + new THREE.Color(hex).lerp(new THREE.Color(k > 0 ? '#ffffff' : '#0d0407'), Math.abs(k)).getHexString();
const palette = (e) => DEMO_COLORS[e.demo] ?? [shade(e.col || '#7d2437', 0.86), shade(e.col || '#7d2437', -0.62), shade(e.col || '#7d2437', -0.12)];

export async function createRoom(canvas, items, on) {
  // One drawer for each project: a wide cabinet on a computer, a tall one on a phone. Spare drawers stay blank.
  const projects = ofKind(items, 'Project'),
    COLS = isWide() ? 5 : 3,
    ROWS = Math.max(4, Math.ceil(projects.length / COLS)),
    CW = COLS * W,
    CH = ROWS * H,
    TOP = CH / 2 + 0.1,
    lift = TOP - 1.69;
  const css = getComputedStyle(document.documentElement);
  const SANS = `${css.getPropertyValue('--sans') || 'Arial'},Arial,sans-serif`,
    PIXEL = `${css.getPropertyValue('--pixel') || 'monospace'},monospace`;
  await Promise.race([
    Promise.all([`700 40px ${SANS}`, `500 40px ${SANS}`, `16px ${PIXEL}`].map((f) => document.fonts.load(f))),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {});

  const S = stage(canvas, { bg: '#1b080e', env: 0.2 }),
    { scene, camera } = S;
  S.renderer.toneMappingExposure = 1.05;
  scene.fog = new THREE.Fog('#1b080e', 20, 40);
  const mat = (color, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const box = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 4, r);
  const add = (geo, m, parent, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const fit = (g, text, width, px, weight) => {
    do g.font = `${weight} ${px}px ${SANS}`;
    while (g.measureText(text).width > width && (px -= 3) > 14);
  };

  /* room and light */
  const steel = mat('#661e29', 0.42, 0.15),
    inner = mat('#2f0c15', 0.8),
    metal = mat('#efe6e4', 0.25, 1),
    wall = mat('#44181f', 0.95),
    dark = mat('#17090d', 0.5),
    shell = mat('#e6dad9', 0.42);
  add(new THREE.PlaneGeometry(90, 90), wall, scene, 0, -CH / 2 - 0.53, 0).rotation.x = -Math.PI / 2;
  add(new THREE.PlaneGeometry(90, 50), wall, scene, 0, 0, -D - 1.3);
  const lamp = new THREE.SpotLight('#ffe6d8', 620, 40, 0.52, 0.75, 2);
  lamp.position.set(-7, 10.5 + lift, 10);
  lamp.target.position.set(0.4, 0.6, -0.6);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.02;
  lamp.shadow.radius = 5;
  lamp.shadow.camera.near = 5;
  lamp.shadow.camera.far = 30;
  const rim = new THREE.PointLight('#ff6a4d', 26, 14, 2);
  rim.position.set(6, 3.4 + lift, -1.6);
  const glow = new THREE.PointLight('#ffffff', 0, 5, 2);
  scene.add(lamp, lamp.target, rim, glow);

  /* cabinet */
  for (const s of [1, -1]) add(box(CW + 0.16, 0.1, D + 0.1, 0.03), steel, scene, 0, s * (CH / 2 + 0.05), -D / 2);
  add(new THREE.BoxGeometry(CW - 0.5, 0.4, D - 0.5), inner, scene, 0, -CH / 2 - 0.3, -D / 2);
  for (let i = 0; i <= COLS; i++) add(new THREE.BoxGeometry(i % COLS ? 0.05 : 0.08, CH, D), steel, scene, -CW / 2 + i * W, 0, -D / 2 - 0.02);
  for (let i = 1; i < ROWS; i++) add(new THREE.BoxGeometry(CW, 0.04, D), steel, scene, 0, -CH / 2 + i * H, -D / 2 - 0.02);
  add(new THREE.BoxGeometry(CW, CH, 0.05), inner, scene, 0, 0, -D);

  const front = box(W - 0.045, H - 0.035, 0.09, 0.03),
    sideG = new THREE.BoxGeometry(0.03, H * 0.56, D - 0.3),
    baseG = new THREE.BoxGeometry(W - 0.2, 0.03, D - 0.3),
    backG = new THREE.BoxGeometry(W - 0.2, H * 0.56, 0.03);
  const frameG = box(1.34, 0.54, 0.03, 0.012),
    labelG = new THREE.PlaneGeometry(1.26, 0.46),
    pull = new THREE.CapsuleGeometry(0.032, 0.42, 6, 14),
    post = new THREE.CylinderGeometry(0.022, 0.022, 0.1, 10);

  // A title on one line, or split where the two halves are closest in length.
  const inTwo = (t) => {
    const words = t.split(' ');
    if (t.length < 11 || words.length < 2) return [t];
    const cuts = words.slice(1).map((_, n) => [words.slice(0, n + 1).join(' '), words.slice(n + 1).join(' ')]);
    return cuts.sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length))[0];
  };
  const drawers = Array.from({ length: COLS * ROWS }, (_, i) => {
    const g = new THREE.Group(),
      e = projects[i];
    g.position.set(-CW / 2 + W * ((i % COLS) + 0.5), CH / 2 - H * (Math.floor(i / COLS) + 0.5), 0);
    scene.add(g);
    add(front, steel, g, 0, 0, 0.05);
    for (const s of [-1, 1]) add(sideG, inner, g, s * (W / 2 - 0.1), -0.14, -D / 2 + 0.15);
    add(baseG, inner, g, 0, -0.41, -D / 2 + 0.15);
    add(backG, inner, g, 0, -0.14, -D + 0.3);
    add(frameG, metal, g, 0, 0.15, 0.1);
    const map = paint(1008, 368, (c, w, h) => {
      c.fillStyle = '#f7eef0';
      c.fillRect(0, 0, w, h);
      if (!e) return;
      c.fillStyle = e.col || '#7d2437';
      c.fillRect(0, 0, 34, h);
      c.fillStyle = '#260a12';
      c.textBaseline = 'middle';
      const lines = inTwo(e.title),
        long = lines.reduce((a, b) => (b.length > a.length ? b : a));
      fit(c, long, w - 130, lines.length > 1 ? 146 : 168, 700);
      lines.forEach((t, k) => c.fillText(t, 82, h / 2 + 8 + (k - (lines.length - 1) / 2) * 148));
    });
    const label = new THREE.MeshStandardMaterial({ map, roughness: 0.8 });
    add(labelG, label, g, 0, 0.15, 0.117).castShadow = false;
    add(pull, metal, g, 0, -0.29, 0.2).rotation.z = Math.PI / 2;
    for (const x of [-0.18, 0.18]) add(post, metal, g, x, -0.29, 0.14).rotation.x = Math.PI / 2;
    g.traverse((o) => {
      o.userData.drawer = i;
    });
    return { i, g, e, label, z: 0, v: 0 };
  });

  /* console */
  const stand = new THREE.Group(),
    dev = new THREE.Group();
  stand.scale.setScalar(0.66);
  stand.position.set(0.55, TOP, -1.05);
  stand.rotation.y = -0.08;
  dev.position.set(0, 1.5, 0);
  dev.rotation.x = -0.2;
  stand.add(dev);
  scene.add(stand);
  add(box(4.5, 2.7, 0.62, 0.2), shell, dev);
  add(box(4.5, 0.5, 0.74, 0.16), mat('#cdbfbf'), dev, 0, -1.13, 0);
  add(box(1.62, 0.1, 0.34, 0.03), dark, dev, -0.72, 1.33, 0);
  add(box(2.96, 2.02, 0.06, 0.1), dark, dev, -0.6, 0.12, 0.3);
  add(box(3.6, 0.34, 1.5, 0.12), dark, stand, 0, 0.17, -0.1);
  const screen = document.createElement('canvas'),
    g = screen.getContext('2d'),
    screenMap = new THREE.CanvasTexture(screen);
  screen.width = SW * 2;
  screen.height = SH * 2;
  g.scale(2, 2);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 8;
  screenMap.generateMipmaps = false;
  screenMap.minFilter = THREE.LinearFilter;
  const lcd = add(new THREE.PlaneGeometry(2.7, 1.8), new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false }), dev, -0.6, 0.12, 0.337);
  lcd.castShadow = false;
  const makeButton = (id, color, y, labelY) => {
    const o = add(new THREE.CylinderGeometry(0.26, 0.27, 0.2, 48), mat(color, 0.35), dev, 1.62, y, 0.36);
    o.rotation.x = Math.PI / 2;
    o.userData = { button: id, push: 0 };
    const map = paint(256, 128, (c, w, h) => {
      c.fillStyle = '#5a3a40';
      c.font = `750 74px ${SANS}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(id.toUpperCase(), w / 2, h / 2);
    });
    const letter = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshBasicMaterial({ transparent: true, map }));
    letter.position.set(1.62, labelY, 0.316);
    dev.add(letter);
    return o;
  };
  const buttons = { a: makeButton('a', '#ff4a2e', 0.52, 0.94), b: makeButton('b', '#260a12', -0.28, 0.13) };
  for (let i = 0; i < 6; i++) add(box(0.62, 0.035, 0.03, 0.012), mat('#a89696'), dev, 1.62, -0.78 - i * 0.075, i > 1 ? 0.372 : 0.312);

  /* a cartridge for each project */
  const body = box(1.16, 1.36, 0.2, 0.06),
    rib = box(0.05, 0.1, 0.22, 0.01),
    lip = box(0.86, 0.12, 0.22, 0.02),
    stickerG = new THREE.PlaneGeometry(0.98, 0.92);
  const pictures = {};
  const stickers = {
    kromo(x, p, q, r) {
      for (let n = 0; n < 5; n++) {
        x.fillStyle = n ? q : r;
        x.beginPath();
        x.arc(-176 + n * 88, 40 - n * 22, 32, 0, 7);
        x.fill();
      }
    },
    dialedger(x) {
      x.beginPath();
      x.arc(0, 10, 132, 0, 7);
      x.stroke();
      x.beginPath();
      x.ellipse(0, 10, 132, 42, 0, 0, 7);
      x.stroke();
      x.beginPath();
      x.moveTo(0, 10);
      x.lineTo(76, -84);
      x.stroke();
      x.beginPath();
      x.arc(76, -84, 26, 0, 7);
      x.fill();
    },
    interlock(x, p, q, r) {
      x.fillStyle = q;
      x.fillRect(-256, -34, 512, 88);
      x.fillRect(-44, -140, 88, 340);
      x.fillStyle = r;
      x.fillRect(-44, -34, 88, 88);
      x.fillStyle = p;
      x.fillRect(-200, -16, 92, 52);
    },
    moonstruck(x, p, q, r) {
      x.fillStyle = q;
      x.beginPath();
      x.arc(0, 20, 128, 0, 7);
      x.fill();
      x.strokeStyle = r;
      x.lineWidth = 7;
      for (let n = -2; n < 3; n++) {
        x.beginPath();
        x.moveTo(n * 40, -150);
        x.lineTo(n * 40, 200);
        x.stroke();
      }
    },
  };
  const carts = projects.map((e) => {
    const o = new THREE.Group(),
      plastic = mat(e.col || '#7d2437', 0.4);
    add(body, plastic, o);
    add(lip, dark, o, 0, -0.64, 0);
    for (const x of [-1, 1]) for (let j = 0; j < 3; j++) add(rib, plastic, o, x * 0.575, 0.46 - j * 0.15, 0);
    const sticker = paint(512, 480, (x, w, h) => {
      const [p, q, r] = palette(e),
        im = pictures[e.img];
      x.fillStyle = p;
      x.fillRect(0, 0, w, h);
      x.fillStyle = q;
      fit(x, e.title, 440, 74, 750);
      x.fillText(e.title, 34, 98);
      x.save();
      x.translate(w / 2, 292);
      x.strokeStyle = q;
      x.fillStyle = r;
      x.lineWidth = 16;
      if (stickers[e.demo]) stickers[e.demo](x, p, q, r);
      else if (im?.ok) {
        const s = Math.max(512 / im.width, 340 / im.height);
        x.beginPath();
        x.rect(-256, -152, 512, 340);
        x.clip();
        x.drawImage(im, (-im.width * s) / 2, -152, im.width * s, im.height * s);
      } else
        for (let n = 0; n < 6; n++) {
          const bar = 60 + drawerOf(e.title + n) * 18;
          x.fillStyle = n % 2 ? q : r;
          x.fillRect(-222 + n * 76, 150 - bar, 56, bar);
        }
      x.restore();
    });
    add(stickerG, new THREE.MeshStandardMaterial({ map: sticker, roughness: 0.5 }), o, 0, 0.12, 0.103).castShadow = false;
    o.traverse((m) => {
      m.userData.cart = e.key;
    });
    scene.add(o);
    const drawer = drawers.find((d) => d.e === e);
    if (e.img) {
      const im = (pictures[e.img] = new Image());
      im.onload = () => {
        im.ok = true;
        sticker.redraw();
      };
      im.src = e.img;
    }
    return { e, o, drawer, t: 0, rise: 0, size: 0.56 };
  });

  /* what the page tells the scene */
  let time = 0,
    cur = null,
    sim = null,
    bootAt = 0,
    open = null, // the key of the project whose drawer is open
    hinted = null,
    pointed = null,
    shown = null, // the keys a filter leaves, or null for all
    mail = -1,
    view = 0,
    arrived = null;
  const sims = makeSims(g, SW, SH, () => time, PIXEL);
  const press = (id) => {
    buttons[id].userData.push = 1;
    if (sim && time > bootAt + 0.9) sim[id]();
  };
  const setProject = (key) => {
    const c = carts.find((k) => k.e.key === key) ?? null;
    if (c === cur) return;
    cur = c;
    if (!c) return void (sim = null);
    bootAt = calm ? time : Infinity;
    const names = skillNames(items, c.e.stack),
      im = pictures[c.e.img];
    if (sims[c.e.demo] && c.e.demo !== 'shot') sim = sims[c.e.demo]();
    else {
      const sheet = sims.shot(c.e, null, names),
        shot = im && sims.shot(c.e, im, names);
      const now = () => (im?.ok ? shot : sheet);
      sim = { a: () => now().a(), b: () => now().b(), draw: (p, dt) => now().draw(p, dt) };
    }
  };

  /* pointer and keys */
  const targets = [...drawers.map((d) => d.g), ...carts.map((c) => c.o), buttons.a, buttons.b, lcd];
  S.onClick(() => {
    const hit = S.pick(targets),
      u = hit?.userData;
    if (!hit) return on.close();
    if (u.button) return press(u.button);
    const inCabinet = view < 0.5;
    if (hit === lcd) return inCabinet || !cur ? on.play(open ?? projects[0]?.key) : press('a');
    const key = u.cart ?? drawers[u.drawer].e?.key;
    if (!key) return;
    if (!inCabinet || (u.cart && key === open)) on.play(key);
    else if (key === open) on.close();
    else on.show(key);
  });
  addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || view < 0.6 || view > 1.4) return;
      const k = e.key.toLowerCase();
      if (k === 'a' || k === 'b') press(k);
    },
    { signal: S.signal },
  );

  /* motion */
  const el = (id) => document.getElementById(id),
    cabinet = el('projects'),
    play = el('console'),
    contact = el('contact'),
    after = play.nextElementSibling;
  const cam = new THREE.Vector3(-3, 2, 11),
    aim = new THREE.Vector3(0, 0.8, 0),
    camTo = new THREE.Vector3(),
    aimTo = new THREE.Vector3();
  const above = new THREE.Vector3(),
    seat = new THREE.Vector3(),
    home = new THREE.Vector3(),
    v = new THREE.Vector3(),
    shift = [0.2, 0],
    shiftTo = [0, 0];
  let placed = false;

  function moveDrawers(dt) {
    const since = arrived === null ? -1 : (performance.now() - arrived) / 1000 - 0.2;
    for (const d of drawers) {
      const w = since - ((d.i % COLS) + Math.floor(d.i / COLS)) * 0.09,
        wave = !calm && w > 0 && w < 1.1 ? Math.sin((w / 1.1) * Math.PI) * 1.05 : 0;
      const busy = carts.some((c) => c.drawer === d && c.t > 0 && c.t < 0.5),
        isOpen = !!d.e && d.e.key === open && view < 0.5,
        near = !!d.e && (d.e.key === pointed || d.e.key === hinted),
        match = !shown || shown.includes(d.e?.key);
      const to = isOpen ? 1.95 : busy ? 1.7 : d.i === mail ? 1.5 : Math.max(wave, near ? 0.8 : shown && match ? 0.42 : 0);
      d.near = near;
      d.open = isOpen;
      d.label.color.setScalar(damp(d.label.color.r, match ? 1 : 0.3, 6, dt));
      d.v += ((to - d.z) * 95 - d.v * 15) * dt;
      d.z = calm ? to : d.z + d.v * dt;
      d.g.position.z = d.z;
    }
  }

  // A cartridge waits in its drawer, rises, flies over and drops into the slot. t runs from 0 to 1.
  function moveCarts(dt) {
    stand.updateMatrixWorld(true);
    dev.localToWorld(above.set(-0.72, 3, 0));
    dev.localToWorld(seat.set(-0.72, 1.72, 0));
    for (const c of carts) {
      const d = c.drawer,
        active = c === cur && !d.open, // an open drawer calls its cartridge back
        was = c.t;
      c.t = calm ? +active : clamp(c.t + ((active ? 1 : -1) * dt) / 1.2);
      if (active && c.t === 1 && (was < 1 || bootAt === Infinity)) bootAt = time;
      c.rise = damp(c.rise, d.open ? 0.86 : d.near ? 0.3 : 0, 7, dt);
      c.size = damp(c.size, d.open ? 0.86 : 0.56, 7, dt);
      home.set(d.g.position.x, d.g.position.y - 0.06 + c.rise, d.g.position.z - 0.42);
      const { o, t } = c;
      let size = c.size,
        rx = d.open ? -0.24 : -0.06,
        ry = 0;
      v.copy(home);
      v.y += 1.15;
      v.z += 0.35;
      if (t < 0.22) o.position.copy(home);
      else if (t < 0.42) {
        const k = ease((t - 0.22) / 0.2);
        o.position.lerpVectors(home, v, k);
        size = mix(c.size, 0.66, k);
      } else if (t < 0.84) {
        const k = ease((t - 0.42) / 0.42),
          arc = Math.sin(k * Math.PI);
        o.position.lerpVectors(v, above, k);
        o.position.z += arc * 0.9;
        o.position.y += arc * 0.5;
        size = 0.66;
        rx = -0.2;
        ry = arc * -1.1 - 0.08 * k;
      } else {
        o.position.lerpVectors(above, seat, 1 - (1 - (t - 0.84) / 0.16) ** 3);
        size = 0.66;
        rx = -0.2;
        ry = -0.08;
      }
      o.scale.setScalar(size);
      o.rotation.set(rx, ry, 0);
      o.visible = t > 0 || d.z > 0.02;
    }
  }

  function drawScreen(dt) {
    const since = time - bootAt,
      ready = cur && since >= 0,
      colors = ready ? palette(cur.e) : ['#3a121d', '#ffb3a3', '#ffb3a3'];
    dev.position.y = 1.5 - (ready && !calm ? Math.exp(-since * 9) * Math.cos(since * 30) * 0.03 : 0);
    for (const b of Object.values(buttons)) {
      b.userData.push *= Math.exp(-9 * dt);
      b.position.z = 0.36 - b.userData.push * 0.09;
    }
    g.fillStyle = colors[0];
    g.fillRect(0, 0, SW, SH);
    g.fillStyle = colors[1];
    g.textAlign = 'center';
    g.font = `24px ${PIXEL}`;
    if (!ready) {
      g.fillText(cur ? 'Loading' : 'Hello', SW / 2, 118);
      g.font = `11px ${PIXEL}`;
      if (time % 1.2 < 0.8) g.fillText(cur ? 'Finding the cartridge' : `${carts.length} projects to play`, SW / 2, 146);
    } else if (since < 0.9 && !calm) g.fillText(cur.e.title, SW / 2, -20 + 150 * Math.min(1, since / 0.7));
    else {
      g.save();
      sim.draw(colors, dt);
      g.restore();
    }
    screenMap.needsUpdate = true;
    dev.localToWorld(v.set(-0.6, 0.12, 1.4));
    glow.position.copy(v);
    glow.color.set(colors[0]);
    glow.intensity = damp(glow.intensity, ready ? 5 : 2.5, 5, dt);
  }

  function moveCamera(dt) {
    const wide = isWide(),
      z = Math.max(1, 1.62 / camera.aspect),
      at = view < 0.3 && drawers.find((d) => d.open)?.g.position;
    if (view === 2) {
      aimTo.set(0.2, TOP - 0.84, -0.4);
      camTo.set(wide ? 5.8 : 4.6, TOP + 1.91, wide ? 11 * z : 15);
      shiftTo[0] = wide ? 0.2 : 0;
      shiftTo[1] = wide ? 0 : -0.24;
    } else if (at) {
      aimTo.set(at.x, at.y + (wide ? 0.55 : 0.5), 1.2);
      camTo.set(at.x - (wide ? 1.5 : 1), at.y + 2.5, wide ? 7.6 : 11.2);
      shiftTo[0] = wide ? 0.18 : 0;
      shiftTo[1] = wide ? 0 : -0.3;
    } else {
      // far enough back for the whole cabinet to fit beside the list, or under the phone's search bar
      const k = ease(view),
        lens = 2 * Math.tan((camera.fov * Math.PI) / 360),
        far = wide ? Math.max((CW * 1.1) / (0.64 * camera.aspect), CH + 2.4) / lens : Math.max((CW * 1.05) / camera.aspect, (CH + 0.3) / 0.6) / lens;
      aimTo.set(mix(0, 0.5, k), mix(wide ? 0.85 : 0, TOP + (wide ? 0.92 : 0.95), k), mix(0, -0.9, k));
      camTo.set(mix(wide ? -0.2 * far : 0, -0.7, k), mix(wide ? 0.85 + 0.1 * far : 0.6, TOP + 1.9, k), mix(far, wide ? 5.7 * z : 9.6, k));
      shiftTo[0] = wide ? mix(0.17, 0.19, k) : 0;
      shiftTo[1] = wide ? 0 : mix(0.06, -0.22, k);
    }
    camTo.x += S.look.x * 0.5;
    camTo.y += S.look.y * 0.3;
    if (!placed && view > 0) {
      cam.copy(camTo);
      aim.copy(aimTo);
    }
    placed = true;
    const speed = view > 0 && view < 1 ? 7 : 3.4,
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    dampV(cam, camTo, speed, dt);
    dampV(aim, aimTo, speed, dt);
    shift[0] = damp(shift[0], shiftTo[0], 5, dt);
    shift[1] = damp(shift[1], shiftTo[1], 5, dt);
    camera.setViewOffset(w, h, -shift[0] * w, -shift[1] * h, w, h);
    camera.position.copy(cam);
    camera.lookAt(aim);
  }

  await S.renderer.compileAsync(scene, camera).catch(() => {});
  S.run((dt, t) => {
    time = t;
    const h = innerHeight,
      y = scrollY,
      top = cabinet.offsetTop,
      end = contact.offsetTop;
    if (isWide()) {
      view = y > end - h ? 2 : clamp((y - top) / (play.offsetTop - top));
      if (y < top - h || (y >= after.offsetTop && y < end - h)) return false; // hidden behind solid sections: skip the work
    } else {
      const to = { projects: 0, console: 1, contact: 2 }[on.screen()]; // one section at a time, so glide between viewpoints
      if (to === undefined || (to === 0 && y > h)) return false;
      view = to === 2 || view === 2 || Math.abs(to - view) < 0.004 ? to : damp(view, to, 6, dt);
    }
    if (arrived === null && (!isWide() || y > top - h * 0.45)) arrived = performance.now();
    const hit = S.pick(targets),
      u = hit?.userData,
      over = view < 0.5 && u ? (u.cart ?? drawers[u.drawer]?.e?.key ?? null) : null;
    if (over !== pointed) on.hover((pointed = over));
    canvas.style.cursor = hit && (u.drawer === undefined || drawers[u.drawer].e) ? 'pointer' : '';
    moveDrawers(dt);
    moveCarts(dt);
    drawScreen(dt);
    moveCamera(dt);
  });

  return {
    press,
    setProject,
    setOpen(key) {
      open = key;
    },
    hint(key) {
      hinted = key;
    },
    setShown(keys) {
      shown = keys;
    },
    mail(i) {
      mail = i;
    },
    dispose: S.dispose,
  };
}
