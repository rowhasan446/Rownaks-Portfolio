// One live drawing per role. Each returns { draw(ctx, width, height, time, dt, pointer), tap(x, y) }.
const cl = (x) => Math.min(1, Math.max(0, x)),
  out = (t) => 1 - (1 - cl(t)) ** 3,
  TAU = Math.PI * 2;
const rr = (c, x, y, w, h, r) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};
export const arts = {
  // a page building itself, asking the server for each piece
  browser() {
    let t0 = 0,
      now = 0;
    const B = [
      [0.05, 0.17, 0.9, 0.27, 0],
      [0.05, 0.5, 0.27, 0.24, 1],
      [0.365, 0.5, 0.27, 0.24, 0],
      [0.68, 0.5, 0.27, 0.24, 1],
      [0.05, 0.8, 0.56, 0.05, 2],
      [0.05, 0.89, 0.4, 0.05, 2],
      [0.74, 0.8, 0.21, 0.14, 0],
    ];
    return {
      tap() {
        t0 = now;
      },
      draw(c, w, h, t, dt, p) {
        now = t;
        if (t - t0 > 9) t0 = t;
        const s = t - t0,
          ox = p.x * 14,
          oy = p.y * 10,
          W = w * 0.7,
          H = Math.min(h * 0.62, W * 0.82),
          X = w * 0.08 + ox,
          Y = (h - H) * 0.32 + oy,
          u = Math.min(w, h);
        const sx = w * 0.7 - ox * 0.8,
          sy = h * 0.7 - oy,
          sw = w * 0.24,
          sh = u * 0.085;
        c.fillStyle = '#260a12';
        c.strokeStyle = '#260a12';
        c.lineWidth = 3;
        B.forEach((b, i) => {
          const q = (s - 0.3 - i * 0.45) / 0.7;
          if (q > 0 && q < 1) {
            const a = [sx + sw * 0.3, sy],
              z = [X + (b[0] + b[2] / 2) * W, Y + (b[1] + b[3] / 2) * H],
              e = q * q * (3 - 2 * q),
              mx = (a[0] + z[0]) / 2 + u * 0.12;
            const P = (k) => [(1 - k) ** 2 * a[0] + 2 * k * (1 - k) * mx + k * k * z[0], (1 - k) ** 2 * a[1] + 2 * k * (1 - k) * a[1] * 0.95 + k * k * z[1]];
            b.at = P(e);
          } else b.at = null;
        });
        rr(c, X, Y, W, H, 12);
        c.fillStyle = '#fff3ef';
        c.fill();
        c.save();
        rr(c, X, Y, W, H, 12);
        c.clip();
        c.fillStyle = '#260a12';
        c.fillRect(X, Y, W, H * 0.1);
        c.fillStyle = '#ff5a40';
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.arc(X + 20 + i * 18, Y + H * 0.05, 5, 0, TAU);
          c.fill();
        }
        c.restore();
        B.forEach((b, i) => {
          const x = X + b[0] * W,
            y = Y + b[1] * H,
            bw = b[2] * W,
            bh = b[3] * H,
            q = out((s - 1 - i * 0.45) / 0.5);
          c.lineWidth = 1.5;
          c.setLineDash([5, 5]);
          c.strokeStyle = '#d9a9a0';
          rr(c, x, y, bw, bh, 5);
          c.stroke();
          c.setLineDash([]);
          if (q > 0) {
            c.save();
            c.translate(x + bw / 2, y + bh / 2);
            c.scale(0.7 + 0.3 * q, 0.7 + 0.3 * q);
            c.globalAlpha = q;
            c.fillStyle = ['#ff5a40', '#4a1522', '#e2b9b2'][b[4]];
            rr(c, -bw / 2, -bh / 2, bw, bh, 5);
            c.fill();
            if (i === 0) {
              c.fillStyle = '#ffd9d1';
              c.beginPath();
              c.arc(bw * 0.28, 0, bh * 0.3, 0, TAU);
              c.fill();
              c.fillStyle = '#260a12';
              c.fillRect(-bw * 0.42, -bh * 0.22, bw * 0.4, bh * 0.16);
              c.fillRect(-bw * 0.42, bh * 0.06, bw * 0.26, bh * 0.1);
            }
            c.restore();
          }
        });
        for (let i = 0; i < 3; i++) {
          const y = sy + i * (sh + 7),
            lit = Math.sin(t * 7 + i * 2) > 0;
          rr(c, sx, y, sw, sh, 6);
          c.fillStyle = '#260a12';
          c.fill();
          c.fillStyle = lit ? '#ff5a40' : '#7d2437';
          c.beginPath();
          c.arc(sx + sh * 0.5, y + sh / 2, sh * 0.14, 0, TAU);
          c.fill();
          c.fillStyle = '#7d2437';
          for (let k = 0; k < 4; k++) c.fillRect(sx + sw * 0.42 + k * sw * 0.12, y + sh * 0.3, sw * 0.06, sh * 0.4);
        }
        B.forEach((b) => {
          if (!b.at) return;
          c.fillStyle = '#fff3ef';
          c.strokeStyle = '#260a12';
          c.lineWidth = 3;
          rr(c, b.at[0] - 11, b.at[1] - 11, 22, 22, 4);
          c.fill();
          c.stroke();
        });
      },
    };
  },
  // a working iris: the pointer opens it, a tap takes the shot
  lens() {
    let o = 0.5,
      shot = -9,
      now = 0;
    return {
      tap() {
        shot = now;
      },
      draw(c, w, h, t, dt, p) {
        now = t;
        const R = Math.min(w, h) * 0.43,
          cx = w / 2,
          cy = h / 2,
          near = p.on ? 1 - cl(Math.hypot(p.x, p.y) / 1.2) : 0.5 + 0.3 * Math.sin(t * 0.8),
          snap = t - shot < 0.5;
        o += ((snap ? 0.03 : 0.22 + near * 0.6) - o) * (1 - Math.exp(-(snap ? 22 : 5) * dt));
        const r = R * o,
          n = 9,
          tw = 0.5 + (1 - o) * 1.1 + p.x * 0.1;
        c.save();
        c.translate(cx, cy);
        c.fillStyle = '#2c0d16';
        c.beginPath();
        c.arc(0, 0, R * 1.13, 0, TAU);
        c.fill();
        c.strokeStyle = '#d9a9b0';
        c.lineWidth = 2;
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * TAU + tw * 0.5,
            l = i % 5 ? 1.09 : 1.06;
          c.beginPath();
          c.moveTo(Math.cos(a) * R * l, Math.sin(a) * R * l);
          c.lineTo(Math.cos(a) * R * 1.115, Math.sin(a) * R * 1.115);
          c.stroke();
        }
        c.beginPath();
        c.arc(0, 0, R, 0, TAU);
        c.clip();
        const g = c.createLinearGradient(0, -R, 0, R);
        g.addColorStop(0, '#451530');
        g.addColorStop(0.5, '#d6433f');
        g.addColorStop(0.72, '#ffb27a');
        c.fillStyle = g;
        c.fillRect(-R, -R, 2 * R, 2 * R);
        c.fillStyle = '#fff0d8';
        c.beginPath();
        c.arc(-p.x * 16 + R * 0.16, R * 0.02 - p.y * 10, R * 0.2, 0, TAU);
        c.fill();
        [
          ['#8c2a3f', 0.2, 24, 1.7],
          ['#4a1522', 0.33, 44, 2.6],
          ['#1b080e', 0.5, 80, 3.4],
        ].forEach(([k, y, m, f], j) => {
          c.fillStyle = k;
          c.beginPath();
          c.moveTo(-R, R);
          for (let x = -R; x <= R; x += 8)
            c.lineTo(x, R * y + Math.sin((x / R) * f + j * 2 + t * 0.05) * R * 0.1 + Math.sin((x / R) * f * 2.7 + j) * R * 0.04 - p.x * m * 0.1 * (x / R));
          c.lineTo(R, R);
          c.fill();
        });
        const V = (i) => [Math.cos((i / n) * TAU + tw) * r, Math.sin((i / n) * TAU + tw) * r],
          E = (i) => {
            const v = V(i),
              q = V(i + 1),
              dx = q[0] - v[0],
              dy = q[1] - v[1],
              l = Math.hypot(dx, dy) || 1,
              ux = -dx / l,
              uy = -dy / l,
              b = v[0] * ux + v[1] * uy,
              k = -b + Math.sqrt(Math.max(0, b * b - r * r + R * R * 1.02));
            return [v[0] + ux * k, v[1] + uy * k];
          };
        for (let i = 0; i < n; i++) {
          const v = V(i),
            q = V(i + 1),
            a = E(i),
            b = E(i + 1),
            s = 0.5 + 0.5 * Math.cos((i / n) * TAU + tw + 2.3);
          c.beginPath();
          c.moveTo(...v);
          c.lineTo(...a);
          c.arc(0, 0, R * 1.01, Math.atan2(a[1], a[0]), Math.atan2(b[1], b[0]));
          c.lineTo(...q);
          c.closePath();
          c.fillStyle = `rgb(${44 + s * 62},${22 + s * 34},${29 + s * 40})`;
          c.fill();
          c.strokeStyle = '#12050a';
          c.lineWidth = 2;
          c.stroke();
        }
        c.restore();
        const f = cl(1 - (t - shot - 0.18) / 0.4);
        if (t - shot > 0.18 && f > 0) {
          c.fillStyle = `rgba(255,243,235,${f * 0.75})`;
          c.fillRect(0, 0, w, h);
        }
      },
    };
  },
  // word of mouth: a breadth-first search across a crowd, started wherever you tap
  spread() {
    let N = [],
      sz = '',
      t0 = -9,
      now = 0,
      src = 0,
      W = 1,
      H = 1;
    const run = (s) => {
      src = s;
      t0 = now;
      N.forEach((o) => (o.d = -1));
      const q = [s];
      N[s].d = 0;
      N[s].from = -1;
      while (q.length) {
        const i = q.shift();
        for (const j of N[i].e)
          if (N[j].d < 0) {
            N[j].d = N[i].d + 1;
            N[j].from = i;
            q.push(j);
          }
      }
    };
    const near = (x, y) => N.reduce((b, o, i) => (Math.hypot(o.x - x, o.y - y) < Math.hypot(N[b].x - x, N[b].y - y) ? i : b), 0);
    const build = (w, h) => {
      N = [];
      const s = Math.max(46, Math.sqrt((w * h) / 95));
      let k = 5;
      const R = () => (k = (k * 16807) % 2147483647) / 2147483647;
      for (let y = s * 0.6; y < h - s * 0.3; y += s)
        for (let x = s * 0.6; x < w - s * 0.3; x += s) N.push({ x: x + (R() - 0.5) * s * 0.75, y: y + (R() - 0.5) * s * 0.75, r: 5 + R() * 6, e: [] });
      N.forEach((a, i) => {
        N.map((b, j) => [Math.hypot(a.x - b.x, a.y - b.y), j])
          .filter(([d, j]) => j !== i && d < s * 1.35)
          .sort((p, q) => p[0] - q[0])
          .slice(0, 4)
          .forEach(([, j]) => {
            if (!a.e.includes(j)) a.e.push(j);
            if (!N[j].e.includes(i)) N[j].e.push(i);
          });
      });
      run(near(w * 0.4, h * 0.5));
    };
    return {
      tap(x, y) {
        run(near(x, y));
      },
      draw(c, w, h, t, dt, p) {
        now = t;
        if (sz !== w + 'x' + h) {
          sz = w + 'x' + h;
          W = w;
          H = h;
          build(w, h);
        }
        if (t - t0 > 6) run(Math.floor((Math.sin(t) * 0.5 + 0.5) * (N.length - 1)));
        const s = (t - t0) * 3.4;
        c.lineWidth = 1.5;
        c.strokeStyle = '#dcc3c8';
        N.forEach((a, i) =>
          a.e.forEach((j) => {
            if (j > i) {
              c.beginPath();
              c.moveTo(a.x, a.y);
              c.lineTo(N[j].x, N[j].y);
              c.stroke();
            }
          }),
        );
        c.strokeStyle = '#ff5a40';
        c.lineWidth = 3;
        N.forEach((o) => {
          if (o.from >= 0) {
            const q = cl(s - o.d + 1),
              f = N[o.from];
            if (q > 0) {
              c.beginPath();
              c.moveTo(f.x, f.y);
              c.lineTo(f.x + (o.x - f.x) * q, f.y + (o.y - f.y) * q);
              c.stroke();
            }
          }
        });
        N.forEach((o, i) => {
          const q = o.d < 0 ? 0 : cl((s - o.d) * 2),
            pop = q > 0 && q < 1 ? Math.sin(q * Math.PI) * 6 : 0;
          c.fillStyle = i === src ? '#260a12' : q > 0 ? '#ff5a40' : '#a9808a';
          c.beginPath();
          c.arc(o.x, o.y, o.r + pop + (i === src ? 7 : 0), 0, TAU);
          c.fill();
        });
      },
    };
  },
  // a quicksort you can shuffle
  sort() {
    const n = 26;
    let A = [],
      S = [],
      hold = 0,
      acc = 0,
      hot = [];
    const mix = () => {
      A = Array.from({ length: n }, (_, i) => ({ v: i + 1, x: null }));
      for (let i = n - 1; i; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [A[i], A[j]] = [A[j], A[i]];
      }
      const b = A.map((o) => o.v);
      S = [];
      const q = (l, r) => {
        if (l >= r) return;
        const p = b[r];
        let i = l;
        for (let j = l; j < r; j++) {
          S.push([j, r, 0]);
          if (b[j] < p) {
            if (i !== j) {
              [b[i], b[j]] = [b[j], b[i]];
              S.push([i, j, 1]);
            }
            i++;
          }
        }
        [b[i], b[r]] = [b[r], b[i]];
        S.push([i, r, 1]);
        q(l, i - 1);
        q(i + 1, r);
      };
      q(0, n - 1);
      hold = 0;
      hot = [];
    };
    mix();
    return {
      tap: mix,
      draw(c, w, h, t, dt) {
        acc += dt;
        while (acc > 0.045) {
          acc -= 0.045;
          const s = S.shift();
          if (s) {
            hot = [s[0], s[1]];
            if (s[2]) [A[s[0]], A[s[1]]] = [A[s[1]], A[s[0]]];
          } else {
            hot = [];
            hold += 0.045;
            if (hold > 2.6) mix();
          }
        }
        const X = w * 0.07,
          W = (w * 0.86) / n,
          Y = h * 0.88;
        A.forEach((o, i) => {
          const x = X + i * W;
          o.x = o.x === null ? x : o.x + (x - o.x) * (1 - Math.exp(-16 * dt));
          const H = h * 0.74 * (o.v / n),
            done = !S.length && hold * 14 > i;
          c.fillStyle = hot.includes(i) ? '#fff3ef' : done ? '#ff5a40' : '#c4687b';
          rr(c, o.x + W * 0.12, Y - H, W * 0.76, H, 3);
          c.fill();
        });
      },
    };
  },
};
