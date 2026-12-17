// 木目・年輪・レーザー刻印・雪・火の粉の描画
(() => {
  const still = window.knStill;
  const TAU = Math.PI * 2;
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  // 画面に見えている間だけ動かす
  function loop(el, fn) {
    let on = false, id;
    const tick = t => { fn(t); if (on) id = requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(id);
      on = e.isIntersecting;
      if (on) id = requestAnimationFrame(tick);
    }).observe(el);
  }

  // 丸太の切り口
  function logSlice(g, size, seed, growth = 1, bark = true) {
    const r = rng(seed), c = size / 2, R = size * 0.47;
    const p1 = r() * TAU, p2 = r() * TAU;
    const edge = (rad, a) => rad * (1 + 0.018 * Math.sin(3 * a + p1) + 0.011 * Math.sin(7 * a + p2));
    const ring = rad => {
      g.beginPath();
      for (let i = 0; i <= 90; i++) {
        const a = i / 90 * TAU, d = edge(rad, a), off = (1 - rad / R) * size * 0.03;
        g.lineTo(c + off + Math.cos(a) * d, c - off * 0.6 + Math.sin(a) * d);
      }
      g.closePath();
    };
    const rad = R * growth;
    if (bark) { ring(rad * 1.04); g.fillStyle = '#4a3020'; g.fill(); }
    const grad = g.createRadialGradient(c, c, 0, c, c, rad);
    grad.addColorStop(0, '#b98555'); grad.addColorStop(0.55, '#d3a673'); grad.addColorStop(1, '#e6c597');
    ring(rad); g.fillStyle = grad; g.fill();
    g.save(); ring(rad); g.clip();
    for (let x = size * 0.012; x < rad; x += size * (0.006 + r() * 0.012)) {
      ring(x);
      g.strokeStyle = `rgba(105,62,30,${0.18 + r() * 0.35})`;
      g.lineWidth = size * (0.001 + r() * 0.004);
      g.stroke();
    }
    for (let i = 0; i < 900; i++) { // 放射組織と道管
      const a = r() * TAU, d = r() * rad, len = size * (0.004 + r() * 0.025);
      g.strokeStyle = i % 3 ? 'rgba(255,236,205,.28)' : 'rgba(90,50,22,.28)';
      g.lineWidth = size * 0.0014;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * d, c + Math.sin(a) * d);
      g.lineTo(c + Math.cos(a) * (d + len), c + Math.sin(a) * (d + len));
      g.stroke();
    }
    g.restore();
  }

  // 板の表面
  function plank(g, w, h, species, seed) {
    const base = { nara: ['#c99a64', '122,78,40'], tamo: ['#d8b783', '132,94,52'], kaba: ['#ead6b4', '165,128,88'], cherry: ['#bd7750', '110,52,30'], walnut: ['#7d563b', '40,20,10'] }[species];
    const r = rng(seed);
    g.fillStyle = base[0]; g.fillRect(0, 0, w, h);
    for (let y = -40; y < h + 40; y += 4 + r() * 16) {
      const ph = r() * TAU, amp = 4 + r() * 14;
      g.strokeStyle = `rgba(${base[1]},${0.12 + r() * 0.33})`;
      g.lineWidth = 0.6 + r() * 3;
      g.beginPath();
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * 4 + ph) * amp);
      g.stroke();
    }
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = `rgba(${base[1]},${r() * 0.4})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 9, 1);
    }
  }

  window.wood = { logSlice, plank, rng, make, HOKKAIDO: null };

  // ---- ヒーロー：年輪に北海道を焼き付ける ----
  const HOKKAIDO = [[141.94,45.52],[142.17,45.3],[142.59,44.94],[142.96,44.58],[143.35,44.36],[143.79,44.2],[144.27,44.02],[144.7,43.93],[145,44.02],[145.33,44.35],[145.2,44.1],[145.1,43.8],[145.07,43.6],[145.35,43.3],[145.82,43.38],[145.58,43.17],[145.12,43.07],[144.85,42.93],[144.37,42.98],[143.8,42.68],[143.32,42.15],[143.25,41.92],[143,42.05],[142.77,42.17],[142.38,42.33],[141.85,42.6],[141.4,42.62],[141.15,42.43],[140.97,42.3],[140.75,42.5],[140.48,42.57],[140.35,42.35],[140.47,42.18],[140.75,42.12],[141.18,41.81],[140.93,41.74],[140.72,41.76],[140.55,41.7],[140.25,41.42],[140.08,41.53],[140.11,41.87],[139.8,42.15],[139.85,42.45],[139.8,42.6],[140.02,42.7],[140.2,42.79],[140.35,42.97],[140.33,43.23],[140.34,43.33],[140.5,43.37],[140.8,43.2],[141,43.19],[141.35,43.17],[141.43,43.4],[141.35,43.7],[141.65,43.94],[141.7,44.35],[141.75,44.7],[141.78,44.95],[141.58,45.24],[141.67,45.41],[141.94,45.52]];
  window.wood.HOKKAIDO = HOKKAIDO;
  const slice = document.getElementById('slice');
  {
    const S = 900, g = slice.getContext('2d');
    slice.width = slice.height = S;
    const wood = make(S, S); logSlice(wood.getContext('2d'), S, 20);
    const burn = make(S, S), b = burn.getContext('2d');
    const pts = HOKKAIDO.map(([lon, lat]) => [S / 2 + (lon - 142.75) * 93, S / 2 - 25 - (lat - 43.45) * 128]);
    const asahi = [S / 2 + (142.37 - 142.75) * 93, S / 2 - 25 - (43.77 - 43.45) * 128];
    const segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      segs.push({ a: pts[i - 1], b: pts[i], len, at: total }); total += len;
    }
    const at = d => {
      const s = segs.find(s => d <= s.at + s.len) || segs[segs.length - 1];
      const k = Math.min(1, (d - s.at) / s.len);
      return [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k];
    };
    let done = 0, start = null, sparks = [], stamped = false;
    const scorch = (p, q) => {
      b.lineCap = 'round';
      for (const [w, col] of [[16, 'rgba(120,60,20,.18)'], [7, '#3b1b0a']]) {
        b.strokeStyle = col; b.lineWidth = w;
        b.beginPath(); b.moveTo(...p); b.lineTo(...q); b.stroke();
      }
    };
    const stamp = () => {
      b.fillStyle = '#3b1b0a'; b.textAlign = 'center';
      b.font = '600 30px "Shippori Mincho B1", serif';
      b.fillText('北日本木材', S / 2, S * 0.8);
    };
    // 旭川：最後に派手に焼き付ける（衝撃波・光の筋・火花・文字の拡大）。終わったら丸太に焼き込む
    let rev = null, settled = false;
    const stampAsahi = () => {
      b.fillStyle = '#3b1b0a'; b.textAlign = 'center';
      b.beginPath(); b.arc(...asahi, 11, 0, TAU); b.fill();
      b.font = '800 34px "Shippori Mincho B1", serif';
      b.fillText('旭川', asahi[0] + 6, asahi[1] + 52);
      settled = true;
    };
    const burst = () => {
      for (let i = 0; i < 130; i++) {
        const a = Math.random() * TAU, v = 2 + Math.random() * 10;
        sparks.push({ x: asahi[0], y: asahi[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 1 + Math.random() * 0.6, z: 3 + Math.random() * 4 });
      }
    };
    const flare = t => {
      const [ax, ay] = asahi, k = Math.min(1, (t - rev) / 1900), e = 1 - Math.pow(1 - k, 3);
      if (k < 0.22) { g.fillStyle = `rgba(255,190,110,${0.5 * (1 - k / 0.22)})`; g.fillRect(-30, -30, S + 60, S + 60); }
      for (let i = 0; i < 4; i++) { // 衝撃波
        const kk = k * 1.45 - i * 0.18; if (kk <= 0 || kk >= 1) continue;
        g.strokeStyle = `rgba(255,${150 + i * 25},80,${(1 - kk) * 0.95})`; g.lineWidth = 11 * (1 - kk) + 1.5;
        g.beginPath(); g.arc(ax, ay, (1 - Math.pow(1 - kk, 2)) * 340, 0, TAU); g.stroke();
      }
      if (k < 0.8) { // 回る光の筋
        const rk = k / 0.8;
        g.save(); g.translate(ax, ay); g.rotate(rk * 1.3);
        for (let i = 0; i < 18; i++) {
          g.rotate(TAU / 18);
          const len = (i % 2 ? 95 : 175) * Math.min(1, rk * 3) * (1 - rk * 0.3);
          const grad = g.createLinearGradient(0, 0, len, 0);
          grad.addColorStop(0, `rgba(255,225,160,${0.95 * (1 - rk)})`); grad.addColorStop(1, 'rgba(255,90,30,0)');
          g.fillStyle = grad; g.beginPath(); g.moveTo(0, -4); g.lineTo(len, 0); g.lineTo(0, 4); g.fill();
        }
        g.restore();
      }
      const core = g.createRadialGradient(ax, ay, 0, ax, ay, 40 + 90 * (1 - e));
      core.addColorStop(0, `rgba(255,255,235,${0.95 * (1 - k * 0.5)})`); core.addColorStop(0.35, 'rgba(255,150,60,.6)'); core.addColorStop(1, 'rgba(255,80,20,0)');
      g.fillStyle = core; g.beginPath(); g.arc(ax, ay, 130, 0, TAU); g.fill();
      if (k < 1) { // 熱い文字が大きく現れて、冷めて焼き色になる
        g.save(); g.translate(ax + 6, ay + 52); g.scale(1 + 1.7 * Math.pow(1 - e, 2), 1 + 1.7 * Math.pow(1 - e, 2));
        g.font = '800 34px "Shippori Mincho B1", serif'; g.textAlign = 'center';
        g.shadowColor = '#ff7a1a'; g.shadowBlur = 34;
        g.fillStyle = `rgba(255,${235 - 110 * k},${200 - 160 * k},${Math.min(1, e * 3) * (1 - k * 0.45)})`;
        g.fillText('旭川', 0, 0); g.restore();
      }
    };
    const pulse = t => { // 焼き終わった後も、旭川が脈打つ
      const [ax, ay] = asahi, pk = ((t - rev) / 2600) % 1;
      g.strokeStyle = `rgba(255,140,60,${(1 - pk) * 0.6})`; g.lineWidth = 3;
      g.beginPath(); g.arc(ax, ay, 14 + pk * 78, 0, TAU); g.stroke();
      const br = 0.3 + 0.15 * Math.sin((t - rev) / 380), gl = g.createRadialGradient(ax, ay, 0, ax, ay, 44);
      gl.addColorStop(0, `rgba(255,170,80,${br})`); gl.addColorStop(1, 'rgba(255,80,20,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(ax, ay, 44, 0, TAU); g.fill();
    };
    const restart = () => { b.clearRect(0, 0, S, S); done = 0; start = null; stamped = false; rev = null; settled = false; sparks = []; };
    document.getElementById('reburn').onclick = restart;
    loop(slice, t => {
      start ??= t;
      const d = still ? total : Math.min(total, Math.max(0, t - start - 500) / 5200 * total);
      let head = null;
      if (d > done) {
        let p = at(done);
        for (let x = done + 6; x < d + 6; x += 6) { const q = at(Math.min(x, d)); scorch(p, q); p = q; }
        head = p; done = d;
        for (let i = 0; i < 3; i++) sparks.push({ x: p[0], y: p[1], vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 6, life: 1 });
      }
      if (!stamped && done >= total) { stamp(); stamped = true; rev = t; if (still) stampAsahi(); else burst(); }
      if (rev !== null && !settled && t - rev >= 1900) stampAsahi();
      g.clearRect(0, 0, S, S);
      g.save();
      if (rev !== null && !still && t - rev < 650) { const m = (1 - (t - rev) / 650) * 8; g.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m); }
      g.drawImage(wood, 0, 0); g.drawImage(burn, 0, 0);
      g.save(); g.globalCompositeOperation = 'lighter';
      sparks = sparks.filter(s => (s.life -= 0.03) > 0);
      for (const s of sparks) {
        s.x += s.vx; s.y += s.vy; s.vy += 0.25;
        g.fillStyle = `rgba(255,${Math.min(255, 120 + s.life * 120)},60,${Math.min(1, s.life)})`;
        g.fillRect(s.x, s.y, s.z || 4, s.z || 4);
      }
      if (rev !== null && !still) { if (!settled) flare(t); else pulse(t); }
      if (head) { // レーザーの光
        g.strokeStyle = 'rgba(255,70,40,.55)'; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(S / 2, -20); g.lineTo(...head); g.stroke();
        const glow = g.createRadialGradient(...head, 0, ...head, 46);
        glow.addColorStop(0, '#fff'); glow.addColorStop(0.2, 'rgba(255,150,60,.85)'); glow.addColorStop(1, 'rgba(255,80,20,0)');
        g.fillStyle = glow; g.beginPath(); g.arc(...head, 46, 0, TAU); g.fill();
      }
      g.restore();
      g.restore();
    });
    const wrap = document.getElementById('sliceWrap');
    if (!still) {
      wrap.addEventListener('pointermove', e => {
        const r = wrap.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        slice.style.transform = `rotateY(${x * 18}deg) rotateX(${-y * 18}deg)`;
      });
      wrap.addEventListener('pointerleave', () => slice.style.transform = '');
    }
  }

  // ---- 雪 ----
  function particles(id, count, init, draw) {
    const cv = document.getElementById(id), g = cv.getContext('2d');
    let list = [];
    const size = () => {
      cv.width = cv.clientWidth; cv.height = cv.clientHeight;
      list = Array.from({ length: count }, () => init(cv, true));
    };
    size(); new ResizeObserver(size).observe(cv);
    if (still) return;
    loop(cv, () => {
      g.clearRect(0, 0, cv.width, cv.height);
      list.forEach((p, i) => { if (!draw(g, p, cv)) list[i] = init(cv, false); });
    });
  }
  particles('snow', window.knLite ? 40 : 90,
    (c, any) => ({ x: Math.random() * c.width, y: any ? Math.random() * c.height : -4, r: 0.6 + Math.random() * 2, t: Math.random() * TAU }),
    (g, p, c) => {
      p.y += 0.25 + p.r * 0.25; p.x += Math.sin(p.t += 0.01) * 0.3;
      g.fillStyle = 'rgba(238,241,239,.6)'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
      return p.y < c.height;
    });
  particles('embers', window.knLite ? 30 : 70,
    (c, any) => ({ x: Math.random() * c.width, y: any ? Math.random() * c.height : c.height, r: 0.8 + Math.random() * 2.2, v: 0.4 + Math.random(), t: Math.random() * TAU, life: 1 }),
    (g, p) => {
      p.y -= p.v; p.x += Math.sin(p.t += 0.03) * 0.6; p.life -= 0.002;
      g.fillStyle = `hsla(${18 + p.life * 25},95%,60%,${p.life * 0.8})`;
      g.beginPath(); g.arc(p.x, p.y, p.r * p.life, 0, TAU); g.fill();
      return p.life > 0.05 && p.y > 0;
    });

})();
