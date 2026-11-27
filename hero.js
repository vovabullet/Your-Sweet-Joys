/* Hero: piping a cream shell border around a cake on a turning stand */
(() => {
  const cv = document.getElementById('heroCanvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SCHEMES = [
    { top: [232, 160, 176], side: [226, 150, 168], cream: [255, 247, 238], top2: [244, 196, 205], velour: 0.32, gloss: 0, topping: 'rasp' },
    { top: [92, 52, 38], side: [104, 60, 44], cream: [244, 220, 190], top2: [132, 80, 58], velour: 0.08, gloss: 0.5, topping: 'gold' },
    { top: [205, 222, 183], side: [246, 238, 224], cream: [246, 182, 196], top2: [226, 238, 208], velour: 0.18, gloss: 0, topping: 'pearl' },
  ];
  const K = 0.44;           // ellipse squash (camera tilt)
  const N = 34;             // shells in the ring
  const TR = 4.8;           // seconds for full ring
  const DTS = TR / N;
  const T0 = 0.9;           // piping start
  const A0 = Math.PI * 0.3; // fixed nozzle angle on screen (front-right)
  const M = 7;              // toppings
  const CYCLE = T0 + TR + 4.6;
  const FADE = 0.7;

  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 100, hS = 60;
  let scheme = 0, T = 0, phi = 0, last = 0, running = false, visible = true;
  let shells = [], toppings = [];
  const sprites = {};

  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const WHITE = [255, 255, 255], BLACK = [40, 18, 12];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOut = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const bounce = t => {
    t = clamp(t, 0, 1);
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375;
    return n * (t -= 2.625 / d) * t + .984375;
  };

  // velour speckle texture
  const noise = document.createElement('canvas');
  noise.width = noise.height = 256;
  (() => {
    const n = noise.getContext('2d');
    for (let i = 0; i < 5200; i++) {
      const l = Math.random() < .5;
      n.fillStyle = l ? `rgba(255,255,255,${Math.random() * .5})` : `rgba(60,20,20,${Math.random() * .35})`;
      n.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 1.6 + .4, Math.random() * 1.6 + .4);
    }
  })();

  function makeSprite(type, r) {
    const key = type + '_' + Math.round(r);
    if (sprites[key]) return sprites[key];
    const s = 2, c = document.createElement('canvas');
    c.width = c.height = Math.ceil(r * 2.6 * s);
    const g = c.getContext('2d');
    g.scale(s, s);
    const o = r * 1.3;
    if (type === 'rasp') {
      const base = g.createRadialGradient(o - r * .3, o - r * .4, r * .1, o, o, r);
      base.addColorStop(0, '#d8324f'); base.addColorStop(1, '#6e0f22');
      g.fillStyle = base; g.beginPath(); g.arc(o, o, r, 0, 7); g.fill();
      const dr = r * .26;
      for (let y = -r; y <= r; y += dr * 1.55) {
        for (let x = -r; x <= r; x += dr * 1.7) {
          const xx = x + ((Math.round(y / (dr * 1.55)) & 1) ? dr * .85 : 0);
          const d = Math.hypot(xx, y);
          if (d > r * .92) continue;
          const sc = 1 - (d / r) * .45;
          const px = o + xx, py = o + y, rr = dr * sc;
          const gg = g.createRadialGradient(px - rr * .35, py - rr * .4, rr * .1, px, py, rr);
          gg.addColorStop(0, '#ff7c90'); gg.addColorStop(.45, '#d2213f'); gg.addColorStop(1, '#7a0d22');
          g.fillStyle = gg; g.beginPath(); g.arc(px, py, rr, 0, 7); g.fill();
          g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(px - rr * .35, py - rr * .4, rr * .22, 0, 7); g.fill();
        }
      }
    } else {
      const gold = type === 'gold';
      const gg = g.createRadialGradient(o - r * .35, o - r * .45, r * .05, o, o, r);
      if (gold) { gg.addColorStop(0, '#fff3c4'); gg.addColorStop(.35, '#e3b552'); gg.addColorStop(.8, '#9a6a1c'); gg.addColorStop(1, '#5d3d0e'); }
      else { gg.addColorStop(0, '#ffffff'); gg.addColorStop(.5, '#f6efe8'); gg.addColorStop(1, '#c9b9ad'); }
      g.fillStyle = gg; g.beginPath(); g.arc(o, o, r, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(o - r * .38, o - r * .45, r * .22, r * .14, -.6, 0, 7); g.fill();
    }
    sprites[key] = { c, o, s };
    return sprites[key];
  }

  function layout() {
    const rect = cv.getBoundingClientRect();
    W = rect.width; H = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (W > 900) {
      const tx = document.querySelector('.hero__text');
      const tr = tx ? tx.getBoundingClientRect().right - rect.left : W * .45;
      const avail = W - tr - 40;
      R = Math.max(120, Math.min(H * .3, avail / 2.7, 330));
      cx = tr + avail / 2 + 10;
      cy = H / 2 - R * .14;
    } else {
      R = Math.min(W * .3, 200);
      cx = W / 2;
      cy = R * .95 + 36;
    }
    hS = R * .62;
  }

  function reset() {
    shells = []; toppings = [];
    for (let i = 0; i < M; i++) toppings.push({ la: (i / M) * Math.PI * 2 + .2, t0: T0 + TR + .6 + i * .14, rr: .56 });
  }

  function omega(t) {
    const full = Math.PI * 2 / TR;
    if (t < T0) return full * (.25 + .75 * easeInOut(t / T0));
    if (t < T0 + TR) return full;
    return .32 + (full - .32) * (1 - easeOut((t - T0 - TR) / 1.6));
  }

  function step(dt) {
    T += dt;
    phi += omega(T) * dt;
    // deposit shells exactly on schedule
    while (shells.length < N && T >= T0 + shells.length * DTS) {
      const i = shells.length, td = T0 + i * DTS;
      // phi at deposit time (approx: back out from current using constant speed)
      const phiAt = phi - (T - td) * (Math.PI * 2 / TR);
      shells.push({ la: A0 - phiAt, t0: td });
    }
    if (T > CYCLE + FADE) {
      T = 0; scheme = (scheme + 1) % SCHEMES.length; reset();
    }
  }

  /* ---------- drawing ---------- */
  function plate(alpha) {
    const py = cy + hS + R * .03, pr = R * 1.24;
    ctx.save();
    ctx.globalAlpha = alpha;
    let g = ctx.createRadialGradient(cx, py + pr * K * .3, pr * .2, cx, py + pr * K * .3, pr * 1.25);
    g.addColorStop(0, 'rgba(90,45,30,.22)'); g.addColorStop(1, 'rgba(90,45,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, py + pr * K * .45, pr * 1.3, pr * K * 1.3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#d9cfc7';
    ctx.beginPath(); ctx.ellipse(cx, py + R * .045, pr, pr * K, 0, 0, 7); ctx.fill();
    g = ctx.createLinearGradient(cx - pr, py, cx + pr, py);
    g.addColorStop(0, '#f4eee9'); g.addColorStop(.4, '#ffffff'); g.addColorStop(1, '#e9e1da');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, py, pr, pr * K, 0, 0, 7); ctx.fill();
    ctx.restore();
  }

  function cake(sc, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // shadow on plate
    ctx.fillStyle = 'rgba(70,35,25,.18)';
    ctx.beginPath(); ctx.ellipse(cx + R * .04, cy + hS + R * .02, R * 1.03, R * K * 1.05, 0, 0, 7); ctx.fill();
    // side
    ctx.beginPath();
    ctx.moveTo(cx - R, cy);
    ctx.lineTo(cx - R, cy + hS);
    ctx.ellipse(cx, cy + hS, R, R * K, 0, Math.PI, 0, true);
    ctx.lineTo(cx + R, cy);
    ctx.ellipse(cx, cy, R, R * K, 0, 0, Math.PI, false);
    ctx.closePath();
    let g = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
    g.addColorStop(0, rgb(mix(sc.side, BLACK, .32)));
    g.addColorStop(.32, rgb(mix(sc.side, WHITE, .12)));
    g.addColorStop(.6, rgb(sc.side));
    g.addColorStop(1, rgb(mix(sc.side, BLACK, .4)));
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.globalAlpha = alpha * sc.velour;
    ctx.translate(cx, cy); ctx.translate(-(phi * R * .6) % 256, 0);
    ctx.fillStyle = ctx.createPattern(noise, 'repeat');
    ctx.fillRect(-R - 512, -R, R * 2 + 1024, hS + R * 2);
    ctx.restore();
    // subtle under-rim shade
    g = ctx.createLinearGradient(0, cy, 0, cy + hS * .5);
    g.addColorStop(0, 'rgba(60,25,20,.14)'); g.addColorStop(1, 'rgba(60,25,20,0)');
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, R, R * K, 0, 0, Math.PI); ctx.lineTo(cx - R, cy + hS); ctx.lineTo(cx + R, cy + hS); ctx.closePath();
    ctx.restore();

    // top
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(1, K);
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.clip();
    g = ctx.createRadialGradient(-R * .35, -R * .45, R * .1, 0, 0, R * 1.05);
    g.addColorStop(0, rgb(sc.top2)); g.addColorStop(.7, rgb(sc.top)); g.addColorStop(1, rgb(mix(sc.top, BLACK, .18)));
    ctx.fillStyle = g; ctx.fillRect(-R, -R, R * 2, R * 2);
    ctx.save(); ctx.rotate(phi); ctx.globalAlpha = alpha * sc.velour;
    ctx.fillStyle = ctx.createPattern(noise, 'repeat'); ctx.fillRect(-R * 1.5, -R * 1.5, R * 3, R * 3); ctx.restore();
    if (sc.gloss) {
      ctx.save(); ctx.rotate(phi * .0); ctx.globalAlpha = alpha * sc.gloss;
      g = ctx.createLinearGradient(-R, -R, R * .2, R * .2);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.45, 'rgba(255,235,220,.35)'); g.addColorStop(.55, 'rgba(255,235,220,.05)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-R, -R, R * 2, R * 2); ctx.restore();
    }
    ctx.restore();
    ctx.restore();
  }

  function rim(a) { return [cx + R * Math.cos(a), cy + R * K * Math.sin(a)]; }

  function teardrop(r) {
    ctx.beginPath();
    ctx.moveTo(-2.15 * r, 0);
    ctx.bezierCurveTo(-1.45 * r, -.2 * r, -.95 * r, -r, 0, -r);
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.bezierCurveTo(-.95 * r, r, -1.45 * r, .2 * r, -2.15 * r, 0);
    ctx.closePath();
  }

  function shell(s, now, sc, r, alpha) {
    const g = easeOut((now - s.t0) / (DTS * 1.7));
    if (g <= 0) return;
    const a = s.la + phi;
    const [bx, by] = rim(a);
    const rot = Math.atan2(Math.cos(a), -Math.sin(a)); // head toward previous shells
    const hgt = r * 1.05 * g;
    const L = 11;
    ctx.save();
    ctx.globalAlpha = alpha;
    // contact shadow
    ctx.save(); ctx.translate(bx, by + r * .1); ctx.scale(1, K); ctx.rotate(rot);
    ctx.fillStyle = 'rgba(50,20,15,.16)'; teardrop(r * 1.12 * g); ctx.fill(); ctx.restore();
    for (let j = 0; j < L; j++) {
      const t = j / (L - 1);
      const sz = r * g * (1 - .42 * Math.pow(t, 1.7));
      ctx.save();
      ctx.translate(bx, by - hgt * t);
      ctx.scale(1, K); ctx.rotate(rot);
      if (j < L - 1) {
        ctx.fillStyle = rgb(mix(mix(sc.cream, BLACK, .24), sc.cream, t * .9));
        teardrop(sz); ctx.fill();
      } else {
        // lit top with gradient + star-tip ridges
        const lx = -.35, ly = -.75;
        const ca = Math.cos(-rot), sa = Math.sin(-rot);
        const gx = (lx * ca - ly * sa) * sz, gy = (lx * sa + ly * ca) * sz;
        const gr = ctx.createRadialGradient(gx, gy, sz * .05, 0, 0, sz * 2.2);
        gr.addColorStop(0, rgb(mix(sc.cream, WHITE, .7)));
        gr.addColorStop(.5, rgb(sc.cream));
        gr.addColorStop(1, rgb(mix(sc.cream, BLACK, .12)));
        ctx.fillStyle = gr; teardrop(sz); ctx.fill();
        ctx.lineCap = 'round';
        for (let k = -2; k <= 2; k++) {
          const q = k / 2;
          ctx.beginPath();
          ctx.moveTo(-2 * sz, q * .08 * sz);
          ctx.quadraticCurveTo(-.85 * sz, q * 1.05 * sz, .78 * sz * Math.cos(q * 1.1), q * .8 * sz);
          ctx.strokeStyle = rgb(mix(sc.cream, BLACK, .35), .22); ctx.lineWidth = sz * .1; ctx.stroke();
          ctx.translate(-sz * .04, -sz * .05);
          ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = sz * .05; ctx.stroke();
          ctx.translate(sz * .04, sz * .05);
        }
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.beginPath(); ctx.ellipse(gx * .6, gy * .6, sz * .28, sz * .14, 0, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function topping(tp, now, sc, alpha) {
    const p = (now - tp.t0) / .75;
    if (p <= 0) return;
    const a = tp.la + phi;
    const bx = cx + R * tp.rr * Math.cos(a), by = cy + R * tp.rr * K * Math.sin(a);
    const rr = R * (sc.topping === 'rasp' ? .085 : .062) * (.92 + .08 * Math.sin(a));
    const drop = (1 - bounce(p)) * H * .55;
    const sp = makeSprite(sc.topping, rr);
    ctx.save();
    ctx.globalAlpha = alpha * clamp(p * 4, 0, 1);
    ctx.fillStyle = `rgba(50,20,15,${.22 * clamp(p * 1.5, 0, 1)})`;
    ctx.beginPath(); ctx.ellipse(bx + rr * .15, by + rr * .15, rr * 1.05, rr * K * 1.1, 0, 0, 7); ctx.fill();
    const w = sp.c.width / sp.s;
    ctx.drawImage(sp.c, bx - sp.o, by - rr * .9 - sp.o - drop, w, w);
    ctx.restore();
  }

  function bag(now, sc, r, alpha) {
    let k = 1;
    if (now < T0) k = easeOut(now / T0);
    const tEnd = T0 + TR;
    if (now > tEnd) k = 1 - easeInOut((now - tEnd - .1) / .7);
    if (k <= 0.001) return;
    const p = ((now - T0) / DTS) % 1;
    const piping = now > T0 && now < tEnd;
    const bob = piping ? Math.sin(p * Math.PI) * r * .3 : 0;
    const [nx, ny0] = rim(A0);
    const ny = ny0 - r * 1.4 - bob;
    const off = (1 - k) * R * 1.6;
    const ang = .42;
    const fill = 1 - .18 * clamp((now - T0) / TR, 0, 1);
    const tipL = r * 1.5, tipW0 = r * .5, tipW1 = r * 1.15;
    const bagL = R * 1.15, bagW = R * .46 * fill;

    ctx.save();
    ctx.globalAlpha = alpha * clamp(k * 1.5, 0, 1);
    ctx.translate(nx + off * .5, ny - off);
    ctx.rotate(ang);
    // cream stream
    if (piping) {
      ctx.fillStyle = rgb(sc.cream);
      ctx.beginPath(); ctx.ellipse(0, r * .25, r * .32, r * .5 + bob * .4, 0, 0, 7); ctx.fill();
    }
    // bag cone
    ctx.beginPath();
    ctx.moveTo(-tipW1 * .5, -tipL * .9);
    ctx.bezierCurveTo(-bagW * .55, -tipL - bagL * .35, -bagW * .62, -tipL - bagL * .8, -bagW * .3, -tipL - bagL);
    ctx.quadraticCurveTo(0, -tipL - bagL * 1.08, bagW * .3, -tipL - bagL);
    ctx.bezierCurveTo(bagW * .62, -tipL - bagL * .8, bagW * .55, -tipL - bagL * .35, tipW1 * .5, -tipL * .9);
    ctx.closePath();
    let g = ctx.createLinearGradient(-bagW * .6, 0, bagW * .6, 0);
    g.addColorStop(0, rgb(mix(sc.cream, BLACK, .2)));
    g.addColorStop(.35, rgb(mix(sc.cream, WHITE, .35)));
    g.addColorStop(.7, rgb(sc.cream));
    g.addColorStop(1, rgb(mix(sc.cream, BLACK, .28)));
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(1, r * .08); ctx.stroke();
    // plastic sheen
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.ellipse(-bagW * .18, -tipL - bagL * .5, bagW * .07, bagL * .42, -.05, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.ellipse(bagW * .2, -tipL - bagL * .55, bagW * .04, bagL * .3, .05, 0, 7); ctx.fill();
    ctx.restore();
    // twisted end
    ctx.fillStyle = 'rgba(245,235,228,.95)';
    ctx.beginPath(); ctx.ellipse(0, -tipL - bagL - r * .35, r * .55, r * .8, 0, 0, 7); ctx.fill();
    // metal star tip
    ctx.beginPath();
    ctx.moveTo(-tipW0 * .5, 0); ctx.lineTo(-tipW1 * .5, -tipL); ctx.lineTo(tipW1 * .5, -tipL); ctx.lineTo(tipW0 * .5, 0); ctx.closePath();
    g = ctx.createLinearGradient(-tipW1 * .5, 0, tipW1 * .5, 0);
    g.addColorStop(0, '#7d7a78'); g.addColorStop(.3, '#f5f3f0'); g.addColorStop(.55, '#b9b5b1'); g.addColorStop(1, '#5d5a58');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(60,55,50,.35)'; ctx.lineWidth = Math.max(.6, r * .04);
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * tipW0 * .18, 0); ctx.lineTo(i * tipW1 * .18, -tipL); ctx.stroke(); }
    ctx.fillStyle = '#4f4b48';
    ctx.beginPath(); ctx.ellipse(0, 0, tipW0 * .5, tipW0 * .2, 0, 0, 7); ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const sc = SCHEMES[scheme];
    let alpha = 1;
    if (T > CYCLE) alpha = 1 - clamp((T - CYCLE) / FADE, 0, 1);
    if (T < .45) alpha = Math.min(alpha, easeOut(T / .45));
    plate(alpha);
    cake(sc, alpha);
    const r = (Math.PI * 2 * R / N) * .5;
    // depth-sort shells + toppings
    const items = [];
    for (const s of shells) items.push({ y: Math.sin(s.la + phi), f: () => shell(s, T, sc, r, alpha) });
    for (const tp of toppings) if (T > tp.t0) items.push({ y: Math.sin(tp.la + phi) * tp.rr - .01, f: () => topping(tp, T, sc, alpha) });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.f();
    bag(T, sc, r, alpha);
  }

  function frame(ts) {
    if (!running) return;
    const dt = last ? Math.min((ts - last) / 1000, 1 / 20) : 0;
    last = ts;
    step(dt);
    draw();
    requestAnimationFrame(frame);
  }
  function start() { if (running || reduce) return; running = true; last = 0; requestAnimationFrame(frame); }
  function stop() { running = false; }

  layout(); reset();
  if (reduce) {
    // render a finished, decorated cake once
    for (let i = 0; i < 400; i++) step((T0 + TR + 2.5) / 400);
    draw();
  } else start();

  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { layout(); if (!running) draw(); }, 120); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible && !document.hidden ? start() : stop(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : (visible && start()); });
  if (document.fonts) document.fonts.ready.then(() => { layout(); });
})();
