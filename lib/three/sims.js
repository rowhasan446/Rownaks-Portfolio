import { damp } from '../motion.js';

// background, ink and accent of each demo
export const DEMO_COLORS = {
  kromo: ['#d9f2ee', '#0b4a50', '#e0452a'],
  dialedger: ['#e9f0ff', '#1b2a63', '#d1366c'],
  interlock: ['#fff3c9', '#2a2410', '#e03c1f'],
  moonstruck: ['#3a0d1f', '#ffd68a', '#ff7f6e'],
};

// small playable versions of each project, drawn on a 384 by 256 screen
export function makeSims(g, SW, SH, clock, FONT) {
  const txt = (s, x, y, z = 8, al = 'left') => {
    g.font = `${z === 8 ? 11 : z}px ${FONT}`;
    g.textAlign = al;
    g.fillText(s, x, y);
  };
  const sims = {
    kromo() {
      let n = 7,
        left = false,
        sent = 0;
      const q = Array.from({ length: 6 }, (_, i) => ({ n: 7 + i, x: 24, y: 86 + i * 25, m: 0 }));
      return {
        a() {
          if (left) {
            left = false;
            q.forEach((p, i) => {
              p.n = n = 7 + i;
              p.m = 0;
            });
            n = 7;
            sent = 0;
            return;
          }
          q.shift();
          n++;
          q.push({ n: n + 5, x: 24, y: 250, m: 0 });
        },
        b() {
          if (!left) {
            left = true;
            sent = q.length - 1;
            q.forEach((p, i) => (p.m = i ? 1 : 0));
          }
        },
        draw([p, k, r], dt) {
          txt('Room 2 queue', 16, 26, 16);
          txt(left ? `${sent} patients texted and moved` : 'Doctor is in', 16, 46);
          g.fillRect(16, 56, 352, 2);
          txt('Today', 24, 74);
          txt('Tomorrow', 208, 74);
          q.forEach((o, i) => {
            o.x = damp(o.x, o.m ? 208 : 24, 5 - i * 0.5, dt);
            o.y = damp(o.y, 84 + i * 26, 8, dt);
            g.fillStyle = i || (left && o.m) ? k : r;
            g.fillRect(o.x, o.y, 144, 21);
            g.fillStyle = p;
            txt(`Serial ${o.n}`, o.x + 8, o.y + 14);
            txt(o.m ? `${9 + (i >> 1)}:${i % 2 ? '30' : '00'}` : i ? `${i * 12} min` : 'Now', o.x + 136, o.y + 14, 8, 'right');
            g.fillStyle = k;
          });
        },
      };
    },
    // the real ZFeatureMap (reps 2) fidelity for yes/no inputs, qubit by qubit
    dialedger() {
      const n = 6,
        names = ['Thirst', 'Weight loss', 'Weakness', 'Blurred sight', 'Slow healing', 'Itching'],
        bw = 0.25,
        h = Math.SQRT1_2;
      let x = [1, 0, 1, 1, 0, 0],
        y = [1, 1, 0, 1, 0, 1],
        i = 0;
      const shown = Array(n).fill(1);
      const state = (v) => {
        let a = [1, 0],
          b = [0, 0];
        const f = 2 * v * bw;
        for (let r = 0; r < 2; r++) {
          const na = [h * (a[0] + b[0]), h * (a[1] + b[1])],
            nb = [h * (a[0] - b[0]), h * (a[1] - b[1])],
            c = Math.cos(f),
            s = Math.sin(f);
          a = na;
          b = [nb[0] * c - nb[1] * s, nb[0] * s + nb[1] * c];
        }
        return [a, b];
      };
      const fid = (u, v) => {
        const [a, b] = state(u),
          [c, d] = state(v),
          re = a[0] * c[0] + a[1] * c[1] + b[0] * d[0] + b[1] * d[1],
          im = a[0] * c[1] - a[1] * c[0] + b[0] * d[1] - b[1] * d[0];
        return re * re + im * im;
      };
      return {
        a() {
          x[i] ^= 1;
          i = (i + 1) % n;
        },
        b() {
          y = y.map(() => +(Math.random() > 0.5));
        },
        draw([p, k, r], dt) {
          txt('Quantum kernel', 16, 26, 16);
          txt('How alike are two patients?', 16, 46);
          g.fillRect(16, 56, 352, 2);
          let all = 1;
          for (let q = 0; q < n; q++) {
            const X = 45 + q * 59,
              f = fid(x[q], y[q]);
            all *= f;
            shown[q] = damp(shown[q], x[q], 7, dt);
            g.strokeStyle = g.fillStyle = k;
            g.lineWidth = 2;
            [
              [104, shown[q], r],
              [158, y[q], k],
            ].forEach(([Y, v, c]) => {
              g.strokeStyle = k;
              g.beginPath();
              g.arc(X, Y, 19, 0, 7);
              g.stroke();
              const a = -Math.PI / 2 + v * 2;
              g.strokeStyle = g.fillStyle = c;
              g.beginPath();
              g.moveTo(X, Y);
              g.lineTo(X + 17 * Math.cos(a), Y + 17 * Math.sin(a));
              g.stroke();
              g.fillRect(X + 17 * Math.cos(a) - 3, Y + 17 * Math.sin(a) - 3, 6, 6);
            });
            if (q === i) {
              g.fillStyle = r;
              g.fillRect(X - 14, 128, 28, 3);
            }
          }
          g.fillStyle = r;
          txt('New', 16, 77);
          g.fillStyle = k;
          txt('Stored', 16, 190);
          txt('Next: ' + names[i], 368, 77, 8, 'right');
          txt(`Overlap ${(all * 100).toFixed(1)}%`, 16, 214, 16);
          g.strokeRect(16, 224, 352, 14);
          g.fillStyle = r;
          g.fillRect(18, 226, 348 * all, 10);
        },
      };
    },
    interlock() {
      let v = [],
        owner = null,
        id = 0,
        done = 0,
        auto = 0;
      const send = (d, e) => {
        if (v.filter((o) => o.d === d).length < 6) v.push({ d, e, p: -0.12, id: id++ });
      };
      send(0);
      send(1);
      return {
        a() {
          send(id % 2);
        },
        b() {
          send(+(Math.random() > 0.5), true);
        },
        draw([p, k, r], dt) {
          auto += dt;
          if (auto > 2.2 && v.length < 5) {
            auto = 0;
            send(id % 2);
          }
          if (owner && owner.p > 0.66) owner = null;
          if (!owner) {
            const w = v.filter((o) => o.p > 0.28 && o.p < 0.4).sort((a, b) => !!b.e - !!a.e || a.id - b.id),
              em = v.find((o) => o.e && o.p < 0.4);
            if (w[0] && (!em || w[0].e || w[0].d === em.d)) owner = w[0];
          }
          for (const o of v) {
            const ahead = v.filter((z) => z.d === o.d && z.p > o.p).sort((a, b) => a.p - b.p)[0],
              lim = Math.min(ahead ? ahead.p - 0.15 : 9, o !== owner && o.p < 0.4 ? 0.34 : 9);
            o.p = Math.max(o.p, Math.min(lim, o.p + dt * (o.e ? 0.34 : 0.2)));
          }
          v = v.filter((o) => o.p < 1.15 || (done++, 0));
          g.fillStyle = '#e3d391';
          g.fillRect(0, 118, SW, 54);
          g.fillRect(170, 58, 54, 198);
          g.fillStyle = owner ? r : '#fff9e2';
          g.fillRect(170, 118, 54, 54);
          for (const o of v) {
            const w = o.d ? 24 : 36,
              h = o.d ? 36 : 24,
              X = o.d ? 197 : o.p * SW + 10,
              Y = o.d ? 58 + o.p * 198 : 145;
            if (o.d && Y < 78) continue;
            g.fillStyle = o.e ? ((clock() * 6) % 2 < 1 ? r : '#fff') : k;
            g.fillRect(X - w / 2, Y - h / 2, w, h);
            g.fillStyle = o.e ? k : p;
            o.d ? g.fillRect(X - 8, Y + 8, 16, 5) : g.fillRect(X + 8, Y - 8, 5, 16);
          }
          g.fillStyle = p;
          g.fillRect(0, 0, SW, 58);
          g.fillStyle = k;
          txt('Junction A', 16, 26, 16);
          txt(owner ? (owner.e ? 'Ambulance has the junction' : 'One vehicle inside, others wait') : 'Junction is free', 16, 46);
          txt(`${done} passed`, 368, 26, 8, 'right');
        },
      };
    },
    moonstruck() {
      const s = Array.from({ length: 5 }, () => ({ a: 0, t: 0 }));
      let i = 0;
      const hit = (n) => {
        s[n].a = 15;
        s[n].t = 0;
      };
      hit(2);
      return {
        a() {
          hit(i++ % 5);
        },
        b() {
          s.forEach((_, n) => setTimeout(() => hit(n), n * 90));
        },
        draw([p, k, r], dt) {
          g.fillStyle = '#6b1a35';
          g.fillRect(0, 196, SW, 60);
          g.fillStyle = k;
          g.beginPath();
          g.arc(270, 126, 82, 0, 7);
          g.fill();
          g.fillStyle = p;
          g.beginPath();
          g.arc(238, 108, 72, 0, 7);
          g.fill();
          g.fillStyle = k;
          txt('Moonstruck', 16, 30, 16);
          txt('Melody', 16, 50, 16);
          txt('Pluck the tanpura', 16, 240);
          s.forEach((o, n) => {
            o.t += dt;
            o.a *= Math.exp(-1.7 * dt);
            const X = 60 + n * 34;
            g.strokeStyle = n === 2 ? r : k;
            g.lineWidth = 2;
            g.beginPath();
            for (let y = 68; y <= 220; y += 4) {
              const u = (y - 68) / 152,
                d = Math.sin(u * Math.PI) * o.a * Math.sin(o.t * (34 + n * 5));
              y === 68 ? g.moveTo(X, y) : g.lineTo(X + d, y);
            }
            g.stroke();
          });
        },
      };
    },
  };

  // projects without a simulation: their real screenshot, with a close-up and a spec sheet
  sims.shot = (e, img, names) => {
    let near = 0,
      z = 0,
      spec = !img,
      t = 0;
    return {
      a() {
        spec = false;
        near ^= 1;
      },
      b() {
        spec = !spec;
      },
      draw([p, k, r], dt) {
        t += dt;
        z = damp(z, near, 5, dt);
        if (img && !spec) {
          const s = Math.max(SW / img.width, SH / img.height) * (1 + z * 0.55),
            w = img.width * s,
            h = img.height * s;
          g.drawImage(img, (SW - w) * (0.5 - 0.5 * Math.cos(t * 0.35)), (SH - h) * 0.3, w, h);
          return;
        }
        txt(e.title, 16, 30, 16);
        g.fillRect(16, 42, 352, 2);
        let y = 66,
          l = '';
        for (const w of (e.text || '').split(/\s+/)) {
          if ((l + w).length > 42) {
            txt(l, 16, y);
            y += 18;
            l = '';
          }
          l += w + ' ';
        }
        txt(l, 16, y);
        y = 176;
        txt('Built with', 16, y);
        g.fillStyle = r;
        txt(names.slice(0, 3).join(', '), 16, y + 20, 8);
        txt(names.slice(3).join(', '), 16, y + 38, 8);
      },
    };
  };
  return sims;
}
